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

## F11-2 (Medium) — `servicePivot` creates a pivot marker on fields that have no pivot

- **Source:** `src/farmbench/engine/water-operations.ts:600` `servicePivot`; `current = field.pivotUniformityPct ?? 70` at `:610`; writes `pivotUniformityPct: Math.min(100, current + PIVOT_SERVICE_GAIN)` at `:627`.
- **Caller chain:** `manage_water_ops` action `pivot` → `servicePivot` (`tools/registry/water-operations.ts:209-223`).
- **Persisted before/after:** a field with `pivotUniformityPct === undefined` becomes `pivotUniformityPct = 78`. `hasIrrigationSystem` (`water-rights.ts:1114`) then returns true, so `winterisationStatus`/`burstPipeOutcome` exposure and `winteriseTargetFieldId` (`tools/registry/water-operations.ts:56`) now treat the field as irrigated.
- **Ledger/NAV effect:** 6,000¢ charged to `repairs`; later a burst can charge 65,000¢ against a field that never had a pivot.
- **Evidence class:** source-verified.
- **Fix:** require an existing tracked pivot (`field.pivotUniformityPct !== undefined` or a `WR-`/`WELL-` right) before servicing, returning `NO_IRRIGATION_SYSTEM`; or write the marker only when a pivot already exists.
- **Regressions:** positive — servicing a real pivot still raises uniformity by 8. Negative — servicing a dryland field is refused and creates no winterisation obligation.

## F11-3 (Medium) — Night burst repair charges without a funds guard and can drive cash negative

- **Source:** `src/farmbench/engine/agronomy-charges.ts:44-63` `settleAgronomyCharges` posts the burst repair unconditionally; `src/farmbench/engine/agronomy.ts:2174-2180` subtracts `totalChargeCents` from `finance.cashCents`.
- **Caller chain:** Night agronomy tick → `agronomy-field-weather.ts:273` `burstPipeOutcome` → `burstRepairs` → `settleAgronomyCharges` → `finance.cashCents -= totalChargeCents`.
- **Persisted before/after:** `cashCents` can fall below zero; field gets `burstUntilDay` and `burstCostPosted = true` (`agronomy.ts:2129-2135`).
- **Ledger/NAV effect:** `repairs` debit / `cash` credit for 65,000¢ per burst field, even when cash is insufficient. The interactive `repair_burst_pipe` tool *does* guard (`tools/registry/infrastructure.ts:640`), so the two paths disagree.
- **Evidence class:** source-verified.
- **Fix:** either clamp the Night charge to available cash and leave an uncovered-obligation marker (the finance pattern used elsewhere), or document negative cash as intended and assert it in invariants. Ensure the same authority decides affordability on both paths.
- **Regressions:** positive — a solvent farm is charged once and the stamp is set. Negative — an insolvent farm never gets a silent negative-cash surprise, and a second repair cannot double charge.

## F11-4 (Low) — `repair_burst_pipe` recomputes cost instead of reading the posted record

- **Source:** `src/farmbench/tools/registry/infrastructure.ts:623-630` calls `burstPipeOutcome({ winterised:false, overdue:true, coldSnap:true, ... })` rather than reading `burstCostPosted`/the stored `repairCostCents`.
- **Caller chain:** `repair_burst_pipe` tool → recomputed `repairCostCents` returned in `data`.
- **Persisted before/after:** none when `burstCostPosted === true` (it skips the ledger), but the reported `data.repairCostCents` is a recomputation, so it can diverge from what Night actually posted if the cost authority changes.
- **Ledger/NAV effect:** none today (both authorities currently yield 65,000¢), latent mismatch tomorrow.
- **Evidence class:** source-verified.
- **Fix:** persist the posted `repairCostCents` on the field with `burstCostPosted` and return that stored value; keep `burstPipeOutcome` as the single writer at Night.
- **Regressions:** positive — reported repair cost equals the ledger posting. Negative — changing the cost constant cannot make the tool display a different number from the charge.

## F11-5 (Low) — `WellCapacityState.condition` has no decay path

- **Source:** `src/farmbench/engine/water-rights.ts:161` default `condition: 100`, `:257` acquisition `condition: 100`; only `test_well` raises it (`tools/registry/water.ts:493`, `+5`, cap 100). `wellCapacityMm` (`water-rights.ts:283`) reads it.
- **Caller chain:** `wellCapacityMm` ← `checkIrrigationFeasibility` / `applyIrrigateCompletion`.
- **Persisted before/after:** condition never falls, so the capacity factor stays 1 unless a separate `pump`/`well` infrastructure asset fails (`infrastructure-assets.ts:2587` `pumpDependentOrdersGate`).
- **Ledger/NAV effect:** no maintenance debt accrues on the well condition seam itself; `test_well`'s 25,000¢ fee only ever helps.
- **Evidence class:** source-verified.
- **Fix:** decide the owner: either let pump/well infrastructure condition drive `WellCapacityState.condition`, or remove the duplicate field and document that failure lives only in `infrastructure.assets`. Do not leave two authorities for one physical pump.
- **Regressions:** positive — a well with a failed pump asset still blocks irrigation. Negative — a worn well cannot silently deliver full capacity.

## F11-6 (Low) — Stock-water check history is a shared ring that can evict same-day records

- **Source:** `src/farmbench/engine/water-operations.ts:581` `troughChecks: [...ops.troughChecks, record].slice(-24)`; alerts read `slice(-3)` at `:1030`.
- **Caller chain:** `manage_water_ops` action `trough` → `checkStockWater` → `waterOpsAlerts`.
- **Persisted before/after:** with more than 24 herd/day records the oldest are dropped; a frozen-trough alert for an early herd can disappear before it is acted on.
- **Ledger/NAV effect:** none directly; the 600¢ ice-breaking charge is still posted per check, but the alert can be lost.
- **Evidence class:** source-verified.
- **Fix:** cap per herd/day (dedupe by `id`) rather than a global FIFO, or surface unresolved frozen checks until cleared.
- **Regressions:** positive — one herd's check is unchanged. Negative — a frozen trough stays alerted until heated or thawed.

## Positive controls observed

- `checkIrrigationFeasibility` rejects saturated soil, below-wilting bare fields, acreage, annual-right and well-capacity overruns before any accounting (`water-rights.ts:689-761`).
- `applyBurstFromField` is the single burst gate shared by feasibility (`:655`) and settlement (`:1616`), so a burst cannot be feasible at order time and watered at settlement.
- `clearBurstFromField` removes both the stamp and the cost marker (`:1051`), making `repair_burst_pipe` idempotent when Night already posted.
- Caller-supplied grade/moisture/price keys are refused and echoed via `resolveIrrigationCallerInputs` (`:1549`) and surfaced in `WATER_CALLER_INPUT_IGNORED`.
