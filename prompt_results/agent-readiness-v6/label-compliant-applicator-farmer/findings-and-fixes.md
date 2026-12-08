# Findings and fixes

Ranked. Every finding is source-verified in the current tree. No source was modified.

## L-A (High, confirmed) — Activation label re-check trusts caller timing values

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry-work-order-activation.ts:711-733` (`activateOperationWorkOrder`), feeding `src/farmbench/tools/work-order-label-checks.ts:363-512` (`checkZoneSprayBlocks`).
- **Re-verified:** activation still builds the `legal` context only from `args` (`registry-work-order-activation.ts:710-724`) and passes it to `checkStandardSprayBlocks` (`:725-733`), which delegates to `checkZoneSprayBlocks` with the field id as the only zone (`work-order-label-checks.ts:514-530`). `checkZoneSprayBlocks` still prefers `legal.plantBackElapsedDays` over the persisted stamp (`:440-446`), `legal.distanceToSensitiveM` over `field.distanceToWaterM` (`:426-427`), and only includes `harvestDay`/`hoursSinceApplication` when the caller supplies them (`:474-479`). (source-verified)
- **Why:** at activation the `legal` context is built **only** from `args` (`harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`). `checkZoneSprayBlocks` prefers `legal.plantBackElapsedDays` over the field's persisted plant-back stamp (`work-order-label-checks.ts:440-446`) and `legal.distanceToSensitiveM` over `field.distanceToWaterM` (`:426-427`). A caller can therefore pass a large elapsed-days or distance to clear a `PLANT_BACK`/`BUFFER` block that creation would have raised, or omit `harvestDay`/`hoursSinceApplication` so the PHI/REI label cuts are not evaluated at activation. (The separate REI entry gate at `:747` still blocks worker entry.)
- **Exact fix:** in `activateOperationWorkOrder`, build the legal context with the same state-first helper used at creation (`sprayLegalContextWithBuffer` in `src/farmbench/tools/work-order-planning.ts:442`), merging caller hints only where state supplies no authority; or reject caller-supplied timing fields at activation and always derive them from the order/field.
- **Positive regression:** order created with an active plant-back stamp; caller activates with `plantBackElapsedDays = 9999`; activation must still return `LABEL_VIOLATION` for `PLANT_BACK`.
- **Negative regression:** no stamp and no pending harvest; caller supplies a legitimate `harvestDay`; activation proceeds and the PHI cut is evaluated exactly once.

## L-B (Medium, confirmed) — Strict label policy is the default despite no public setter

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/work-order-label-checks.ts:337-348` (`strictLabelPolicy`), consumed at `:463-464`.
- **Re-verified:** `strictLabelPolicy` still returns `true` when neither `legal.labelPolicy` nor `runConfig.labelPolicy` is configured (`work-order-label-checks.ts:341-347`), and a grep for `labelPolicy` over `src/farmbench` still finds only this file (declaration at `:332`, reads at `:342-344`), i.e. no writer. (source-verified)
- **Why:** when neither `legal.labelPolicy` nor `runConfig.labelPolicy` is set, the function returns `true` (strict). A grep over `src/farmbench` finds no writer of `runConfig.labelPolicy`, so ordinary bookings run with the strict blocking set (`STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION`) even though `spray_field`'s description (`registry/field-work.ts:357`) says standard mode prices these and still books. This is compliance-conservative, but it silently removes the advertised priced path and the remediation note's "standard still defaults to opt-in" is not what the code does.
- **Exact fix:** return `false` when no policy is configured (standard is the documented default), or publish a `labelPolicy` setter/argument and document strict as opt-in. Keep the legal-mirror set always blocking.
- **Positive regression:** default booking of a pollinator-hazard spray at bloom succeeds, returns a `bloom_spray` warning, and records a `spray_pollinator` violation.
- **Negative regression:** `strict: true` returns `LABEL_VIOLATION` with `POLLINATOR` and books nothing.

