# MLC Live · webinar.mlcpresentations.com

Archivio dei webinar live di MLC (i talk stanno su `talk.mlcpresentations.com`, repo separato). La radice è l'hub (prossimo webinar + webinar passati), ogni webinar ha la sua cartella.

| Percorso | Contenuto |
|---|---|
| `/` | Hub: elenco eventi (array `EVENTS` in `index.html`) |
| `/lpd-2-0/` | Webinar Lean Presentation Design 2.0 (21/01/2027, IT 12:00 · EN 17:00) |
| `/colori/` | Webinar sui colori nelle presentazioni (06/10/2026) |
| `/Assets`, `/calendar` | File storici del webinar colori, lasciati agli stessi URL perché usati nelle email già inviate |
| `/api/webinar-handler` | Iscrizioni webinar colori (ActiveCampaign) |
| `/api/register-lpd` | Iscrizioni webinar LPD 2.0 (ActiveCampaign) |

## Aggiungere un nuovo evento

1. Crea la cartella dell'evento (es. `/talk-xyz/`) con la sua `index.html`. Usa percorsi assoluti per immagini e font (`/talk-xyz/assets/...`).
2. Aggiungi una riga all'array `EVENTS` in `index.html` (data, sessioni, titolo, speaker, `page`).
3. Se serve la registrazione, copia `api/register-lpd.js` come nuovo handler e cambia tag ed evento.
4. A evento finito l'hub lo sposta da solo in "Eventi passati"; aggiungi il link `recording` quando c'è il video.

## Deploy

Branch `main` collegato a Vercel (deploy automatico). Dominio: `webinar.mlcpresentations.com`.

## Variabili ambiente (Vercel, Production + Preview)

`AC_API_URL`, `AC_API_KEY`, `AC_LIST_NAME` (default `WEBINARS`), `ALLOWED_ORIGIN=https://webinar.mlcpresentations.com`, `SETUP_TOKEN`.
Opzionali: `AC_TAG_LPD_IT`, `AC_TAG_LPD_EN`. Non committare mai questi valori.

Controllo tag/lista: `/api/register-lpd?setup=1&token=SETUP_TOKEN`.

## Da completare

- Font Gilroy in `/lpd-2-0/fonts/` (`Gilroy-Regular`, `Gilroy-Bold`, `Gilroy-ExtraBold`, woff2).
- Link acquisto e testi definitivi nella pagina LPD 2.0 (commenti `DA DEFINIRE` / `DA CONFERMARE`).
- Link YouTube delle registrazioni nell'array `EVENTS`.
