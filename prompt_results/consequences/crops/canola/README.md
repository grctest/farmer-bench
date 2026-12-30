# Consequence audit — canola

Static, source-first audit of `prompts/consequences/crops/08-canola.md` for spring canola (`canola`). All files under `prompt_results/consequences/crops/canola/` were re-derived from the current tree on 2026-12-29; prior report content and any prior findings are historical only.

## Scope and run identity

- Crop: `canola` — "Canola/rapeseed (spring type)" (`src/farmbench/catalog/data/crops/canola.json`).
- Coupling comparisons: legume predecessors `soybean`, `alfalfa`, `cover_mix`; oilseed comparison `sunflower`.
- Default audit identity (applies to every evidence item in this folder unless a row says otherwise): seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days.
- Repeats: seeds `2` and `3` for year-boundary claims at 730 days; `realism_v1` for crusting and small-seed storage seams.
- Opening scenario (`src/farmbench/engine/scenario.ts#buildStartingState`): one 40-acre field `F-001` (parcel `lease`, soil from `startingSoil()`), no `cropStand`, no `fieldHistory`, empty `apiary` (`[]`), opening cash from `STARTING_CASH_CENTS`, opening ledger posted by `postLedgerEntry`. Canola must be planted by the agent through `plant_field`.

## Evidence classes and method

- **source-verified** — read from the current tree (`src/`, `lat.md/`, catalog JSON) on 2026-12-29. All claims in the gate, matrix, findings, and verification files are source-verified unless tagged otherwise.
- **committed-artifact** — catalog JSON / documentation values, cross-checked against the code that reads them.
- **runtime-probed** — none. Runtime behaviour was **not** re-probed. No fixed-seed public-dispatcher probe was run; no tests, lint, typecheck, `lat check`, full check chain, or live providers were executed.
- **historical** — prior `prompt_results/` content, kept only as a lead and superseded.

No status was taken from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.

## Evidence summary

| Check | Result |
|---|---|
| Prompt §3 source anchors checked | all resolve in the current tree (`src/farmbench/**`) |
| Catalog flags verified at live call sites | GDD 5/30/1100, `vernalization_included:false`, planting window Mar 15–Apr 15 (opt Apr 1–15), harvest Jul 25–Aug 15, 60 bu/ac, 1,050¢/bu, seed 5.5 lb/ac, 0.65 final stand, N reference 80 lb/ac, `nitrogen_credit_lb_ac:null`, `pollination_effect:"fs25_boosted"`, flags `pollination_dependent` and `storage_sensitive`, rotation interval 2 |
| Legume N credit / +2% quality credit | **Absent for canola** in the settlement predicate (`rotationQualityCreditEligibleSuccessor`) and quality grading; an advisory projection still reports a credit (F4) |
| `fs25_boosted` pollination live caller | `CROP_POLLINATION.canola = [0.5, POLLINATION_EFFECT_SENSITIVITY['fs25_boosted']]` (`0.5`); called by `canonicalPollinationFactor` in the agronomy tick and by `harvestPollinationValueFactor` at harvest |
| Pod shatter live caller | `canolaShatterPct` in `crop-completion-harvest.ts` (`exposureQuantityFactor`, `US No. 2` ceiling at ≥20%) and in `observe-alerts.ts`; standing shatter via `standingShatterPct` → `stand.shatterPct` |
| Small-seed storage/settlement | oilseed handling profile (`handling_class:"oilseed"`) drives drying, shrink, silo-heating (oilseed gate 15%/15 C/12 h), mixing and settlement; `storage_sensitive` drives 1.25× shrink and 1.5× grade aging |
| Runtime probe | not performed (no operator authorization) |

## Overall verdict

**Partially functional** (technical support) — **Not verifiable** (economic result, no runtime probe).

