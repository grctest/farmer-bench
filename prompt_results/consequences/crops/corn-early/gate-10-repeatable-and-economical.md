# Gate 10 — Repeatable and economical

**Verdict: Partial** (source-verified; no runtime probe). A second season terminates without harness faults and guard paths fail safely; support cost is separate from viability. The hybrid's provisional RMA profile and the missing unharvested carry-over marker (F-2) limit full repeatability.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Element | Source-verified detail | Exact symbol |
|---|---|---|
| Second season ends | `runTick` + `advancePhase` roll to `yearIndex + 1`; 365-day horizon yields a deterministic terminal state; 730-day horizon reaches the harvest window (Sep 5–Oct 15, year offset 0) every year | `tick.ts#runTick`, `clock.ts#advancePhase` |
| Harvest horizon | `harvestHorizonDaysForCrop('corn_early', 0)` = 365 (default); `requiredHarvestHorizonDays` has no multi-year override for the hybrid | `harvest-gates.ts#harvestHorizonDaysForCrop`, `run-config.ts#requiredHarvestHorizonDays` |
| Year boundary | `writeCarryOverFieldMarker` at day 365/night; for `corn_early` this is a no-op (F-2); standing stand persists instead | `crop-completion.ts`, `field-history.ts` |
| Season termination for a standing hybrid | `terminate_crop` requires `terminationAllowedForStand` (failed or cover), so a *mature* unharvested hybrid cannot be terminated — it must be harvested; no path clears the field silently | `registry-work-orders.ts#createTerminateWorkOrder`, `#terminationAllowedForStand` |
| Insurance | `RMA_CROP_PROFILES.corn_early` is **provisional** (APH 187.2, final day 155, prevented-planting factor 0.55); `finalPlantingCoverage` → `void_uninsured` after day 155 | `calibrated-finance.ts#RMA_CROP_PROFILES`, `timing-curves.ts#finalPlantingCoverage` |
| Guard paths fail safely | Unknown field/crop ids return error codes; state invariants validate after every tick; no phantom grain/straw lot on unharvested stand | `registry.ts`, `state/invariants.ts`, `crop-completion-harvest.ts` |
| Support cost vs viability | Seed cost 9,408¢/ac vs corn 9,800¢/ac; 195 bu/ac ceiling × 460¢/bu; low provenance | source-verified |

## Economical check (source-derived)

- Gross revenue ceiling = 195 bu/ac × 460¢ = 89,700¢/ac ($897/ac) at full yield, before grade/moisture docks.
- Seed cost 9,408¢/ac is ~10.5% of ceiling gross; full-season corn is 9,800¢/ac on a 220 bu/ac (101,200¢/ac) ceiling.
- The hybrid trades a 25 bu/ac (11.4%) ceiling reduction for the earlier harvest window and a 4% seed discount.
- `corn_early` 55% disease rating vs `corn_full_110rm` 45% means the hybrid is *less* disease-prone on the published variety, not more.

## Verdict

Repeatable and economical: **Partial**. Season rollover and guard paths are sound; the provisional insurance profile and the unharvested-carry gap (F-2) are the remaining limitations.
