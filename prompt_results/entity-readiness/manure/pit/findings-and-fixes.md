# Findings and fixes - manure pit (`pit`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 1 Critical, 0 High, 6 Medium, 3 Low (original; final counts in the Enhancement pass summary).

---

## PIT-01 - MMP filing can violate the plan invariant and fault the harness

- Severity: Critical
- Evidence: source-verified
- Symbols: `tools/registry/compliance.ts:174` (`animalUnitCapacity: status.animalUnitCapacity`),
  `engine/manure-management.ts:246-258` (`mmpRequired` uses `effectiveAnimalUnits`),
  `engine/state/manure-invariants.ts:214-215` (`!mmpApplicable(filing.animalUnitCapacity)`).
- Re-verified: `registry/compliance.ts:174`; `manure-management.ts:257-258`;
  `manure-invariants.ts:214-215,225`. The fee is posted (`registry/compliance.ts:192-199`) before
  the invariant throws (source-verified).
- Why it matters: a farm made MMP-applicable by its herd (design capacity
  <= 500 AU, e.g. 400 AU standard facilities and no storage) writes a filing
  whose `animalUnitCapacity` is <= 500. The next invariant pass throws
  `TypeError: manure management plan filing is invalid`, which is a harness
  fault/state corruption, not a gameplay rejection.
- Exact fix: persist the effective capacity on the filing, e.g.
  `animalUnitCapacity: status.effectiveAnimalUnits` in
  `fileManureManagementPlan`, or relax the invariant to accept any positive
  capacity and validate `mmpApplicable` against the persisted effective AU.
  Apply the same authority to `sweepMmpDeadlines` (`compliance.ts:653-655,714-716`).
- Positive regression: herd raises effective AU above 500 with design capacity
  400; `file_report report_type=mmp` succeeds and invariants pass; the filing
  records the effective AU and the construction-review check sees it.
- Negative regression: a filing with `animalUnitCapacity` 0 or negative is
  still rejected by the invariant.

## PIT-02 - Construction-review notice points to `file_report`, which silently no-ops

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/observe-alerts.ts:3360-3361`; `tools/registry/compliance.ts:499-598`;
  actual writer `tools/registry/finance-filings.ts:32-76` (`record_construction_review`).
- Re-verified: `observe-alerts.ts:3360-3361`; no construction-review branch in `file_report`
  (`registry/compliance.ts:485-493,574-598`); writer `finance-filings.ts:32-76`
  (source-verified).
- Why it matters: `CONSTRUCTION_REVIEW_REQUIRED/OVERDUE` advertise `file_report`,
  but no `report_type` maps to construction review; `file_report` falls through
  to `penalty === 0` and returns `OK` without changing state. An agent that
  follows the notice believes the review is filed while the 25,000c penalty
  remains armed.
- Exact fix: point the notice at `record_construction_review` (or add a
  `construction_review` branch to `file_report` that calls
  `recordConstructionReview`).
- Positive regression: after `record_construction_review yearIndex=<current>`,
  the Night check sees a passed review and posts no penalty.
- Negative regression: a notice code with no registered enabling tool resolves
  to `undefined` rather than a silently successful wrong tool.

## PIT-03 (Medium -> High) - Same-day repeated compost application applies nutrients without a second cost

- Severity: High
- Evidence: source-verified
- Symbols: `engine/soil-amendments.ts:253-261` (idempotent no-op returns
  `costCents: 0`), `engine/manure-storage.ts:1056-1108` (nutrients applied and
  windrow removed regardless).
- Re-graded: identical shared mechanism and impact as `CW-01` (compost-windrow), which rates it
  High as an economically exploitable nutrient mint. Canonical ID: CW-01.
- Why it matters: applying two cured windrows to one field on one day charges
  the amendment once but credits the second windrow's N/P/K, an exploitable
  nutrient mint.
- Exact fix: in `applyFinishedCompost`, if `applied.data.costCents === 0` and the
  field already has an amendment record for this amendment/clock, return a
  specific `PREREQUISITE`/`ALREADY_APPLIED` code without applying nutrients or
  consuming the windrow; or give the compost path its own per-windrow
  idempotency key.
- Positive regression: two windrows applied to the same field on different days
  each charge and each add nutrients.
- Negative regression: a repeat on the same day leaves field nutrients and
  windrow count unchanged and returns a non-OK code.

## PIT-04 - Compost from an unsupported feedstock species is consumed for no nutrients

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:449-453` (`manureProfileIdForSpecies`
  returns null for e.g. `sheep`), `engine/manure-storage.ts:1035-1108`.
- Why it matters: `calculateManureNutrients` returns null, so no soil nutrients
  settle, but the amendment cash is charged and the windrow is deleted. The
  agent loses mass and money with no readable error.
- Exact fix: reject before charging when the feedstock species has no profile,
  e.g. return `UNSUPPORTED` in `applyFinishedCompost` if
  `manureProfileIdForSpecies(windrow.feedstockSpeciesId) === null`, or map all
  herded species to a profile.
- Positive regression: a pig/cattle/layer windrow applies nutrients and is
  removed.
