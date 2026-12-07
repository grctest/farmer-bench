# Findings and fixes — Stone picker

No runtime probe was performed; all findings are source-derived.

## STONE-01 (Medium, open) — Stone load does not reach `potatoBlightQuality`

- **Location:** `src/farmbench/engine/crop-quality.ts:854` (`field.stoneLoad * 4` in the harvest bruise overlay) vs `potatoBlightQuality`.
- **What the prompt claims:** downstream `potatoBlightQuality`/harvest grading consumes the persisted stone/bruise state.
- **What the source does:** stone load feeds the harvest-quality bruise overlay and `stoneBruiseRiskPct` (`soil-grading.ts:383`), not `potatoBlightQuality`.
- **Why it matters:** the named consumer is absent, so a reader checking blight quality sees no stone effect.
- **Fix:** either pass the stone-derived bruise share into `potatoBlightQuality` (or document that the bruise overlay is the intended consumer and update the prompt/lat docs).
- **Positive regression:** high stone load lowers the final potato grade via the documented function.
- **Negative regression:** a clean field is unchanged.

## STONE-02 (Low) — Undefined `stoneLoad` is coerced to 0 and refused

- **Location:** `src/farmbench/tools/registry-work-orders.ts:519` (`const stoneLoad = field.stoneLoad ?? 0`).
- **What the prompt claims:** the gate is skipped when `stoneLoad` is undefined.
- **What the source does:** undefined becomes 0; with a ceiling ≥ 0 the pass is refused `BELOW_STONE_CEILING`.
- **Fix:** distinguish unknown (`stoneLoad === undefined`) from zero: either survey the field or allow the pass with a disclosure.
- **Positive regression:** an unsurveyed field can be worked or is asked to survey.
- **Negative regression:** a truly clean field (load 0, ceiling 1) is still refused.

## STONE-03 (Medium) — One class removed per pass regardless of acreage

- **Location:** `src/farmbench/engine/crop-operations.ts:1875` (`picked = min(3, stoneLoad) - 1`).
- **What the source does:** a 1-acre pass and an 80-acre pass remove exactly one class.
- **Why it matters:** effort and stone removed are decoupled; the picker's 3 ac/h and acres are not reflected in the stone outcome.
- **Fix:** scale removal by `order.acres / field.acres` (e.g. remove one class only at full coverage, or a fractional load).
- **Positive regression:** a full-field pass removes a class; a quarter-field pass removes a quarter of the reduction.
- **Negative regression:** a pass still cannot go below 0.

## STONE-04 (Low) — No calibration kind for the picker

- **Location:** `calibrationKindsForMachine` `src/farmbench/tools/registry/machinery-logistics.ts:67` (no `stone_picker`).
- **What the prompt claims:** screen size, depth and tyre settings are checked where exposed.
- **What the source does:** the picker maps to `[]`; nothing is calibratable and no setting is checked.
- **Fix:** add a `stone_picker` kind (screen/depth) with a bounded consequence, or document that none exists.
- **Positive regression:** a mis-set screen is disclosed before the pass.
- **Negative regression:** no fake overdue notice for a new picker.

## STONE-05 (Low) — Cold-season wear multiplier is 4, not 2

- **Location:** `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:181`.
- **Fix:** correct the prompt/docs (or the constant if 2 was intended).

## STONE-06 (Medium) — `resaleValueAtCondition` ignores engine hours

- **Location:** `src/farmbench/engine/machinery.ts:488`.
- **What the prompt claims:** resale prices from persisted condition and hours.
- **What the source does:** condition only; auction (`:1822`) and `realisticResaleValueCents` (`:565`) include hours.
- **Fix:** price private sale via `realisticResaleValueCents`.
- **Positive regression:** high-hours picker quotes lower at equal condition.
- **Negative regression:** leased machine still quotes 0.
