# Findings and fixes - manure lagoon (`lagoon`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 1 Critical, 0 High, 6 Medium, 3 Low (original; final counts in the Enhancement pass summary).

---

## LAG-01 - MMP filing can violate the plan invariant and fault the harness

- Severity: Critical
- Evidence: source-verified
- Symbols: `tools/registry/compliance.ts:174`,
  `engine/manure-management.ts:246-258`,
  `engine/state/manure-invariants.ts:214-215`.
- Re-verified: `tools/registry/compliance.ts:174` persists `status.animalUnitCapacity`;
  `engine/manure-management.ts:257-258` computes `mmpRequired` from `effectiveAnimalUnits`;
  `engine/state/manure-invariants.ts:214-215,225` rejects a filing with `!mmpApplicable(...)`
  (source-verified). Scope note: the initial filing fee is quoted from effective AU
  (`tools/registry/compliance.ts:131-133`; `engine/manure-management.ts:319-320`) while the Night
  review sweep reads the persisted filing capacity (`engine/compliance.ts:714-716`), so the same
  mismatch also charges a construction-permit fee without arming the review duty.
- Why it matters: a lagoon or herd combination that makes the operation
  MMP-applicable while the persisted design capacity stays <= 500 AU writes a
  filing the invariant rejects (`TypeError: manure management plan filing is
  invalid`), faulting the harness.
- Exact fix: persist `status.effectiveAnimalUnits` on the filing (or relax the
  invariant to validate the persisted effective AU), and use the same authority
  in `sweepMmpDeadlines` (`engine/compliance.ts:653-655,714-716`).
- Positive regression: effective AU > 500 with design 400; filing succeeds and
  invariants pass.
- Negative regression: a non-positive filing capacity is still rejected.

## LAG-02 - Construction-review notice points to `file_report`, which silently no-ops

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/observe-alerts.ts:3360-3361`,
  `tools/registry/compliance.ts:499-598`,
  `tools/registry/finance-filings.ts:32-76`.
- Re-verified: the notice map still points at `file_report` (`observe-alerts.ts:3360-3361`), no
  `report_type` branch handles construction review (`registry/compliance.ts:485-493,574-598`) and
  the real writer is `record_construction_review` (`finance-filings.ts:32-76`) (source-verified).
- Why it matters: for a lagoon at or above 1,000 AU the construction-review
  duty is real and carries a 25,000c penalty, but the advertised
  `file_report` has no construction-review branch and returns `OK` without
  state change, so an agent can believe it complied when it did not.
- Exact fix: map the notice to `record_construction_review`, or add a
  `construction_review` `report_type` that calls `recordConstructionReview`.
- Positive regression: after recording the review, the Night check posts no
  penalty.
- Negative regression: an unmapped notice resolves to `undefined`, not a
  silent wrong tool.

## LAG-03 (Medium -> High) - Same-day repeated compost application applies nutrients without a second cost

- Severity: High
- Evidence: source-verified
- Symbols: `engine/soil-amendments.ts:253-261`,
  `engine/manure-storage.ts:1056-1108`.
- Re-graded: the mechanism and impact are identical to `CW-01` (compost-windrow), which rates the
  same shared path High as an economically exploitable nutrient mint; Medium understated it.
  Canonical ID: CW-01.
- Why it matters: the amendment idempotency guard returns `costCents: 0` for a
  same-day repeat, but the compost path still applies the second windrow's
  nutrients and deletes it: an exploitable nutrient mint.
- Exact fix: short-circuit `applyFinishedCompost` when the amendment write was
  an idempotent no-op, returning a specific code without nutrients or windrow
  removal.
- Positive regression: windrows applied on different days each charge and each
  add nutrients.
- Negative regression: a same-day repeat changes neither nutrients nor windrow
  count and returns a non-OK code.

## LAG-04 - Compost from an unsupported feedstock species is consumed for no nutrients

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:449-453`,
  `engine/manure-storage.ts:1035-1108`.
- Why it matters: an unprofiled species (e.g. sheep) yields null nutrients, yet
  the windrow is deleted and the amendment cash is charged.
- Exact fix: return `UNSUPPORTED` before charging when
  `manureProfileIdForSpecies(windrow.feedstockSpeciesId) === null`.
- Positive regression: a supported species applies nutrients.
- Negative regression: an unsupported species keeps the windrow and posts no
  ledger entry.

