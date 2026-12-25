# Architecture

```mermaid
flowchart LR
  TMS[(Dellivery TMS)] <--> C[tms.js]
  C <--> S[server.js]
  S <--> A[agent.js rules]
  Cust[Customer chat] <--> S
  Ops[Ops console] <--> S
```

## Files
- `tms.js`: 28 calls/minute per key, retries with backoff, honours `Retry-After`, idempotency keys.
- `agent.js`: language detection, intent rules, confirmation before writing, pincode check.
- `server.js`: conversations, eval hooks, ops API, reminder.
- `index.html`: customer chat and ops console.

## Data model (in memory)
Conversation: `id, awb, ndr, brand, city, reason, lang, status, pending, action, created, resolvedAt, timeline[{at, who, text}]`.
Status: `open`, `resolved`, `closed`, `opted_out`, `human`, `needs_human`.

## Trade-offs
- **Rules, not an LLM:** no AI cost, predictable, no customer data sent to third parties. Weaker on unfamiliar wording.
- **Confirm before write:** one extra message, fewer wrong reschedules.
- **Memory, not a database:** quicker to build; data is lost on restart.
- **Idempotency key** = hash of NDR id, path and body, so a retry is deduplicated by the TMS.

## Safety
No LLM is called. Logs hold conversation id, sender and status. Runs of 6+ digits are masked in stored customer messages; addresses typed by customers can appear in the ops timeline. STOP calls the opt-out endpoint.
