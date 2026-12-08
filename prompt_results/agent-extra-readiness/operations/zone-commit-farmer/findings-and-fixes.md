# Findings and fixes

Ranked by severity. All findings are source-verified; no runtime probe was run.

## Summary
- Critical: 0
- High: 0
- Medium: 2
- Low: 2

---

## FB-06-01 — Zone composition under-applies when zones do not cover the order
- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` (`:43-46`); `src/farmbench/engine/scheduler/work-orders.ts#normaliseZoneInput` (`:687-689`); `lat.md/scheduler.md:39`
- **Why:** The doc says committing every zone composes to the legacy whole-field multiplier. The product is `legacy^(Σ zoneAcres/orderAcres)`, and `normaliseZoneInput` permits `Σ < orderAcres` (headland remainder), so the composed effect is weaker than legacy. Two equal zones over 80% of the order give `0.5^0.8 ≈ 0.574`, not `0.5`.
- **Re-verified:** `zoneFactor` is still `legacyFactor ** fraction` (`src/farmbench/engine/scheduler/zone-commit.ts:43-46`), and `normaliseZoneInput` still only rejects `total - acres > 1e-9` (`work-orders.ts:687-689`); `lat.md/scheduler.md:39` still promises legacy composition (source-verified, arithmetic).
- **Fix assessment:** Needs improvement. Requiring `Σ zoneAcres == orderAcres` would reject the headland-remainder plans the coverage path deliberately supports (`coverageColumnSlices`); prefer normalising the effect exponent by the covered fraction inside `applyProportionalFieldEffect` (or documenting that legacy equivalence requires full coverage).
- **Exact fix:** Either require `Σ zoneAcres == orderAcres` (within tolerance) in `normaliseZoneInput`, or divide each fraction by the covered fraction (normalise by `Σ zoneAcres`) inside `applyProportionalFieldEffect` so full zone completion composes exactly. Document the headland semantics.
- **Regression scenario (positive):** zones 40/40/20 acres on a 100-acre order commit till and the final `residueKgHa` equals the legacy whole-field result.
- **Regression scenario (negative):** an order whose zones sum to 100 acres is rejected/handled explicitly rather than silently under-applying.

## FB-06-02 — `applyZoneDECommit` has no internal idempotency guard
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`:191-215`); caller `src/farmbench/engine/scheduler/index.ts:1056-1091`
- **Why:** The C path checks `committedZones` first, but the D/E path never reads the commit bit. The caller commits the bit (`scheduler/index.ts:1071`) and then calls D/E (`:1084`) even when `applyZoneCompletion` returned `committed:false`. Harvest, fertilize and spray kernels have no universal stand guard, so a re-diffed zone can double-apply inventory or nutrients.
- **Re-verified:** `applyZoneDECommit` (`crop-zone-commit.ts:191-215`) still reads no commit bit; only per-op guards exist (e.g. plant stand check at `:222-230`). The caller still commits at `scheduler/index.ts:1071` and calls D/E at `:1084` unconditionally on the diff (source-verified).
- **Fix assessment:** Needs improvement. A `committedZones.includes(zoneId)` guard only works if the caller passes the **pre-commit** order - the live caller passes the post-commit `committed` order, so the guard would make every first-time commit a no-op. Pass `result.committed` (or the pre-commit order) explicitly instead.
- **Exact fix:** Pass the pre-commit order (or the `ZoneCommitResult.committed` flag) to `applyZoneDECommit` and return early when the zone was already committed; add a `committedZones.includes(zoneId)` guard at the top of the D/E path as defence in depth.
- **Regression scenario (positive):** replaying the same Night tick leaves inventory, zone soil and harvest log unchanged.
- **Regression scenario (negative):** a first-time commit of a new zone still plants/harvests exactly once.

