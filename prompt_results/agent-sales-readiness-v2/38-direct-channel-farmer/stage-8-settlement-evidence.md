# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Sale settles cash through the shared spot path | `sellSpotLot(...)` (`src/farmbench/tools/registry/market-channels.ts:1148-1161`) | source-verified |
| Labour is a real cash cost | `:1163-1189` | source-verified |
| Capacity is persisted and enforced | `:878-893`, `:1205-1208` | source-verified |
| Standing is persisted and priced | `:1190-1219` + `direct-channels.ts:92-98` | source-verified |
| Certification premium is state-derived | `:1082-1093`, `:1135-1137` | source-verified |
| Recurring buyer reputation recorded | `recordBuyerSale` (`:1219`) | source-verified |
| 365-day realized outcome | not executed | not re-probed |

## Trace

A successful sale consumes the lot, books revenue, charges labour, increments the day's capacity bucket, updates channel standing and reputation. Every leg has a ledger counterpart; no caller price, grade or premium reaches settlement. The value is therefore real, not cosmetic, and the standing feedback is closed for crop sales.

## Result

Partial. The crop-sale loop is live end-to-end at the source level. The livestock branch does not scale premium by standing (F38-03), and the pre-sale read model can mislead on premium, capacity and gate (F38-01/02/04). No fixed-seed run was executed, so the seasonal net cash effect is **not re-probed**.
