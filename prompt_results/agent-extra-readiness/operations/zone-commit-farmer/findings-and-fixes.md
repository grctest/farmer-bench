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
- **Exact fix:** Either require `Σ zoneAcres == orderAcres` (within tolerance) in `normaliseZoneInput`, or divide each fraction by the covered fraction (normalise by `Σ zoneAcres`) inside `applyProportionalFieldEffect` so full zone completion composes exactly. Document the headland semantics.
- **Regression scenario (positive):** zones 40/40/20 acres on a 100-acre order commit till and the final `residueKgHa` equals the legacy whole-field result.
- **Regression scenario (negative):** an order whose zones sum to 100 acres is rejected/handled explicitly rather than silently under-applying.

## FB-06-02 — `applyZoneDECommit` has no internal idempotency guard
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`:191-215`); caller `src/farmbench/engine/scheduler/index.ts:1056-1091`
- **Why:** The C path checks `committedZones` first, but the D/E path never reads the commit bit. The caller commits the bit (`scheduler/index.ts:1071`) and then calls D/E (`:1084`) even when `applyZoneCompletion` returned `committed:false`. Harvest, fertilize and spray kernels have no universal stand guard, so a re-diffed zone can double-apply inventory or nutrients.
- **Exact fix:** Pass the pre-commit order (or the `ZoneCommitResult.committed` flag) to `applyZoneDECommit` and return early when the zone was already committed; add a `committedZones.includes(zoneId)` guard at the top of the D/E path as defence in depth.
- **Regression scenario (positive):** replaying the same Night tick leaves inventory, zone soil and harvest log unchanged.
- **Regression scenario (negative):** a first-time commit of a new zone still plants/harvests exactly once.

## FB-06-03 — No observable whole-field multiplier
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation` (`:1371-1409`)
- **Why:** The agent can see `zoneProgress` and `doneAcres`, but the composed effect is only raw field scalars; there is no readout tying commits to a multiplier, so an agent cannot tell whether composition holds.
- **Exact fix:** Add a per-order `zoneComposition` view (committed zones, Σ fractions, applied factor per field scalar) to `workOrderCoverageView` and surface it from a work-order read tool.
- **Regression scenario (positive):** after all zones commit, the view reports Σ fraction = 1 and the applied factor equals the legacy factor.
- **Regression scenario (negative):** with a headland remainder the view reports Σ fraction < 1.

## FB-06-04 — Two different idempotency mechanisms make exactly-once caller-dependent
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` vs `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
- **Why:** C uses a persisted commit bit; D/E uses a caller-provided newly-completed diff plus per-operation stand checks. The two can disagree, and only the C mechanism is self-contained.
- **Exact fix:** Unify on the persisted commit bit for both paths (see FB-06-02) so exactly-once does not depend on the diff being computed correctly.
- **Regression scenario (positive):** a forced replay of a committed zone is a no-op on both paths.
- **Regression scenario (negative):** a fresh zone is applied exactly once on both paths.
