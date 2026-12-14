// Worker Cloudflare del sito.
// - /api/pillola: Pillola del giorno, una sola pillola pubblica (nome + testo)
//     GET  -> la pillola corrente, o null
//     POST -> pubblica una nuova pillola, che sostituisce la precedente
//   Dati in Cloudflare KV (binding PILLOLA, chiave "corrente"). Nessun indirizzo IP salvato.
// - tutto il resto: i file statici del sito (binding ASSETS).

export const LIMITI = { nome: 60, testo: 6000, attesaSecondi: 60 };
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

// kv: un namespace Cloudflare KV (get/put)
export async function gestisci(req, kv, adesso = Date.now()) {
    if (req.method === "GET") {
        const pillola = await kv.get(CHIAVE, { type: "json" });
        return json(200, { pillola: pillola ?? null });
    }
    if (req.method === "POST") {
        const lunghezza = Number(req.headers.get("content-length") || 0);
        if (lunghezza > 40000) return json(413, { errore: "Testo troppo lungo." });
        let dati;
        try { dati = await req.json(); } catch { return json(400, { errore: "Richiesta non valida." }); }
        const ultima = await kv.get(CHIAVE, { type: "json" });
        const esito = valida(dati, adesso, ultima);
        if (esito.errore) return json(esito.stato || 400, { errore: esito.errore });
        await kv.put(CHIAVE, JSON.stringify(esito.pillola));
        return json(201, { pillola: esito.pillola });
    }
    return json(405, { errore: "Metodo non consentito." });
}

export default {
    async fetch(req, env) {
        const url = new URL(req.url);
        // Canonico solo https sul dominio senza www (indicizzazione): le altre varianti vanno all'URL definitivo
        if ((url.hostname === "grottaglieeuromedaps.com" || url.hostname === "www.grottaglieeuromedaps.com")
            && (url.protocol !== "https:" || url.hostname.startsWith("www."))) {
            url.protocol = "https:";
            url.hostname = "grottaglieeuromedaps.com";
            return Response.redirect(url.toString(), 301);
        }
        const { pathname } = url;
        if (pathname === "/api/pillola") {
            if (!env.PILLOLA) return json(503, { errore: "Servizio non disponibile, riprova più tardi." });
            try {
                return await gestisci(req, env.PILLOLA);
            } catch {
                return json(500, { errore: "Servizio non disponibile, riprova più tardi." });
            }
        }
        return env.ASSETS.fetch(req);
    },
};