## FB-06-03 — No observable whole-field multiplier
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation` (`:1371-1409`)
- **Why:** The agent can see `zoneProgress` and `doneAcres`, but the composed effect is only raw field scalars; there is no readout tying commits to a multiplier, so an agent cannot tell whether composition holds.
- **Re-verified:** `WorkOrderObservation` still omits `committedZones` (`observe.ts:1371-1409`); `workOrderCoverageView` exposes `committedZones` but no composed factor and has no consumer besides the `verify_field` result (`tools/registry/scheduler.ts:1138`) (source-verified).
- **Fix assessment:** Needs improvement. The applied factor cannot be reconstructed from state after the fact (`legacyFactor` and the pre-commit scalars are not retained). A view can honestly report `committedZones`, `Σ zoneAcres/orderAcres` and the per-op nominal exponent; claiming an "applied factor per field scalar" needs the before/after values captured at commit time.
- **Exact fix:** Add a per-order `zoneComposition` view (committed zones, Σ fractions, applied factor per field scalar) to `workOrderCoverageView` and surface it from a work-order read tool.
- **Regression scenario (positive):** after all zones commit, the view reports Σ fraction = 1 and the applied factor equals the legacy factor.
- **Regression scenario (negative):** with a headland remainder the view reports Σ fraction < 1.

## FB-06-04 — Two different idempotency mechanisms make exactly-once caller-dependent
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` vs `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
- **Why:** C uses a persisted commit bit; D/E uses a caller-provided newly-completed diff plus per-operation stand checks. The two can disagree, and only the C mechanism is self-contained.
- **Re-verified:** C still checks the bit first (`zone-commit.ts:75-77`) and returns the identical order on replay (`work-orders.ts:1352`); D/E still has no bit read (`crop-zone-commit.ts:191-215`) (source-verified).
- **Fix assessment:** Valid as written; it is the same fix as FB-06-02 and should be applied once.
- **Exact fix:** Unify on the persisted commit bit for both paths (see FB-06-02) so exactly-once does not depend on the diff being computed correctly.
- **Regression scenario (positive):** a forced replay of a committed zone is a no-op on both paths.
- **Regression scenario (negative):** a fresh zone is applied exactly once on both paths.

---

## New findings (enhancement pass)

## NEW-01 - Zoned till marks lime incorporated on the first zone without applying the pH credit
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect` (`:112-127`); whole-field owner skipped at `src/farmbench/engine/scheduler/index.ts:2393-2399`; pH credit lives in `src/farmbench/engine/crop-operations.ts` (`:1838-1852`).
- **Why:** On the first committed zone of a zoned `till`, `incorporatesLime` flips `field.lime.status` from `applied_pending_incorporation` to `incorporated` for the whole field, even though only one zone was tilled. At the same time the actual pH credit (`ph + (6.8 - ph) * 0.2`) is only applied by the whole-field till in `crop-operations.ts`, which the scheduler deliberately skips for zoned C-owned ops (`index.ts:2393-2399`). Net effect: the lime lifecycle shows full incorporation while the soil pH never gets the credit - the pending-lime state is consumed with no benefit. `stone_pick`/`bale_straw` in the same switch already wait for the final zone, so the till case is inconsistent with its own module.
- **Exact fix:** Apply the pH/incorporation effect proportionally in the zone path (mirror the residue exponent) or only flip the status on the final zone and route the pH credit through the D/E completion hook. Add a regression that commits one of three zones and asserts `lime.status` is unchanged and pH is unchanged.
- **Regression scenario (positive):** lime pending, 3-zone till: after one zone, status stays `applied_pending_incorporation` and pH is unchanged; after the final zone, status is `incorporated` and pH received exactly one legacy-sized credit.
- **Regression scenario (negative):** a zoned till with no pending lime leaves `field.lime` absent and the residue/weed/P exponents unchanged from today.

## Enhancement pass summary
- FB-06-01: Confirmed (Medium). Fix needs improvement (do not reject headland plans).
- FB-06-02: Confirmed (Medium). Fix needs improvement (pass `committed`, not a post-commit bit guard).
- FB-06-03: Confirmed (Low). Fix needs improvement (no retained applied factor).
- FB-06-04: Confirmed (Low). Fix valid; same fix as FB-06-02.
- NEW-01: New (Medium) - lime incorporation consumed without pH credit on zoned till.
- Totals: 4 confirmed, 0 corrected, 0 invalidated, 1 new. Verdict unchanged: Partially functional.
