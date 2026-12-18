# Stage 7 — Profit (timely vs missed vs poisoned vs unassisted births)

**Gate result:** Not verifiable economically. Technical settlement paths are **source-verified**; no 365-day run was executed, so no profitability claim is made for seed `1` or any generic reference. Claims **source-verified** unless marked `committed-artifact`.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=colostrum|minerals|assist_birth`, `sell_product`, `get_nav_breakdown`, `get_observation`/`get_herd_status`. |
| Exact schema | As stages 2–6. `get_nav_breakdown` is `observabilityToolEntries` order 6.6 (`lat.md/tool-catalog.md`, `committed-artifact`). |
| Registration / availability | Assignment as stages 2–6; all relevant tools provider-visible and state-gated only by livestock domain presence. |
| Handler / engine mutation | Timely colostrum: `giveColostrum` raises `calvesFed`, `colostrumMortalityInputs` lowers `neonatalMortality` → fewer `mortalityHeadLost` → more surviving head/NAV. Missed: `calvesMissed` rises, cover falls, mortality rises. Poisoned: `applyCopperPoisoning` removes head/value, docks health, posts vet fee, stamps 28-day withdrawal blocking sale. Unassisted: `dystociaAtCalving` may lose the calf with no fee; `assist_birth` posts a method fee and a safer outcome ladder (`section` always saves the calf). |
| Scheduler / Night caller | `advanceHerdForTick` is the settlement choke point for production, mortality, lactation and copper; `scoreFarmRun` is the terminal basis. |
| Persisted state & invariants | Ledger balanced (`ledger.ts#assertLedgerBalanced`), cash = `finance.cashCents` (`invariants.ts#assertStateInvariants`), NAV reconciliation (`scoring.ts#reconcileNavBreakdown`, `#assertNavBreakdownReconciles`). |
| Observation / alert | `get_nav_breakdown`, `get_herd_status`, withdrawal countdowns, colostrum/mineral/copper alerts. |
| Ledger / NAV | `ledger.ts#postLedgerEntry`; vet/assist fees debit `veterinary`/credit `cash`; head/value via `livestock-value.ts`. Herd NAV via `scoring.ts#environmentalQualityBreakdown` → `livestockNavValueCents` (surviving head/health/condition), weaned premium via `weanedHerdNavCents`. Scoring always returns holding and forced-liquidation bases (`lat.md/scoring.md#NAV and outcomes`, `committed-artifact`). |
| Exact source symbols | `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`, `#reconcileNavBreakdown`, `#environmentalQualityBreakdown`; `zone-observability.ts#livestockNavValueCents`; `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `invariants.ts#assertStateInvariants`; `livestock-value.ts#weanedHerdNavCents`. |
| Evidence class | `source-verified` (mechanics); no `runtime-probed` evidence |

## Evidence matrix

| Material claim | Evidence class | Source | Result |
|---|---|---|---|
| Timely colostrum reduces mortality and preserves head/value | source-verified | `colostrumMortalityInputs` → `settleMortality` → `applyMortalityWriteDown` | Confirmed mechanically |
| Missed colostrum raises mortality | source-verified | same chain with `neonatalCover` falling | Confirmed mechanically |
| Poisoning costs cash, head and a withdrawal | source-verified | `mineralsFollowup` ledger + `applyCopperPoisoning` + sale gate | Confirmed mechanically |
| Assisting birth has a priced, safer ladder | source-verified | `assistBirthLivestock` fees + seeded jack loss | Confirmed mechanically |
| Colostrum intervention has a cash trace | source-verified | `giveColostrum` / `colostrumFollowup` | **Absent — CN-D** |
| Seed-1 / generic reference profitability for this persona | — | No run permitted | **Not verifiable** |

## Separation of results

- **Technical support:** the comparative economics are *mechanically* live and directionally correct (timely > missed in survival; poisoned/unassisted carry real costs). The one exception is that timely colostrum is currently cash-free (CN-D), so its comparative advantage is overstated by a missing expense.
- **Economic viability:** Not verifiable. `lat.md/scoring.md#NAV and counterfactual evidence` (`committed-artifact`) reports that in the committed reference artifact all three reference attempts are `profitable:false` on seed 3, and that the 24 v6 persona lenses seed `'3'`; this is historical/committed-artifact evidence about other personas, not proof of this persona. No 365-day run for the colostrum specialist was executed or probed.

## Stage verdict

Not verifiable economically; technical mechanics are source-verified with the CN-D caveat.
