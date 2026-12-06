// Pillola del giorno: una sola pillola pubblica (nome + testo).
// GET    /api/pillola -> la pillola corrente, o null
// POST   /api/pillola -> pubblica una nuova pillola, che sostituisce la precedente
// DELETE /api/pillola -> rimuove la pillola; richiede la parola chiave PILLOLA_CHIAVE (variabile d'ambiente su Netlify)
// Dati in Netlify Blobs (store "pillola", chiave "corrente"). Nessun indirizzo IP salvato.
import { getStore } from "@netlify/blobs";

export const LIMITI = { nome: 60, testo: 600, attesaSecondi: 60 };
const CHIAVE = "corrente";

const json = (status, body) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });

// Normalizza: niente caratteri di controllo, spazi compattati, al massimo 2 righe vuote di fila
export function pulisci(valore, { multilinea = false } = {}) {
    if (typeof valore !== "string") return "";
    let s = valore.normalize("NFC").replace(/\r\n?/g, "\n");
    s = s.replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, "");
    if (!multilinea) s = s.replace(/\s+/g, " ");
    else s = s.split("\n").map(r => r.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n");
    return s.trim();
}

// Restituisce { errore } oppure { pillola }
export function valida(dati, adesso, ultima) {
    if (!dati || typeof dati !== "object") return { errore: "Richiesta non valida." };
    if (dati.sito) return { errore: "Richiesta non valida." }; // campo nascosto: lo compilano solo i programmi automatici
    const nome = pulisci(dati.nome);
    const testo = pulisci(dati.testo, { multilinea: true });
    if (!nome) return { errore: "Scrivi il tuo nome." };
    if (!testo) return { errore: "Scrivi il testo della pillola." };
    if (nome.length > LIMITI.nome) return { errore: `Il nome può avere al massimo ${LIMITI.nome} caratteri.` };
    if (testo.length > LIMITI.testo) return { errore: `Il testo può avere al massimo ${LIMITI.testo} caratteri.` };
    if (ultima?.data) {
        const trascorsi = (adesso - Date.parse(ultima.data)) / 1000;
        if (trascorsi < LIMITI.attesaSecondi) {
            const mancano = Math.ceil(LIMITI.attesaSecondi - trascorsi);
            return { errore: `Una pillola è appena stata pubblicata: riprova tra ${mancano} secondi.`, stato: 429 };
        }
    }
    return { pillola: { nome, testo, data: new Date(adesso).toISOString() } };
}

export async function gestisci(req, store, adesso = Date.now(), { chiave = process.env.PILLOLA_CHIAVE, attesaErrore = 1500 } = {}) {
    if (req.method === "GET") {
        const pillola = await store.get(CHIAVE, { type: "json" });
        return json(200, { pillola: pillola ?? null });
    }
    if (req.method === "POST") {
        const lunghezza = Number(req.headers.get("content-length") || 0);
        if (lunghezza > 8000) return json(413, { errore: "Testo troppo lungo." });
        let dati;
        try { dati = await req.json(); } catch { return json(400, { errore: "Richiesta non valida." }); }
        const ultima = await store.get(CHIAVE, { type: "json" });
        const esito = valida(dati, adesso, ultima);
        if (esito.errore) return json(esito.stato || 400, { errore: esito.errore });
        await store.setJSON(CHIAVE, esito.pillola);
        return json(201, { pillola: esito.pillola });
    }
    if (req.method === "DELETE") {
        // Cancellazione riservata al Consiglio: parola chiave nella variabile d'ambiente PILLOLA_CHIAVE
        if (!chiave) return json(503, { errore: "Cancellazione non configurata sul sito." });
        let dati;
        try { dati = await req.json(); } catch { dati = {}; }
        if (!stessaChiave(String(dati.chiave ?? ""), chiave)) {
            await new Promise(r => setTimeout(r, attesaErrore)); // rallenta i tentativi a caso
            return json(403, { errore: "Parola chiave errata." });
        }
        await store.delete(CHIAVE);
        return json(200, { pillola: null });
    }
    return json(405, { errore: "Metodo non consentito." });
}

// Confronto a tempo costante (non rivela quanti caratteri sono giusti)
function stessaChiave(a, b) {
    const ea = new TextEncoder().encode(a), eb = new TextEncoder().encode(b);
    let diff = ea.length ^ eb.length;
    for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
    return diff === 0;
}

export default async (req) => {
    try {
        return await gestisci(req, getStore({ name: "pillola", consistency: "strong" }));
    } catch (e) {
        console.error(e);
        return json(500, { errore: "Servizio non disponibile, riprova più tardi." });
    }
};

export const config = { path: "/api/pillola" };
