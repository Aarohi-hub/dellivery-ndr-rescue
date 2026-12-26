# Dellivery NDR Rescue

Chats with customers after a failed delivery, in English, Hinglish, Hindi and Tamil, and writes the outcome to the TMS.

**Live:** https://dellivery-ndr-rescue-4xp6.onrender.com
**Ops console login:** password `demo123`. Failed orders appear by themselves; open one, then *Open customer chat*.
The free host sleeps when idle, so the first visit may take about a minute.

## Setup (Node 18+)
Set the variables listed in `.env.example` in your shell (the file is not loaded automatically), then run `npm start` and open http://localhost:3000.

## Eval hooks (`EVAL_HOOKS=true`)
- `POST /api/eval/conversations` `{awb, tms_api_key}`
- `POST /api/eval/conversations/{id}/messages` `{text}`

## Tests
`node --test` (the TMS is simulated).

## Evaluation
`node eval.js path/to/sample_conversations.jsonl` (TMS is simulated, date fixed to a Tuesday).
Action type was correct for 300 of 300. The rules were written from these samples, so unseen wording will likely score lower. Slot, date and address values are not scored, and the 21 no-reply cases pass trivially.
AI cost per rescued shipment: ₹0 (no model is called at run time).

## Feature status
| Item | Status |
|---|---|
| Retries, rate limit, idempotent writes | Done |
| Polling with pagination | Done: every 5 minutes, up to `POLL_LIMIT` (default 200) conversations |
| Webhook | Done: `POST /api/webhook/ndr?token=WEBHOOK_SECRET` |
| Per-brand tone, languages, actions | Done: `brands.json` |
| Outbound voice call | Not done: calling services cost money |
| Conversation agent, 4 languages | Done (rule based); Hinglish dates are limited to today/tomorrow/day after |
| One reminder | Done |
| Write-back and timeline | Done |
| Ops console, filters, takeover, metrics | Done |
| STOP opt-out | Done, but the local list is lost on restart |
| PII masking | Partial: see ARCHITECTURE.md |
| Persistence | Not done |

## Bonus
- Replies in Hindi and Tamil script.
- Pincode serviceability is checked with the TMS before an address is written.

## AI usage log
Claude (Anthropic) wrote the application code and drafted these documents from the pilot pack. I ran it locally, tested the chat and console, and deployed it on Render. Testing with Claude found and fixed two bugs: a missing page crashed the server, and the chat box blocked typing.
