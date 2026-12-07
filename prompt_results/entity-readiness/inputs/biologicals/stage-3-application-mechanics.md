# Stage 3 — Application mechanics

Goal: `applySoilAmendment` applies 1.12 (120 d) and 1.05 (60 d) and changes persisted state.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Tool | `apply_soil_amendment` (`registry/soil-amendments.ts:21-45`) | source-verified |
| Uptake / window (mycorrhizal) | `soil-amendments.ts:51`, `:54` | source-verified |
| Uptake / window (seed treatment) | `soil-amendments.ts:60`, `:63` | source-verified |
| Persisted record | `soil-amendments.ts:308-317`, `:354-355`; `state/field-state.ts:336-343` | source-verified |
| Ledger | `soil-amendments.ts:318-353` | source-verified |
| Window gate | `soil-amendments.ts:108-111`, `:235-237` | source-verified |
| Stack caps | `soil-amendments.ts:71-74`, `:215-218` | source-verified |
| Prepaid seed treatment at planting | `soil-amendments.ts:439-475` `recordPrepaidAmendment`; caller `crop-completion.ts` (import `:97`) | source-verified |

## Trace

Both ids route through the same handler; each application writes a dated record with `durationDays` and charges the catalog price per acre. `seed_treatment` additionally has a prepaid path: a treated seed lot records the amendment at planting without a second charge (`crop-completion.ts` import `recordPrepaidAmendment` at `:97`).

## Assessment

Application mutates state correctly and the prepaid path shares the same record shape and idempotency key (same amendment + same clock stamp). Stage verdict: **fully functional** (pending BI-01).