## LAG-05 - Compost outlet is gated differently from `apply_manure`

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:998-1051` vs
  `tools/registry/manure.ts:324-330,552-591`.
- Correction (scope): the `apply_manure` winter authority is
  `manureManagementStatus(...).animalUnitCapacity` (design + registered storage AU), not
  `effectiveAnimalUnits` (`registry/manure.ts:324-330,460-488`); the compost path uses
  storage-only `manureStorageAnimalUnits` (`manure-storage.ts:1044`). The outlet gap is real but
  the named authority was wrong. `apply_manure` also passes `waterClass`,
  `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` into the setback check
  (`registry/manure.ts:552-569`), which the compost path does not.
- Why it matters: unknown setback distances are not penalised and the winter
  rule uses storage-only AU in the compost path, weakening the same gates that
  `apply_manure` enforces.
- Exact fix: one shared `manureApplicationGate` helper for both outlets,
  including the unknown-distance penalty and `effectiveAnimalUnits`.
- Improved fix: include the unknown-distance penalty and use
  `manureManagementStatus(...).animalUnitCapacity` (design + storage) - or one explicitly named
  winter-spread AU accessor - as the winter authority; also forward `waterClass`,
  `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` from the field. Regression
  both outlets because the helper is shared.
- Positive regression: unknown distances get the same cut in both outlets.
- Negative regression: known compliant distances get no cut in either.

## LAG-06 - `manure_storage` waste duty is never enforced or charged

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:86,100,110-122,634-659`;
  `tools/registry/operations.ts:199-204,329-336`.
- Re-verified: the Night inspection builds `missedDuties` from only `spill_cleanup` and
  `dead_stock` (`waste-system.ts:634-659`), `wasteInspectionOutcome` charges only
  `sampled ∩ missed` (`:1018-1055`), `collect_waste` is fixed to `container_return`
  (`operations.ts:199-204`) and `contain_spill` accepts only four duty names, falling back to
  `spill_cleanup` (`:329-336`) (source-verified).
- Why it matters: the duty is published and priced but never enters
  `missedDuties` and cannot be charged, so the lagoon's freeboard duty has no
  consequence.
- Exact fix: add `manure_storage` to the Night missed set when a facility is
  above freeboard (reuse `manureStorageSafe`), and let the waste tools charge it.
- Positive regression: a lagoon above 90% fill incurs the duty on inspection.
- Negative regression: a lagoon below freeboard never incurs it.

## LAG-07 - Freeboard alert branch is unreachable

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1143-1168`.
- Re-verified: the `else if (!manureStorageSafe(...))` at `:1154-1159` is reached only when
  `fill < 0.8` and `daysToFull > 7`; `manureStorageSafe` requires `capacity - level >= 0.1 *
  capacity` (`waste-system.ts:406-422`), which always holds below 80% fill (source-verified).
- Why it matters: the `else if (!manureStorageSafe(...))` branch is only reached
  when `fill < 0.8`, where the 10% freeboard check is always satisfied, so the
  advertised freeboard alert can never fire.
- Exact fix: make the freeboard alert a separate `if`, or lower its threshold
  below the near-capacity cut.
- Positive regression: a lagoon at 95% fill emits both alerts.
- Negative regression: a lagoon at 10% fill emits neither.

## LAG-08 - Facility condition decays with no repair path

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/finance/structure-wear-night.ts:12,33-52`;
  `engine/scoring-nav-helpers.ts:58-70`; `tools/registry/machinery-repair.ts:437-579`.
- Correction (stale reference): the wear constant is at `structure-wear-night.ts:12` and the
  facility wear write at `:33-52` (the file is 54 lines). `repair_structure` returns
  `UNKNOWN_STRUCTURE` for an unknown id (`machinery-repair.ts:453-455`), not `UNKNOWN_ID`.
- Why it matters: condition loses 0.5 points every 30 days and permanently
  derates NAV, but `repair_structure` only repairs `state.structures`.
- Exact fix: extend `repair_structure` or add `manage_manure action=repair` for
  manure facilities.
- Positive regression: repairing a worn lagoon restores condition and NAV.
- Negative regression: an unknown facility id returns `UNKNOWN_STRUCTURE` with no cash
  change.

