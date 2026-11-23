# Stage 6 — Digestate

The question is whether returned digestate changes soil nutrient state. It does: `applyDigestate` calls the shared `applyNutrients` soil path, raising `nitrogenKgHa` and `nitrateNitrogenKgHa`, and adds organic residue to the field. The effect is real and reaches book NAV through the soil-quality bucket. The defect is that it is unbounded and non-idempotent — the day/year stamps it writes are never read, so an agent can call the tool repeatedly in one day to stack nutrients and residue with no cap, per-day guard or notice.

## What works

- `applyDigestate` (`src/farmbench/engine/diversified-enterprises.ts:804-837`) requires a built digester (`:809-815`), resolves a real field (`:816-818`), refuses energy sites (`:819-821`), computes `nitrogenKgHa = max(1, round(head * 0.02))` from live herd head (`:822-823`), calls `applyNutrients(field.soil, { nitrogenKgHa })` (`:827`) and adds `head * 0.5` to `residueKgHa` (`:828`). It returns a committed state from its tool handler (`src/farmbench/tools/registry/diversification.ts:193-222`) via the dispatcher (`src/farmbench/runner/dispatcher.ts:1308,1368`). [[lat.md/environmental-systems#Manure storage and valorization]]
- `applyNutrients` (`src/farmbench/engine/soil.ts:568-577`) delegates to `applyNutrientFlux` (`:629-670`), which adds the application to the existing pool (`available = soil[field] + applied[field]`, `:644`) and returns updated `nitrogenKgHa` and `nitrateNitrogenKgHa` (`:660-669`). The unit test asserts soil N increases after one application (`tests/unit/engine/diversified-enterprises.test.ts:91-98`).
- The changed nitrogen reaches NAV: `environmentalQualityBreakdown` reads `soil.nitrogenKgHa` and folds a bounded 0.5–1.1 soil-quality factor into `soilQualityCents` (`src/farmbench/engine/scoring.ts:248-283,306-323`). A field with sub-reference N gains book value from digestate.
- `FieldObservation` exposes `soilNitrateKgHa` and `residueKgHa` (`src/farmbench/engine/observe.ts:225-226`), so the agent can observe the soil effect on the next read. [[lat.md/crops#Soil]]

## What is broken or missing for an AI agent

- **Repeat applications are unbounded.** `applyDigestate` writes `lastDigestateDay` and `lastDigestateYearIndex` only when the phase is not night (`src/farmbench/engine/diversified-enterprises.ts:829-834`), and those fields are declared at `src/farmbench/engine/state/field-state.ts:193-194` but have **no reader anywhere in `src/` or `tests/`** (verified by full-repo grep). There is no once-per-day or once-per-year check, so 100 calls at 150 head would add ~300 kg/ha N and ~7,500 kg/ha residue with no rejection.
- **No nutrient or residue cap at the seam.** `applyNutrientFlux` validates only finiteness and non-negativity (`soil.ts:633-657`); no invariant caps `nitrogenKgHa` or `residueKgHa`. The NAV soil-quality factor is clamped at 1.1 (`scoring.ts:276-279`), which caps *value* but not the underlying physical state or residue-driven effects. A repeated-application strategy can mint NAV up to the 1.1 ceiling without any digestate feedstock being consumed.
- **No digestate observation or notice.** `buildObservation` has no digestate count, N-applied or "already applied today" field, and the `digester` profit opportunity mentions only building/selling biogas (`src/farmbench/engine/profit-opportunities.ts:193-197`), so an agent cannot tell whether it already spread digestate on a field. [[lat.md/tools#Observations]]
- Night-phase applications skip even the stamp (`:829-831`), and `build_digester`/`apply_digestate` are phase `'M/A/E'` (`diversification.ts:150,199`) so the dispatcher blocks night calls anyway (`dispatcher.ts:1001-1022`); the dead branch is a minor code smell.

## How to fix

- Read the stamps before applying: reject with `ALREADY_APPLIED` when `lastDigestateYearIndex === clock.yearIndex && lastDigestateDay === clock.day`, and add a bounded annual N budget per digester (e.g. `digestateNAppliedKg <= annualDigestateCapKg`) derived from herd size.
- Add a seeded test dispatching `apply_digestate` twice on one field/day and asserting the second call is rejected and soil N/residue are unchanged; add an invariant or clamp for `residueKgHa` if it feeds other mechanics.
- Expose `digestateNAppliedKg`, `lastDigestateDay` and a `digestate` alert in `buildObservation`/`get_enterprise_status` so the agent can see both the effect and the cooldown.

## Evidence

Source-verified: `diversified-enterprises.ts:804-837`; `field-state.ts:193-194`; `soil.ts:568-577,629-670`; `scoring.ts:248-283,306-323`; `observe.ts:225-226`; `diversification.ts:193-222,150,199`; `dispatcher.ts:1001-1022,1308,1368`; `tests/unit/engine/diversified-enterprises.test.ts:91-98`. Full-repo grep found no reader of `lastDigestateDay`/`lastDigestateYearIndex`. The seed-1 probe spread no digestate, so the unbounded effect is established by source and the one-application unit test, not by a multi-call runtime probe.