- Negative regression: a sheep windrow returns `UNSUPPORTED`, keeps the
  windrow, and posts no ledger entry.

## PIT-05 - Compost outlet is gated differently from `apply_manure`

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:998-1051` vs `tools/registry/manure.ts:324-330,552-591`.
- Correction (scope): the `apply_manure` winter authority is
  `manureManagementStatus(...).animalUnitCapacity` (design + registered storage AU), not
  `effectiveAnimalUnits` (`registry/manure.ts:324-330,460-488`); the compost path uses
  storage-only `manureStorageAnimalUnits` (`manure-storage.ts:1044`). The outlet gap is real but
  the named authority was wrong. `apply_manure` also passes `waterClass`,
  `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` into the setback check
  (`registry/manure.ts:552-569`), which the compost path does not.
- Why it matters: `apply_manure` penalises unknown state distances and derives
  winter applicability from the capacity authority (`animalUnitCapacity`, design + storage);
  the compost path does neither, so the same manure can be spread with weaker gate
  enforcement through compost.
- Exact fix: factor one `manureApplicationGate(state, field, clock)` helper
  used by both outlets, including the unknown-distance penalty and the
  `manureManagementStatus(...).effectiveAnimalUnits` authority.
- Improved fix: use `manureManagementStatus(...).animalUnitCapacity` (or better, one explicitly
  named winter-spread AU accessor) rather than `effectiveAnimalUnits`, and pass `waterClass`,
  `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` through the shared gate;
  regression-check `apply_manure` as well as compost since the helper is shared.
- Positive regression: a field with unknown distances gets the same efficacy
  cut through both outlets.
- Negative regression: a field with known, compliant distances gets no cut
  through either outlet.

## PIT-06 - `manure_storage` waste duty is never enforced or charged

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:86,100,110-122,634-659`;
  `tools/registry/operations.ts:199-204,329-336`.
- Why it matters: the duty is published in `WASTE_DUTY_REGULATIONS` and priced
  in `DUTY_COST_CENTS`, but nothing adds it to `missedDuties` and neither
  `collect_waste` nor `contain_spill` can charge it. It is decorative.
- Exact fix: add `manure_storage` to the Night `missedDuties` when a storage
  facility is above its freeboard (reuse `manureStorageSafe`), and allow
  `collect_waste`/`contain_spill` to name the duty.
- Positive regression: a pit above 90% fill produces a missed-duty inspection
  charge for `manure_storage`.
- Negative regression: a pit below freeboard never incurs the duty.

## PIT-07 - Freeboard alert branch is unreachable

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1143-1168`.
- Re-verified: the `else if (!manureStorageSafe(...))` at `:1154-1159` is reachable only below
  80% fill, where `capacity - level >= 0.1 * capacity` always holds
  (`waste-system.ts:406-422`) (source-verified).
- Why it matters: the `else if (!manureStorageSafe(...))` branch is only
  reached when `fill < 0.8`, where `capacity - level >= 0.2*capacity` is always
  above the 10% freeboard, so the advertised `manure:unsafe_freeboard` alert can
  never fire.
- Exact fix: evaluate the freeboard alert independently of the near-capacity
  branch (separate `if`, not `else if`), or lower the freeboard threshold below
  the near-capacity cut.
- Positive regression: a facility at 95% fill emits both the near-capacity and
  freeboard alerts.
- Negative regression: a facility at 10% fill emits neither.

## PIT-08 - Facility condition decays with no repair path

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/finance/structure-wear-night.ts:12,33-52`;
  `engine/scoring-nav-helpers.ts:58-70`; `tools/registry/machinery-repair.ts:437-579`.
- Correction (stale reference): the wear constant is at `structure-wear-night.ts:12` and the
  facility wear write at `:33-52` (the file is 54 lines). `repair_structure` returns
  `UNKNOWN_STRUCTURE` for an unknown id (`machinery-repair.ts:453-455`), not `UNKNOWN_ID`.
- Why it matters: condition loses 0.5 points every 30 days and permanently
  derates NAV, but `repair_structure` only repairs `state.structures`, never
  `extendedSystems.manureStorage.facilities`.
- Exact fix: extend `repair_structure` (or add a `manage_manure action=repair`)
  to restore manure facility condition at a priced cost.
- Positive regression: repairing a worn pit restores condition and NAV.
- Negative regression: repairing an unknown facility id returns `UNKNOWN_STRUCTURE`
  without changing cash.