## LAG-09 - MMP overdue alert clears after the penalty, while the fee is still unpaid

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1270-1283`, `engine/compliance.ts:649-713`,
  `engine/manure-storage.ts:1296-1301`.
- Why it matters: `mmpCadenceView` skips a year once `mmp_penalized:<year>` is
  recorded, hiding the still-unpaid annual update; `mmpOverduePenaltyCents` is
  an uncalled wrapper.
- Exact fix: distinguish penalized from paid and keep the alert until
  `lastAnnualFeePaidYearIndex` catches up; delete or wire the wrapper.
- Positive regression: after the penalty the alert remains with a
  penalized-but-unpaid message.
- Negative regression: after filing the annual update the alert clears.
- Re-verified: `mmpCadenceView` skips a due year when `mmp_penalized:<year>` is in
  `programsState.applications` (`manure-storage.ts:1277`), and `mmpOverduePenaltyCents`
  (`:1296-1301`) has no caller in `src/farmbench` (source-verified). Related authority note: the
  cadence view prices the fee from the latest filing capacity (`:1252-1266`) while
  `get_mmp_status` uses effective AU (`manure-management.ts:261-263`).

## LAG-10 - Prompt premise: three tables do not all load `lagoon`

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:37-66`,
  `engine/waste-system.ts:758-810`,
  `engine/manure-storage.ts:89-93,317-323`.
- Why it matters: the premise conflates the overflow-fine kind table, the
  registration cost table and unrelated profile/duty tables.
- Exact fix: correct the prompt/design text to name each table's key space and
  state that the 0.8c/kg lagoon price is a registration cost.
- Positive regression: documentation names each table accurately.
- Negative regression: link validation still resolves the cited symbols.

## New findings (enhancement pass)

## NEW-01 - Selling the last head of a herd strands its stored manure

- Severity: Medium
- Evidence: source-verified
- Symbols: `tools/livestock/registry-livestock-sales.ts:1313-1322` (a fully sold herd is dropped together with its `manureKg`), `engine/manure-storage.ts:392-400` (`herdManureKg` sums only live herds), `:762-767` (haul requires `kg <= herdManureKg`), `:873-875` (building a windrow requires the same), `:403-439` and `:471-505` (draws come from the herd pool and the facility).
- Why it matters: the storage facility keeps `levelKg` and the mass invariant stays satisfied (`state/manure-invariants.ts:322-342` compares the mass ledger only to the facilities), but every outlet that moves stored manure is bounded by the herd pool. After the producing herd is sold, the stored kilograms cannot be hauled, sold, composted or spread until a new herd generates at least that much pool mass; the facility can hold mass the agent cannot move.
- Exact fix: treat the facility level as the authority for stored mass (bound haul/pile by `facility.levelKg` and draw storage directly), or reconcile storage when a herd is removed (draw the removed herd's manure from storage or re-seed the pool).
- Positive regression: sell a herd whose manure is in a lagoon; `manage_manure action:sell` still hauls the stored kilograms and the mass ledger stays conserved.
- Negative regression: a haul larger than both the facility level and the pool still returns `INSUFFICIENT_INVENTORY` and changes nothing.

## Enhancement pass summary

Re-verified against current source; runtime not re-probed.

| ID | Severity | Disposition |
| --- | --- | --- |
| LAG-01 | Critical | Confirmed |
| LAG-02 | Medium | Confirmed |
| LAG-03 | Medium -> High | Corrected (severity aligned with CW-01; canonical CW-01) |
| LAG-04 | Medium | Confirmed |
| LAG-05 | Medium | Corrected (AU authority named wrongly; outlet gap confirmed) |
| LAG-06 | Medium | Confirmed |
| LAG-07 | Medium | Confirmed |
| LAG-08 | Low | Corrected (stale line refs; rejection code is `UNKNOWN_STRUCTURE`) |
| LAG-09 | Low | Confirmed |
| LAG-10 | Low | Confirmed |
| NEW-01 | Medium | New (herd-pool/storage desync strands stored manure) |

Final counts: 1 Critical, 1 High, 6 Medium, 3 Low - 7 confirmed, 3 corrected, 0 invalidated, 1 new.

Cross-report note: LAG-01 is the same invariant fault as `PIT-01` and `MP-01`; LAG-03/LAG-04/LAG-05 are the same shared compost path as `CW-01`/`CW-02`/`CW-03` and `PIT-03`/`PIT-04`/`PIT-05`; NEW-01 is the same shared storage path as `pit` NEW-01.

Fix assessment: LAG-01 is valid but incomplete - quote, persist and sweep should read one AU accessor (see `management-plan` NEW-01). LAG-02, LAG-04, LAG-06 (reuses the live `manureStorageSafe`), LAG-07, LAG-09 and LAG-10 (documentation-only) are valid as written. LAG-05 was improved above. LAG-08 should prefer `manage_manure action=repair` over extending the structure-only `repair_structure`.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-MMP-AU` - MMP filing records effective AU; handler RangeErrors become envelopes. Source: `tools/registry/compliance.ts; engine/manure-management.ts; engine/state/manure-invariants.ts`. Test: `tests/unit/engine/enh-mmp-capacity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
