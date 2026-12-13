# Stage 5 — Settlement

**Result: Functional for the theft cash/NAV settlement; the alarm standing path repeats (S-H2).**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Theft reachability | catalog `theft` event, 5%/year, low severity, rolled on a seeded Night day | `src/farmbench/catalog/data/events/events.json:68-74`; `events.ts:785-805` | source-verified |
| Posting | `losses` debit / `cash` credit for the covered loss, once-keyed per event and year | `src/farmbench/engine/finance/transfers-night.ts:182-249` | source-verified |
| Cash cap | covered loss = `min(max(0, cash), rawLoss)` | `src/farmbench/engine/finance/transfers-night.ts:213-216` | source-verified |
| Uncovered remainder | booked once per year as a payable through `postUncoveredObligation` | `src/farmbench/engine/finance/transfers-night.ts:245-255`; `finance/obligations-night.ts` (per `lat.md/finance-night.md`) | source-verified |
| NAV | cash falls and the payable rises, both read by `computeNav`; controls are expensed to `repairs`, not carried as NAV assets | `src/farmbench/engine/scoring.ts:800-909`; `farm-security.ts:174-193` | source-verified |
| Alarm path | community Night: open alarm → trespass complaint; investigated alarm → +2 standing, repeating every 7 days (S-H2) | `src/farmbench/engine/community.ts:1160-1213`, `:1374-1408` | source-verified |
| Invariants | `assertSecurityState` bounds controls/alarms each validated Night | `src/farmbench/engine/state/invariants.ts:151`; `invariants-extra.ts:1719-1756` | source-verified |

## Trace

Theft Night: one balanced posting per event/year, capped by cash with the remainder as a payable, so a cash-poor farm still carries the loss. NAV sees exactly one cash reduction plus the liability. Control purchases are an expense (no asset), so they reduce NAV by their cost and produce value only through reduced future loss.

## Assessment

The loss path is live and durable across the tick and year boundary (once keys + payable). The alarm has a real consequence path (standing), not just a notice, but that path repeats indefinitely from a retained record (S-H2), which is the settlement defect.

## Not verified

Whether a theft event occurs on any specific seed, and the resulting NAV, is seeded runtime behaviour and was not re-probed.
