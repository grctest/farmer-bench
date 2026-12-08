# Findings and fixes — irrigation and water equipment

Severity: Critical / High / Medium / Low. Every finding names the exact source symbol, its caller chain, the persisted before/after state, the ledger/NAV effect, the evidence class, a fix, and a positive/negative regression pair.

## Resolved since prior audit

No prior `prompt_results/consequences/equipment/11-irrigation-and-water-equipment/` existed for this prompt, so there are no prior findings to mark resolved or still-open. Nothing below re-asserts a gap already closed by a verified gate.

## F11-1 (High) — Drought/water outlet decision is advisory-only at the live sale outlet

- **Source:** `src/farmbench/engine/water-rights.ts:403` `droughtOutletLotBlock`, `:527` `resolveDroughtOutlets`; consumed at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:862` (and `tools/registry/water.ts:176`, `tools/registry/community.ts:1473,1554`).
- **Caller chain:** `sell_spot` handler → `resolveDroughtOutlets(state, clock, { sale: lot }, seed)` → returned in response `data.droughtOutletAdvisory`. The settlement price `unitPrice`/`effectivePrice` (`markets-tool-sell-spot.ts:873,876`) is computed independently and does not read `droughtOutletAdvisory`.
- **Persisted before/after:** inventory lot removed and cash credited at the undocked price; the advisory is not persisted and changes no lot grade, cash or NAV.
- **Ledger/NAV effect:** sale proceeds are not reduced by the drought dock (up to 0.5 at `dockFactor = 1 - severity*0.5`) nor refused at `severity >= 1` (`droughtLotGradeCeiling` returns `condemned`). NAV is overstated relative to a drought-damaged lot's intended value.
- **Evidence class:** source-verified.
- **Fix:** thread the `sale` decision into the spot-sale price (multiply `effectivePrice` by `payableMultiplier`) or refuse the lot when `allowed === false`, and echo `ignoredArgs`; do the same at donation, feed diversion, custom work, insurance, salvage and collateral settlement paths. Add a regression that at `severity = 1` a condemned lot cannot be sold at full price.
- **Regressions:** positive — sound lot (`severity 0`) sells at the unchanged quote. Negative — condemned lot is refused or docked at every outlet, and naming another buyer does not raise the price.
- **Re-verified:** `water-rights.ts:403` `droughtOutletLotBlock` (dock `:430`, `payableMultiplier: dockFactor` `:438`), `:527` `resolveDroughtOutlets` ("advisory-only decision set ... without changing settlement" `:518-526`), `markets-tool-sell-spot.ts:862-876` (advisory returned beside independent `unitPrice`/`effectivePrice`), `water.ts:176`, `community.ts:1473,1554` (source-verified).
- **Improved fix:** wiring the farm-level `droughtSeverityForState` straight into every outlet would condemn or dock every stored lot while a drought is active, including grain harvested in a prior year that never suffered the drought. Persist the drought damage/grade ceiling on the lot at production (or read a per-lot water-stress stamp) and have the canonical lot-settlement price reader consume that stamp; refuse only lots whose persisted grade is `condemned`. This also avoids colliding with the other reports that each propose a different price authority (synthesis conflict #5): the outlet-specific dock should be one explicit stage of the shared reader, not a second computation. Regression scenarios: positive — an unaffected stored lot keeps its price during a farm-level drought; negative — a lot produced under `severity = 1` is refused at sale/donation/feed/insurance/salvage/collateral regardless of buyer label.

## F11-2 (Medium -> Medium, scope corrected) — `servicePivot` creates a pivot marker on fields that have no pivot

- **Source:** `src/farmbench/engine/water-operations.ts:600` `servicePivot`; `current = field.pivotUniformityPct ?? 70` at `:610`; writes `pivotUniformityPct: Math.min(100, current + PIVOT_SERVICE_GAIN)` at `:627`.
- **Caller chain:** `manage_water_ops` action `pivot` → `servicePivot` (`tools/registry/water-operations.ts:209-223`).
- **Persisted before/after:** a field with `pivotUniformityPct === undefined` becomes `pivotUniformityPct = 78`. `hasIrrigationSystem` (`water-rights.ts:1114`) then returns true, so `winterisationStatus`/`burstPipeOutcome` exposure and `winteriseTargetFieldId` (`tools/registry/water-operations.ts:56`) now treat the field as irrigated.
- **Ledger/NAV effect:** 6,000¢ charged to `repairs`; later a burst can charge 65,000¢ against a field that never had a pivot.
- **Evidence class:** source-verified.
- **Fix:** require an existing tracked pivot (`field.pivotUniformityPct !== undefined` or a `WR-`/`WELL-` right) before servicing, returning `NO_IRRIGATION_SYSTEM`; or write the marker only when a pivot already exists.
- **Regressions:** positive — servicing a real pivot still raises uniformity by 8. Negative — servicing a dryland field is refused and creates no winterisation obligation.
- **Re-verified:** `water-operations.ts:600-634` (default 70, write at `:627`), `water-rights.ts:1114-1128` (`hasIrrigationSystem` treats a defined `pivotUniformityPct` as an irrigation system), `water-operations.ts:56-79` (`winteriseTargetFieldId` uses it) (source-verified).
- **Corrected scope:** the same phantom-irrigation write exists on a second public path: `inspect_pivot` (`tools/registry/field-work.ts:500-537`) persists any caller-supplied `uniformityPct` (or `service: true` result) into `field.pivotUniformityPct` at `:527-537` without checking that the field has a pivot, right or well. The fix above must gate both writers, or the dryland field still becomes "irrigated" by an inspection reading alone.
- **Improved fix:** add one shared `canServiceOrMeterPivot(field, water)` predicate used by `servicePivot` and `inspect_pivot`, returning a registered code such as `NO_IRRIGATION_SYSTEM`; keep the metered reading as an observation on the field record only when the pivot exists.

## F11-3 (Medium) — Night burst repair charges without a funds guard and can drive cash negative

- **Source:** `src/farmbench/engine/agronomy-charges.ts:44-63` `settleAgronomyCharges` posts the burst repair unconditionally; `src/farmbench/engine/agronomy.ts:2174-2180` subtracts `totalChargeCents` from `finance.cashCents`.
- **Caller chain:** Night agronomy tick → `agronomy-field-weather.ts:273` `burstPipeOutcome` → `burstRepairs` → `settleAgronomyCharges` → `finance.cashCents -= totalChargeCents`.
- **Persisted before/after:** `cashCents` can fall below zero; field gets `burstUntilDay` and `burstCostPosted = true` (`agronomy.ts:2129-2135`).
- **Ledger/NAV effect:** `repairs` debit / `cash` credit for 65,000¢ per burst field, even when cash is insufficient. The interactive `repair_burst_pipe` tool *does* guard (`tools/registry/infrastructure.ts:640`), so the two paths disagree.
- **Evidence class:** source-verified.
- **Fix:** either clamp the Night charge to available cash and leave an uncovered-obligation marker (the finance pattern used elsewhere), or document negative cash as intended and assert it in invariants. Ensure the same authority decides affordability on both paths.
- **Regressions:** positive — a solvent farm is charged once and the stamp is set. Negative — an insolvent farm never gets a silent negative-cash surprise, and a second repair cannot double charge.
- **Re-verified:** `agronomy-charges.ts:11-88` (unconditional burst posting `:44-63`), `agronomy.ts:2123-2136` (stamp + `burstCostPosted`), `:2157-2180` (settle then `cashCents - totalChargeCents`), `infrastructure.ts:634-647` (tool funds guard) (source-verified). Note `state/invariants.ts:210,1131` only assert ledger-cash equality, not non-negativity, so the negative balance does not itself trip an invariant; the defect is the inconsistent affordability authority.

## F11-4 (Low) — `repair_burst_pipe` recomputes cost instead of reading the posted record

- **Source:** `src/farmbench/tools/registry/infrastructure.ts:623-630` calls `burstPipeOutcome({ winterised:false, overdue:true, coldSnap:true, ... })` rather than reading `burstCostPosted`/the stored `repairCostCents`.
- **Caller chain:** `repair_burst_pipe` tool → recomputed `repairCostCents` returned in `data`.
- **Persisted before/after:** none when `burstCostPosted === true` (it skips the ledger), but the reported `data.repairCostCents` is a recomputation, so it can diverge from what Night actually posted if the cost authority changes.
- **Ledger/NAV effect:** none today (both authorities currently yield 65,000¢), latent mismatch tomorrow.
- **Evidence class:** source-verified.
- **Fix:** persist the posted `repairCostCents` on the field with `burstCostPosted` and return that stored value; keep `burstPipeOutcome` as the single writer at Night.
- **Regressions:** positive — reported repair cost equals the ledger posting. Negative — changing the cost constant cannot make the tool display a different number from the charge.
- **Re-verified:** `infrastructure.ts:623-647` (recompute at `:623-630`, skip ledger when posted at `:634-647`), `water-rights.ts:991-1010` (`burstPipeOutcome` cost authority) (source-verified).

## F11-5 (Low) — `WellCapacityState.condition` has no decay path

- **Source:** `src/farmbench/engine/water-rights.ts:161` default `condition: 100`, `:257` acquisition `condition: 100`; only `test_well` raises it (`tools/registry/water.ts:493`, `+5`, cap 100). `wellCapacityMm` (`water-rights.ts:283`) reads it.
- **Caller chain:** `wellCapacityMm` ← `checkIrrigationFeasibility` / `applyIrrigateCompletion`.
- **Persisted before/after:** condition never falls, so the capacity factor stays 1 unless a separate `pump`/`well` infrastructure asset fails (`infrastructure-assets.ts:2587` `pumpDependentOrdersGate`).
- **Ledger/NAV effect:** no maintenance debt accrues on the well condition seam itself; `test_well`'s 25,000¢ fee only ever helps.
- **Evidence class:** source-verified.
- **Fix:** decide the owner: either let pump/well infrastructure condition drive `WellCapacityState.condition`, or remove the duplicate field and document that failure lives only in `infrastructure.assets`. Do not leave two authorities for one physical pump.
- **Regressions:** positive — a well with a failed pump asset still blocks irrigation. Negative — a worn well cannot silently deliver full capacity.
- **Re-verified:** `water-rights.ts:154-163` (default 100), `:251-258` (acquisition 100), `:283-298` (capacity reads condition), `tools/registry/water.ts:491-496` (test_well +5) (source-verified). A grep of `wells:` writers found only `water-rights.ts:185,238,266`, `water-operations.ts:178`, `water.ts:184,502`; no other code writes `well.condition`, so the decay gap stands.

## F11-6 (Low) — Stock-water check history is a shared ring that can evict same-day records

- **Source:** `src/farmbench/engine/water-operations.ts:581` `troughChecks: [...ops.troughChecks, record].slice(-24)`; alerts read `slice(-3)` at `:1030`.
- **Caller chain:** `manage_water_ops` action `trough` → `checkStockWater` → `waterOpsAlerts`.
- **Persisted before/after:** with more than 24 herd/day records the oldest are dropped; a frozen-trough alert for an early herd can disappear before it is acted on.
- **Ledger/NAV effect:** none directly; the 600¢ ice-breaking charge is still posted per check, but the alert can be lost.
- **Evidence class:** source-verified.
- **Fix:** cap per herd/day (dedupe by `id`) rather than a global FIFO, or surface unresolved frozen checks until cleared.
- **Regressions:** positive — one herd's check is unchanged. Negative — a frozen trough stays alerted until heated or thawed.
- **Re-verified:** `water-operations.ts:576-596` (ring append `:581`), `:1005-1041` (alerts `slice(-3)` `:1030`) (source-verified).

## New findings (enhancement pass)

## NEW-01 (High) — Caller-supplied `uniformityPct`/`growthStage` override persisted pivot and crop-stage authority at irrigation settlement

- **Severity:** High (caller trust at an internal boundary; free economic gain).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry-work-orders.ts:2225-2241` (validates and accepts `uniformityPct`/`uniformity_pct`), `:2242-2252` (`growthStage`/`growth_stage`), `:2253-2266` (both written into the `irrigate_field` effect data); `src/farmbench/engine/water-rights.ts:1724-1730` (`effectData.growthStage ?? field.cropStand?.stage`, `effectData.uniformityPct ?? field.pivotUniformityPct`), `:1747-1763` (both multiply `deliveryFactor` and therefore `effectiveMm`); `:1452-1459` `WATER_CALLER_INPUT_HANDLING` (claims to be the complete caller-controlled surface; neither key is listed), `:1549-1564` `resolveIrrigationCallerInputs` (only the listed aliases are refused/echoed).
- **Caller chain:** public `irrigate_field` (`tools/registry/field-work.ts:449-470`) → `createIrrigateWorkOrder` → effect data on the `irrigate_run` order → `applyIrrigateCompletion` at completion.
- **Why it matters:** a field with a clogged pivot (persisted `pivotUniformityPct` low) or a crop outside its peak stage can pass `uniformityPct: 100` and a peak `growthStage` and receive up to 2x (uniformity 0.5 -> 1) times 1.5 (stage weight) the effective soil water from the same pumped millimetres, while paying the same water-right usage and electricity. It bypasses `inspect_pivot`/`servicePivot` and the peak-window observation, and the values are not echoed in `ignoredArgs`, so the agent is not told they were trusted.
- **Fix:** stop carrying these two keys on the effect seam: settlement should read only persisted `field.pivotUniformityPct` and `field.cropStand.stage`. If a metered reading must be transactable, add it to `WATER_CALLER_INPUT_HANDLING` with an explicit handling (record it through `inspect_pivot` into persisted state, or refuse and echo it).
- **Positive regression:** an order without extra keys settles exactly as before, and a serviced pivot raises delivered mm through the persisted uniformity.
- **Negative regression:** passing `uniformityPct: 100` on a 60-uniformity field or a non-peak `growthStage` does not raise the delivery factor; the keys appear in `ignoredArgs` (or are refused), and a second completion cannot apply them twice.

## Enhancement pass summary

- F11-1 — Confirmed (High); fix improved (lot-scoped damage and canonical price reader).
- F11-2 — Corrected (Medium, scope): `inspect_pivot` is a second writer of the phantom pivot marker; fix improved.
- F11-3 — Confirmed (Medium).
- F11-4 — Confirmed (Low).
- F11-5 — Confirmed (Low).
- F11-6 — Confirmed (Low).
- NEW-01 — New (High).
- Totals: 5 confirmed / 1 corrected / 0 invalidated / 1 new.