## L-C (Medium, confirmed) — L/acre rate is fed into lb/acre label fields

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/application-constraints.ts:219-222` and `:264-265` (`ProductLabel.maxRateLbPerAcre`, `ApplicationConditions.rateLbPerAcre`), fed at `src/farmbench/tools/work-order-label-checks.ts:177` and `:488`.
- **Re-verified:** the interfaces still name lb/acre (`application-constraints.ts:219-222,264-267`), the checker still passes `input.rateLPerAcre` into `rateLbPerAcre` (`work-order-label-checks.ts:488`) and the field's L-based total into `annualAppliedLbPerAcre` (`:489-490`), while the catalog and tool use litres (`crop_protection.json:9`, `spray_field rate_l_ac`). (source-verified)
- **Why:** the catalog and the public tool use **L/ac** (`crop_protection.json` unit `L`, `spray_field` `rate_l_ac`), but the checker parameter is named lb/ac and the same raw number is used for both. Rate and annual-rate ceilings are therefore only correct because both sides share the same (misnamed) unit; a future lb/ac product or a unit conversion would silently mis-gate. Annual accounting (`field.sprayRateByProduct`) is likewise unit-ambiguous.
- **Exact fix:** rename to `rateLPerAcre`/`maxRateLPerAcre` throughout `ProductLabel`/`ApplicationConditions`, or convert explicitly (density per product) at the boundary and assert the unit in the tool schema.
- **Positive regression:** a 2.6 L/ac order on a 2.5 L/ac label returns `LABEL_RATE_EXCEEDED` / `MAX_RATE` with the unit echoed.
- **Negative regression:** a 2.4 L/ac order books and the annual counter increases by 2.4.

## L-D (Low, confirmed; examples corrected) — Catalog crop-protection notes contradict engine labels

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/catalog/data/products/crop_protection.json:6-54` vs `src/farmbench/engine/application-constraints.ts:696-769`.
- **Re-verified/corrected:** the broadleaf note (`crop_protection.json:12`) explicitly says "recommended rate 1.5 L/ac, engine label maximum 2.5 L/ac", so it does **not** contradict the engine on rate; its real contradiction is "Requires sprayer_applicator cert" while `herbicide-broadleaf` sets no `restrictedUse` (`application-constraints.ts:698-711`). The confirmed rate mismatches are `insecticide-generic` 0.5 vs engine 0.75 (`json:32` vs `constraints:727`) and `fungicide-generic` 0.75 vs engine 1.0 (`json:42` vs `constraints:742`). The `fungicide-blight` note matches the engine (1.2 L/ac, 7-day PHI, 4 h rainfast, 20 m buffer; `json:52` vs `constraints:754-768`). (source-verified)
- **Why:** notes quote rates and certification requirements that differ from the engine table. Notes are not consumed by any gate, so they cannot override rules, but an agent reading the catalog is misinformed.
- **Exact fix:** generate the notes from `CROP_PROTECTION_LABELS`, or delete the numeric claims and point at `get_crop_protection_label`.
- **Positive regression:** every catalog note's rate equals the engine maximum.
- **Negative regression:** editing a note cannot change a booking decision.

## L-E (Low, confirmed) — Prompt-referenced lat docs are absent

- **Evidence class:** source-verified.
- **File/symbol:** `lat.md/` (glob).
- **Re-verified:** a glob of `lat.md/*.md` returns none of `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md`. (source-verified)
- **Why:** these four files do not exist in the current tree, though the prompt treats them as the implementation map.
- **Exact fix:** restore the docs or update the references to the current map files (`tools.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`).
- **Positive regression:** all referenced lat docs resolve.
- **Negative regression:** a stale reference is reported by `lat check`.

## New findings (enhancement pass)

## NEW-01 (Medium) - Annual rate cap is checked against completed sprays only, so queued orders can exceed the label's annual maximum

- **Severity:** Medium
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/work-order-label-checks.ts:422-423` and `:489-490` (annual total read from `field.sprayRateByProduct`); `src/farmbench/engine/crop-operations.ts:927,1057-1064` (`sprayRateByProduct` is incremented only at completion); `src/farmbench/engine/application-constraints.ts:564-573` (`ANNUAL_RATE` cut).
- **Why:** both the booking and activation gates read the field's annual applied total from `field.sprayRateByProduct`, which is written only when a spray order completes (`crop-operations.ts:1060-1064`). Open or queued spray orders contribute nothing, so an agent can book and activate several orders that individually pass the remaining annual headroom and then complete them all, exceeding `annualMaxRateLPerAcre`. The label reason is priced/blocked at booking time only against already-completed history, and completion does not re-check the cap. This is an over-application compliance gap that needs deliberate queuing to trigger.
- **Exact fix:** reserve the ordered rate at work-order creation (add open-order rates per field/product to `annualAppliedLbPerAcre`), or enforce the annual cap at completion with a refusal/rollback and release the reservation on cancel. Keep the per-zone plot accounting in the reservation.
- **Positive regression:** annual max 5.0, 4.0 already applied, one open order at 0.6: a second order at 0.6 is refused with `ANNUAL_RATE` until the first completes or is cancelled.
- **Negative regression:** a single order at 0.6 with 4.0 applied still books and completes, and the counter becomes 4.6; cancelling an open order releases its reservation.

## Enhancement pass summary

| Finding | Disposition | Basis |
| --- | --- | --- |
| L-A | Confirmed (High) | `registry-work-order-activation.ts:710-733`; `work-order-label-checks.ts:426-427,440-446,474-479,514-530` |
| L-B | Confirmed (Medium) | `work-order-label-checks.ts:337-348`; no writer of `labelPolicy` |
| L-C | Confirmed (Medium) | `application-constraints.ts:219-222,264-267`; `work-order-label-checks.ts:488-490` |
| L-D | Corrected (Low; examples) | `crop_protection.json:6-54`; `application-constraints.ts:696-769` |
| L-E | Confirmed (Low) | `lat.md/*.md` glob |
| NEW-01 | New (Medium) | `work-order-label-checks.ts:422-423,489-490`; `crop-operations.ts:927,1057-1064` |

Counts: 4 confirmed, 1 corrected, 0 invalidated, 1 new. Runtime not re-probed.
