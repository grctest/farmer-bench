# Stage 7 - Profit

Persona: solo owner-operator, no employees. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Not verifiable** (no fixed-seed no-hire margin is established; the only committed no-hire year is unprofitable on every seed).

## Scope

Reconcile a fixed-seed 365-day solo year through owner hours, machinery/fuel, input costs and sales to cash and NAV; repeat a second cycle; verify terminal state and invariants; and establish that the shipped scripted year is only committed-artifact evidence, not proof of a no-hire profitable persona.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | scripted driver | `src/farmbench/runner/scripted.ts#runScriptedFarmYears` | drives public tools through a dispatcher session | full year of farm state | own day loop | terminal score | run result | ledger + score | `src/farmbench/runner/scripted.ts#runScriptedFarmYear` | source-verified |
| Committed | reference year | `docs/reference/scripted-year-baseline.json`, schemaVersion 2, driver `scripted_farm_year`, ruleset `standard`, days 365, allFields true, years 1, seeds 1-3 | - | - | - | - | seed 1: open 35,110,638 -> terminal 12,064,668, profit **-23,045,970**; seed 2: 7,602,436, **-27,508,202**; seed 3: 18,512,657, **-16,597,981**; `profitable: false` on all; `harvestedCropLots: 0` on all | - | `docs/reference/scripted-year-baseline.json` | committed-artifact |
| Verified-by-script | reference check | `scripts/check-reference-year.ts` recomputes attempts and compares opening/terminal NAV, profit, `profitable`, `harvestedCropLots` and hashes; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only checks flag consistency | - | - | - | - | - | - | `scripts/check-reference-year.ts` | source-verified |
| Effective | score identity | `scoreFarmRun` always computes both bases; completed -> holding, bankrupt -> forced; profit = terminal - opening | - | - | - | - | - | - | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Effective | invariants | `assertStateInvariants` at the night close and on snapshot reads | - | - | - | ledger balanced, unique ids, finance, etc. | - | - | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable | second cycle | driver accepts `years > 1`; **no committed multi-year no-hire artifact** | - | - | - | - | - | - | `src/farmbench/runner/scripted.ts:461-474` | source-verified |
| Reconcile | cost breakdown | artifact stores only seed/outcome/NAV/profit/profitable/harvested lots/hash; `ScriptedRunResult` has feed/rent/debt/revenue fields that are **not** published | - | - | - | - | - | - | `src/farmbench/runner/scripted.ts:372-451` | source-verified |

## Full trace

1. **Opening basis.** Standard opening: 10,000,000c cash, one 40-acre leased field, opening fleet, layer herd, opening inventory. `scoreFarmRun` values it at the holding mark: **35,110,638c** on every seed (opening is seed-independent).
2. **Driver.** `runScriptedFarmYears` builds a dispatcher session, selects one field/crop per year from the shipped rotation (`corn_early`, `soybean`), plants, sprays, feeds the flock, harvests, dries wet grain, sells through `sell_spot` with `scheduleHaul: true`, and closes each day through the phase cascade. It never hires a worker, assigns a task or delegates an order - it is a genuine no-hire driver.
3. **Year completion.** After each year the driver throws unless the year is weather-killed or work-stalled, or planted && harvestStarted && harvested lots exist && every remaining lot was sold/rejected (`src/farmbench/runner/scripted.ts:583-624`). Harvest lots are recorded by `recordNewHarvestLots` in the day loop.
4. **Committed result.** The published artifact reports `outcome: completed` and `harvestedCropLots: 0` for all three seeds. Given step 3, a completed year with zero recorded lots is only possible through the weather-kill or work-stall bypass - or the artifact predates the current guard. Either way the artifact is not a successful harvest-and-sale year. This is reported as F-02.
5. **Profit identity.** profit = terminal - opening on the holding basis because the outcome is `completed`. All three are deeply negative (-66%/-78%/-47% of opening NAV). The artifact's `profitable: false` flags are internally consistent; `check-reference-year.ts` would fail a mislabelled flag, not a negative year.
6. **Cost drivers (source).** The year carries lease rent (two installments), property tax, feed for the layer flock, fuel and wear on every progressed order, repairs, drying and sale fees. Owner labour itself is zero-cost in the ledger (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`), so the loss is not owner wages - it is cash operating cost plus asset/condition loss exceeding the crop and egg revenue. The artifact does not publish the per-account breakdown, so an exact reconciliation cannot be performed from committed evidence alone.
7. **Second cycle.** The driver supports multiple years, but the published baseline is one year and no second-cycle artifact exists. A second cycle would start with a lower NAV and the same lease/fleet, so nothing in the committed evidence suggests it turns profitable; it is simply unverified (F-01).
8. **Owner hours in the margin.** Because the owner is unpaid in the ledger, the profit number understates owner effort: the solo farmer's 8-15 h/day are outside the P&L. The economic result should be read as "returns to unpaid owner labour plus capital", and it is negative before any wage is imputed.
9. **Invariants/terminal state.** The artifact does not include invariant evidence; the check script recomputes the attempts, which run through the same tick/invariant path. A completed run is scored on the holding basis; bankruptcy would force the liquidation basis (`bankruptcyReason`). No seed is reported bankrupt in the artifact (`outcome: completed`).

## Economic result (explicit)

**Not established, and negative on committed evidence.** There is no fixed-seed no-hire margin. The shipped scripted year loses **-23,045,970 / -27,508,202 / -16,597,981 cents** on seeds 1/2/3 against a 35,110,638-cent opening NAV, with zero recorded harvested crop lots. That is committed-artifact evidence that this particular no-hire strategy is unprofitable; it is not proof that no solo strategy can be profitable, and no counter-evidence (a profitable no-hire run) exists in the repository. The lens counterfactual artifact likewise reports all three candidate seeds unprofitable (`lat.md/validity-evidence.md#Counterfactual lens harness`, committed-artifact).

## Defects and notes

- **F-01 (High):** no fixed-seed no-hire margin; committed reference unprofitable on all seeds.
- **F-02 (High):** reference artifact records zero harvested crop lots; provenance/completeness problem.
- **Note:** the artifact publishes no cost breakdown, so the stage-7 reconciliation requirement (owner hours, fuel, inputs, sales -> cash and NAV) cannot be completed from committed evidence. This is an evidence gap, not a separate ranked finding.

## Residual risk

- No run was executed; the artifact was not regenerated (operator constraint). The numbers above are read from the committed JSON.
- NPC capacity NAV adjustment, terminal settlement and forced-liquidation haircuts can move the terminal mark; none was recomputed here.