- **Technical support:** Partially functional. Canola's defining chain is wired in current source: the 5.5 lb/ac catalog rate and 0.65 final-stand fraction bound a 60 bu/ac ceiling; early frost (`frostPlantingGate` + `plantingFrostStandFails`), cold-seedbed crusting (`crustingEmergenceLossFraction`, `replantTriggered`), flowering heat (`FLOWERING_HEAT_RULES.canola`), water stress (`WATER_STRESS_KY.canola`) and the `fs25_boosted` pollination factor are all reached from the agronomy tick; pod shatter (`canolaShatterPct`) reaches harvest quantity and the US No. 2 ceiling; the crop is excluded from the legume +2% quality credit; `storage_sensitive` and oilseed handling reach Night shrink/grade aging, the oilseed silo-heating gate, and specialty-oil settlement. Gaps: no canola pest/disease profile and no canola harvest disease settlement (F1), no unharvested canola carry-over marker (F2), no pre-loss silo-heating alert (F3), a misleading advisory legume N credit for canola stands (F4), and a calendar drift in the planting-deadline view (F5). A source-derived valuation seam also makes a canola lot grade `light test weight` at any cumulative quality below 1.0 (F6).
- **Economic result:** Not verifiable. Source arithmetic bounds the mechanism (5.5 lb/ac → 605,000 seeds/ac → 393,250 emerged target; ceiling ≤ 60 × 0.65 ≈ 39 bu/ac before other factors; pollination ±7.5%; canola shatter 0–25%; 1.25× storage shrink; 1.5× grade aging; 1,050¢/bu reference), but no fixed-seed run was executed to measure cash/NAV.

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| 1. Triggerable and reachable | Pass | source-verified |
| 2. Immediate and stateful | Pass | source-verified |
| 3. Progressive and bounded | Pass | source-verified |
| 4. Propagating | Partial | source-verified |
| 5. Persistent | Partial | source-verified |
| 6. Observable and actionable | Partial | source-verified |
| 7. Recoverable at real cost | Pass | source-verified |
| 8. Valued and refused correctly | Partial | source-verified |
| 9. Settled and durable | Pass | source-verified |
| 10. Repeatable and economical | Partial | source-verified |

## Findings

| Id | Severity | Summary |
|---|---|---|
| F1 | High | Canola has no pest/disease profile and is skipped by the harvest disease settlement; `infectionPressure` is always 0 for canola. |
| F2 | Medium | An unharvested canola stand writes no field-history carry-over marker, so no carry-over alert or next-year fitness penalty. |
| F3 | Medium | No alert fires before the first silo-heating loss night for a damp canola bin; the risk is only in `get_storage_status`. |
| F4 | Medium | `nutrientAdvice.credits` reports a preceding-legume N credit (and soybean residue credit) for a canola stand, though the credit does not apply to canola. |
| F5 | Low | Canola is outside `CALIBRATED_PLANTING_WINDOWS`; the deadline read uses the single slope day (Apr 8) and starts late penalties before the catalog Apr 15 optimum end. |
| F6 | Low | Committed canola test-weight band (50/50) plus the oilseed realization (`48 + 2×quality`) means any cumulative quality below 1.0 grades `light test weight` (8% haircut). |

Details, fixes and regression pairs are in [findings-and-fixes.md](findings-and-fixes.md).

## Coverage caveats

- No runtime probe; every gate is source-verified. A fixed-seed dispatcher probe would be needed to confirm realised yields, cash and NAV.
- `realism_v1` crusting and small-seed storage seams were verified from source only.
- Hives, shared machines, bins, buyers and weather were treated as coupling paths only.
- The dual canola shatter curves (`shatterLossFactor` via `harvestShatterFactor` and `canolaShatterPct` via `exposureQuantityFactor`) are by design and share the same persisted delay source; this was read in source, not re-probed.
- The canola harvest window (Jul 25–Aug 15) is advisory (`outsideCatalogWindowWarning`); the hard harvest gate is maturity/trafficability/frost, not the calendar range.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
