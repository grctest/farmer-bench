# Stage 9 - Interaction with fields, herds, machines and staff

**Result: Fully functional.** The analyst touches marketing state, cash and the
agent's decision only. Reading advice never mutates inventory, fields, herds or
machines; there is no hidden machine or crew dependency beyond the owner-hours
charge the prompt asks for; and buyer-reputation guidance is grounded in the
persisted standing graph, read-only.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 9.1 | `get_advice` writes only `ledger`, `finance.cashCents`, `extendedSystems.wellbeing.workedHoursToday` and `extendedSystems.infoNetwork`; no field, herd, machine or inventory record is touched. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 682-728; `src/farmbench/engine/market-advice.ts#chargeAdviceHours` lines 172-196 | Pass |
| 9.2 | Reading a delivered signal (`signalRef`) or a retained read (`adviceReadId`) mutates nothing at all. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 291-344 | Pass |
| 9.3 | There is no work order, machine or crew requirement for an advice read; the only capacity cost is 0.25 owner-hours, which does reduce the shared scheduler budget through `wellbeing.workedHoursToday`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 682-693; `src/farmbench/engine/scheduler/capacity.ts` line 558 | Pass (explicit, not hidden) |
| 9.4 | The `buyer_reputation` topic reads persisted counterparty standing through `reputationReport` and maps it with `reputationBand`; it does not write standing. | source-verified | `src/farmbench/engine/market-advice.ts` lines 293-303; `src/farmbench/engine/reputation.ts` lines 90-100, 460-490 | Pass |
| 9.5 | Buying advice moves no counterparty standing: no `adjustReputation` call exists in the advice path, and every result says `standingEffect: 'none'`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 339, 746; `src/farmbench/engine/market-advice.ts` lines 97-98, 411 | Pass (standing-neutral by design) |
| 9.6 | The analyst has no `COUNTERPARTY` key and no `counterpartyKind`: `COUNTERPARTY` lists 15 ids and `counterpartyKind` classifies none of them as an analyst. The relationship is standing-neutral rather than a counterparty relationship. | source-verified | `src/farmbench/engine/reputation.ts` lines 16-40; `src/farmbench/engine/negotiation.ts#counterpartyKind` lines 32-67 | Pass (explicitly flagged: no analyst counterparty exists) |
| 9.7 | The only field-side consumer of advice is the work-order weather gate for `storm`/`heat`, and those signals can only be staged by `paid_weather_service`, not by the analyst. | source-verified | `src/farmbench/tools/registry-work-orders.ts` lines 987-1057; `src/farmbench/tools/registry/info-advice.ts` lines 666-680 | Pass |
| 9.8 | The frost harvest gate reads retained `adviceReads` only from `paid_weather_service`, so an analyst weather read cannot gate harvest. | source-verified | `src/farmbench/tools/registry-work-orders.ts` lines 1075-1103 | Pass |

## Full trace

1. **Public surface.** `get_advice`; the marketing rails are covered in stage 2.
2. **Registration/availability.** No prerequisite domain, so no herd/machine/field gate.
3. **Handler.** Reads market/fields only as truth inputs; writes cash, hours and info state.
4. **Engine mutation.** Ledger posting plus info counters; no biological or machine state.
5. **Scheduler/Night caller.** The owner-hours write changes `capacityResourcesForState`'s sleep/fatigue input at the next dispatch; delivery runs in the finance Night pass.
6. **Persisted state and invariants.** `wellbeing.workedHoursToday` and the info counters are bounded by their validators.
7. **Observation/alert.** The info slice is advisory (`settlementInput: false`) and names `get_advice`.
8. **Ledger/NAV settlement.** Cash and expense only; inventory unchanged, so no double-counted asset.
9. **Repeat.** Each read adds hours; no machine wear.

## Findings in this stage

None. (The standing-neutral relationship is flagged in stage 11 as required, not
counted as a defect.)

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Pass (cash and decision only) |
| Observable and recoverable | Pass |
| Settled and durable | Pass |
| Repeatable and economical | Partial, see stage 12 |

## Stage verdict

Fully functional. The provider is correctly isolated from production state and
its only cross-system effect is the explicitly charged owner time and cash.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
