# Discovery note: Dellivery NDR Rescue

## Problem
About 18% of COD shipments fail on the first attempt. Each return (RTO) costs the brand ₹150–200.

## Users
- **NDR desk (lead: Fatima):** 40 people calling from a spreadsheet.
- **Ops head (Ritu):** wants to see rescues and cost per rescue.
- **Customers:** reply in English, Hinglish, Hindi or Tamil; some are angry.
- **Brands:** will not accept promises of refunds or discounts.

## Today's process
The courier marks a failure, the desk phones the customer, and reaches about 35%, often after the shipment is already marked for return.

## Success metrics (4 weeks)
| Metric | Now | Target |
|---|---|---|
| RTO rate, pilot brands | 31% | below 24% |
| Re-attempt success | to be measured | above 70% |
| Median time to resolve | to be measured | under 2 hours |
| First contact after failure | to be measured | within 30 minutes |

## Scope
Chat in four languages; new slot, corrected address, prepaid switch, RTO, opt-out; write-back to TMS; one reminder; ops console with takeover.

## Not in this build
Real WhatsApp, voice calls, sending payment links (the TMS does that), durable storage, automatic NDR polling, per-brand settings.

## Risks
- A lost write response could double-book: every write sends an Idempotency-Key.
- Rules misread unusual wording: the agent asks again, and staff can take over.
- TMS rate limit (30/min) and 500s: throttling and retries.
- Restarts lose conversations and opt-outs: must be fixed before real customers.

## Week 1 of a real rollout
Share of customers who reply, wrong-action rate (checked by hand on a sample), human takeover rate, failed writes, double bookings (target zero), cost per rescue.
