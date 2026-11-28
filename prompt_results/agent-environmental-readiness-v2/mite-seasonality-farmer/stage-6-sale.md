# Stage 6 — Sale (mite seasonality)

**Intent.** A condemned/withdrawal-held lot should block sale; clean honey should settle to cash (`lat.md/enterprise-economics.md#Apiary`).

**Source-verified [S].** `honeyTradeBlocked(state, 'honey_extracted')` (`registry-apiary-harvest.ts:36`) consults `lotHoldUntilTick` (`:254-260`) and is enforced at harvest (`tools/livestock/apiary.ts:33`) and every sale path (`registry-livestock-sales.ts:420`, `:877`). Clean lots settle via `buyerChannelGate:867` and grade multipliers.

**Findings.**
- **Low (F39-04) [S]** — the agent cannot see the exact date a held lot becomes saleable from `get_bee_treatment_guard`/`get_apiary_quality`, complicating season-level cash planning. **Fix:** surface the sale-block day.

**Resolved:** condemned/held lots are blocked on all sale paths — confirmed live.