## PIT-09 - MMP overdue alert clears after the penalty, while the fee is still unpaid

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1270-1283`, `engine/compliance.ts:649-713`,
  `engine/manure-storage.ts:1296-1301`.
- Why it matters: `mmpCadenceView` skips a year once `mmp_penalized:<year>` is
  recorded, so the `manure:mmp_overdue` alert disappears even though the annual
  update is still unpaid; `mmpOverduePenaltyCents` is also an uncalled wrapper.
- Exact fix: distinguish `penalized` from `paid` in `mmpCadenceView` and keep
  the alert while `lastAnnualFeePaidYearIndex` is behind; delete or wire
  `mmpOverduePenaltyCents`.
- Positive regression: after the Night penalty the alert remains with a
  "penalized, still unpaid" message and `file_report` enabling tool.
- Negative regression: once the annual update is filed, the alert clears.
- Re-verified: the skip is `applications.includes(MMP_PENALTY_PREFIX + dueYear)` at
  `manure-storage.ts:1277`; `mmpOverduePenaltyCents` `:1296-1301` has no caller in `src/farmbench`
  (source-verified).

## PIT-10 - Prompt premise: three tables do not all load `pit`

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:37-66` (`MANURE_PROFILE_BANDS` is
  species-keyed), `engine/waste-system.ts:758-810` (`WASTE_DUTY_REGULATIONS` is
  duty-keyed), `engine/manure-storage.ts:89-93,317-323`.
- Why it matters: the audit premise conflates the overflow-fine kind table, the
  registration cost table and unrelated profile/duty tables; a reader could
  believe capacity is a kind constant.
- Exact fix: correct the prompt/design text to say `MANURE_STORAGE_KINDS` holds
  the overflow fine, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` holds the
  capacity price, and `pit` is not a key in the profile or duty tables.
- Positive regression: documentation names each table's actual key space.
- Negative regression: `lat check`/link validation still resolves the cited
  symbols.
- Re-verified: `MANURE_PROFILE_BANDS` `manure-application.ts:37-66`,
  `WASTE_DUTY_REGULATIONS` `waste-system.ts:758-810`, `MANURE_STORAGE_KINDS`
  `manure-storage.ts:89-93` and `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` `:317-323`
  (source-verified).

## New findings (enhancement pass)

## NEW-01 - Selling the last head of a herd strands its stored manure

- Severity: Medium
- Evidence: source-verified
- Symbols: `tools/livestock/registry-livestock-sales.ts:1313-1322` (a fully sold herd is dropped together with its `manureKg`), `engine/manure-storage.ts:392-400` (`herdManureKg` sums only live herds), `:762-767` (haul requires `kg <= herdManureKg`), `:873-875` (building a windrow requires the same), `:403-439` and `:471-505` (draws come from the herd pool and the facility).
- Why it matters: the pit keeps `levelKg` and the mass invariant stays satisfied (`state/manure-invariants.ts:322-342` compares the mass ledger only to the facilities), but every outlet that moves stored manure is bounded by the herd pool. After the producing herd is sold, the stored kilograms cannot be hauled, sold, composted or spread until a new herd generates at least that much pool mass; the pit can hold mass the agent cannot move.
- Exact fix: treat the facility level as the authority for stored mass (bound haul/pile by `facility.levelKg` and draw storage directly), or reconcile storage when a herd is removed (draw the removed herd's manure from storage or re-seed the pool).
- Positive regression: sell a herd whose manure is in a pit; `manage_manure action:sell` still hauls the stored kilograms and the mass ledger stays conserved.
- Negative regression: a haul larger than both the facility level and the pool still returns `INSUFFICIENT_INVENTORY` and changes nothing.

## Enhancement pass summary

Re-verified against current source; runtime not re-probed.

| ID | Severity | Disposition |
| --- | --- | --- |
| PIT-01 | Critical | Confirmed |
| PIT-02 | Medium | Confirmed |
| PIT-03 | Medium -> High | Corrected (severity aligned with CW-01; canonical CW-01) |
| PIT-04 | Medium | Confirmed |
| PIT-05 | Medium | Corrected (AU authority named wrongly; outlet gap confirmed) |
| PIT-06 | Medium | Confirmed |
| PIT-07 | Medium | Confirmed |
| PIT-08 | Low | Corrected (stale line refs; rejection code is `UNKNOWN_STRUCTURE`) |
| PIT-09 | Low | Confirmed |
| PIT-10 | Low | Confirmed |
| NEW-01 | Medium | New (herd-pool/storage desync strands stored manure) |

Final counts: 1 Critical, 1 High, 6 Medium, 3 Low - 7 confirmed, 3 corrected, 0 invalidated, 1 new.

Cross-report note: PIT-01 is the same invariant fault as `LAG-01` and `MP-01`; PIT-03/PIT-04/PIT-05 are the same shared compost path as `CW-01`/`CW-02`/`CW-03` and `LAG-03`/`LAG-04`/`LAG-05`; NEW-01 is the same shared storage path as `lagoon` NEW-01.

Fix assessment: PIT-01 is valid but incomplete - align the construction-permit quote with the persisted capacity as well (see `management-plan` NEW-01). PIT-02, PIT-04, PIT-06 (reuses the live `manureStorageSafe`), PIT-07, PIT-09 and PIT-10 (documentation-only) are valid as written. PIT-05 was improved above. PIT-08 should prefer `manage_manure action=repair` over extending the structure-only `repair_structure`.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-MMP-AU` - MMP filing records effective AU; handler RangeErrors become envelopes. Source: `tools/registry/compliance.ts; engine/manure-management.ts; engine/state/manure-invariants.ts`. Test: `tests/unit/engine/enh-mmp-capacity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
