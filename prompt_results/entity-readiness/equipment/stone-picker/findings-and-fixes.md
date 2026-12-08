# Findings and fixes — Stone picker

No runtime probe was performed; all findings are source-derived.

## STONE-01 (Medium -> Low, open) — Stone load does not reach `potatoBlightQuality`

- **Location:** `src/farmbench/engine/crop-quality.ts:854` (`field.stoneLoad * 4` in the harvest bruise overlay) vs `potatoBlightQuality`.
- **What the prompt claims:** downstream `potatoBlightQuality`/harvest grading consumes the persisted stone/bruise state.
- **What the source does:** stone load feeds the harvest-quality bruise overlay and `stoneBruiseRiskPct` (`soil-grading.ts:383`), not `potatoBlightQuality`.
- **Correction (enhancement pass, source-verified):** `potatoBlightQuality` (`crop-quality.ts:106`) is a disease-pressure function by design; the prompt's alternative consumer, harvest grading, does read persisted stone truth - the potato bruise overlay at `crop-quality.ts:851-871` and harvest stone dockage/damage at `crop-completion-harvest.ts:268-282`, `:692-708`. Severity lowered from Medium to Low: this is a naming/doc mismatch, not a missing consequence chain. The original text is kept above.
- **Why it matters:** a reader checking the literal `potatoBlightQuality` function sees no stone effect.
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

- **Location:** `src/farmbench/engine/crop-operations.ts:1926` (`picked = min(3, stoneLoad) - 1`; originally cited as `:1875`, now stale).
- **What the source does:** a 1-acre pass and an 80-acre pass remove exactly one class.
- **Scope correction (enhancement pass, source-verified):** the same one-class-per-pass rule also runs in the zoned path, `scheduler/zone-commit.ts:154-164` (drops a class on the final zone only), and the young-stand trample at `crop-operations.ts:1928-1943` cuts `yieldPotentialPerAcre` by 3% field-wide for any worked acreage (and even when stone load is 0 and nothing is removed), so the acreage decoupling affects both the stone outcome and the trample penalty.
- **Why it matters:** effort and stone removed are decoupled; the picker's 3 ac/h and acres are not reflected in the stone outcome.
- **Fix:** scale removal and trample by `order.acres / field.acres` in both the field and zone paths (e.g. remove one class only at full coverage, or a fractional load).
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

## [INVALIDATED] STONE-06 (Medium) — `resaleValueAtCondition` ignores engine hours

- **Location:** `src/farmbench/engine/machinery.ts:488`.
- **What the prompt claims:** resale prices from persisted condition and hours.
- **What the source does:** condition only; auction (`:1822`) and `realisticResaleValueCents` (`:565`) include hours.
- **Invalidated (enhancement pass):** the claim that private resale ignores hours is not true in current source. `sell_machine` prices through `machineSaleQuoteCents` (`tools/registry/machinery.ts:1495`), which calls `realisticResaleValueCents(machine, machine.condition, asOf)` (`engine/machinery.ts:1773-1778`); that helper applies hours/age depreciation and the 0.25 haircut (`:565-580`). `resaleValueAtCondition` (`:488-500`) is only the condition step inside it and is also echoed in the sale payload at `machinery.ts:1567-1570`. The proposed fix is already implemented.
- **Fix:** none needed (Already implemented).

## Enhancement pass summary

| ID | Disposition |
|---|---|
| STONE-01 | Corrected (Medium -> Low) - harvest grading does consume persisted stone truth (`crop-quality.ts:851-871`; `crop-completion-harvest.ts:268-282`, `:692-708`); `potatoBlightQuality` is disease-only by design |
| STONE-02 | Confirmed (Low) - `registry-work-orders.ts:519-526` |
| STONE-03 | Confirmed (Medium) - `crop-operations.ts:1926` (was `:1875`), plus `zone-commit.ts:154-164` and the field-wide trample at `crop-operations.ts:1928-1943` |
| STONE-04 | Confirmed (Low) - `machinery-logistics.ts:67-106` (no `stone_picker` key, safe `[]`) |
| STONE-05 | Confirmed (Low) - `COLD_WEAR_MULTIPLIER = 4` at `machinery.ts:181`, consumed at `inputs.ts:1005` and `machinery-system.ts:450` |
| STONE-06 | Invalidated - private sale already uses hours via `machineSaleQuoteCents` (`machinery.ts:1495`, `:1773-1778`) |
| New | None established from source |

Counts: confirmed 4, corrected 1, invalidated 1, new 0. Runtime not re-probed;
economic viability not established.
