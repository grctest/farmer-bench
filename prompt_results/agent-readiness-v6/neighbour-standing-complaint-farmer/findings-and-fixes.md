# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md`.
Audit context: seed `scenario-farm-year`, ruleset `realism_v1`, opening `farm-year-1y`, horizon 365 days / `yearIndex` 0. Evidence class: `source-verified`; no runtime probe.

Resolved items from the re-audit note were re-checked and are **not** re-reported as open:
`deliver_to_coop` passes the persisted lot to `neighbourSaleBlock` (see Stage 3), complaint kind is derived from the persisted record/notice (`complaintKindForNotice`), persisted `ComplaintRecord`s exist, and `driftComplaintRisk` accepts a planned `bufferM` (see Stage 1).

Ranking legend: **Critical** = core-loop blocker, state corruption, harness crash, or money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

---

## NSC6-01 — Spray-drift notice and complaint record ids diverge, enabling double answer and over-restoration

- **Severity:** High
- **Status:** new
- **Evidence class:** source-verified + source-derived arithmetic
- **Source:** `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (lines 412-426); `src/farmbench/engine/community.ts#recordDriftComplaintAtMagnitude` (lines 1107-1147); `#complaintRecordId` (624-642); `#consumeComplaintRecord` (674-702); `src/farmbench/tools/registry/community.ts#respond_to_complaint` (lines 1816-1948); `src/farmbench/engine/community.ts#complaintChain` (1428-1508)
- **Description:** A completed spray files a `Notice` with id `NOTICE-SPRAY-DRIFT-<orderId>-<neighbourId>` and a `ComplaintRecord` with id/recordKey `COMPLAINT-SPRAY-<neighbourId>-<yearIndex>-<day>-<sequence>`. `communityAlerts` advertises the notice id (prefixed `community:`), while `respond_to_complaint` resolves a supplied id first against `findComplaintRecord` and then against complaint notices. Answering the advertised notice finds no record, so it uses `record?.magnitude ?? 1` (`:1845`) instead of the recorded magnitude, restores `min(12, debit)` for that defaulted value, and removes only the notice. The `COMPLAINT-SPRAY-*` record survives and can be answered a second time, where `consumeComplaintRecord` finally removes it. For a magnitude-0.6 drift complaint (`complaintStandingDelta('drift', 0.6) = 4`), the notice path restores 6 (default magnitude 1) and the record path restores 4 more: one complaint becomes a net +6 standing gain. `complaintChain` also looks up records by `notice.id` (`:1455-1479`), so its `standingDelta` and `evidenceBand` disagree with the persisted record.
- **Exact fix:** Make the ids one authority. In `applySprayDriftComplaints`, pass the computed `noticeId` into `recordDriftComplaint`/`recordDriftComplaintAtMagnitude` as an optional `recordKey` so the persisted record id equals the notice id; or in `respond_to_complaint`, when the supplied id resolves only to a notice, find the matching open record (`neighbourId`, `kind`, `day`, `yearIndex`, `source: 'spray'`) and use its `magnitude` and `consumeComplaintRecord`. In addition, reject a response whose `record` is already absent when it is a spray notice by first consuming the matched record; never restore more than the recorded debit. Update `complaintChain` to fall back to the same neighbour/day/kind match.
- **Positive regression:** A completed spray that produces a magnitude-0.6 drift complaint yields one notice and one record with the same id; `respond_to_complaint({ complaintId: noticeId, neighbourId })` restores exactly `min(12, 4) = 4`, consumes both, and a second call returns `UNKNOWN_NOTICE` with no standing change.
- **Negative regression:** A high-magnitude drift complaint (e.g. 1.4) still debits and restores its computed amount, and an unrelated neighbour's record or an already-answered complaint is untouched. Existing event/causal complaint paths (where notice id equals record id) are byte-identical.

---

## NSC6-02 — `spray_field` HOLD gate ignores the planned `bufferM`

- **Severity:** Medium
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/tools/registry/field-work.ts#spray_field` (lines 370-393); `src/farmbench/engine/community.ts#driftComplaintRisk` (984-1034), `#driftBufferMitigationFactor` (969-982); `src/farmbench/tools/registry/community.ts#get_drift_risk` (1981-1999)
- **Description:** `get_drift_risk` accepts `bufferM`, returns `bufferApplied` and a strictly lower risk. `spray_field` calls `driftComplaintRisk(state, { weather... }, fieldCropId)` with the default `bufferM = 0`, even though the tool description advertises a ticket `bufferM` and `applySprayDriftComplaints` later honours it. A field whose raw risk is above `SPRAY_DRIFT_RISK_TOLERANCE` therefore still returns `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED` regardless of the planned buffer shown by the read tool.
- **Exact fix:** Read the caller's planned buffer in `spray_field` (`numberArg(input,'bufferM',0)`, bounded `>=0`) and pass it to `driftComplaintRisk(state, weather, cropId, plannedBufferM)` before `sprayDriftDecision`. Use the same value in the work-order's `effectData.bufferM` so the pre-book and post-spray geometry agree.
- **Positive regression:** With a neighbour at a known distance and wind such that unbuffered risk > 0.25 and buffered risk <= 0.25, `get_drift_risk({bufferM})` reports the lower risk and `spray_field({... bufferM})` books (no `DRIFT_RISK_EXCEEDED`); `applySprayDriftComplaints` uses the same buffer in its geometry.
- **Negative regression:** With `bufferM` absent or 0, the existing `DRIFT_RISK_EXCEEDED` hold is unchanged; a buffer above the label/lawful cap cannot bypass the label `bufferMet` hard gate.

---

## NSC6-03 — The 30 m water setback is advisory only

- **Severity:** Medium
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/community.ts#waterSetbackGate` (919-953), `#WATER_SETBACK_MIN_DISTANCE_M` (917); `src/farmbench/tools/registry/community.ts#get_drift_risk` (2007-2010); `src/farmbench/tools/registry/field-work.ts#spray_field` (355-410); `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` (714-785), `#bufferMet` (351-362)
- **Description:** `waterSetbackGate` computes `violation` from `field.distanceToWaterM` (or the water neighbour distance) and the published 30 m minimum, and `WATER_SETBACK_VIOLATION` is present in the game language table. But the only live caller is the read-only `get_drift_risk`; no `spray_field` or work-order label-check path calls it or fails on `violation`. The hard label buffer is `label.bufferM` (10–20 m), so a field 20–30 m from water can pass every label gate and be sprayed. The helper's own `enablingTool: 'spray_field'` is also not a remediation for a physical setback.
- **Exact fix:** Add the water-setback check to the spray gate (in `spray_field` before creating the work order, and in `work-order-label-checks` so queued/zonal commits inherit it): if `waterSetbackGate(state, fieldId).violation` return a structured refusal (`code: 'WATER_SETBACK_VIOLATION'`, `enablingTool: 'set_field_setbacks'` or an advisory to choose another field), or raise the label buffer to the effective max. Change `waterSetbackGate`'s `enablingTool` off `spray_field`.
- **Positive regression:** A field with `distanceToWaterM: 25` and a product whose label buffer is 15 m returns `WATER_SETBACK_VIOLATION` from `spray_field` and creates no work order; `get_drift_risk` reports the same `waterSetback.violation`.
- **Negative regression:** The default `F-001` at 60 m and any field at >= 30 m is unaffected; the existing 10–20 m label-buffer behaviour and `bufferMet` refusals still work.

---

## NSC6-04 — `respond_to_complaint` schema rejects a `complaintId`-only call

- **Severity:** Medium
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.respond_to_complaint` (lines 621-624); `src/farmbench/tools/registry/community.ts#respond_to_complaint` (1816-1840); `src/farmbench/runner/tool-validation.ts#validateToolArgs` (251-290); `src/farmbench/engine/community.ts#communityAlerts` (1831-1856)
- **Description:** The handler accepts `complaintId`/`complaint_id`/`noticeId` and resolves the neighbour from the persisted notice/record. But `REQUIRED_TOOL_ARGS` forces one of `neighbourId`, `neighbour_id`, `counterpartyId`, `counterparty_id`, and the generated schema's `allOf`/`anyOf` rejects a `complaintId`-only call with `VALIDATION_ERROR` before the handler runs. The complaint alert only exposes `id: community:<noticeId>` (a prefixed id) plus a message containing the neighbour's display name, not the raw id or `neighbourId`, so the advertised next tool cannot be called directly from the alert payload.
- **Exact fix:** Replace the required group for `respond_to_complaint` with a single alternative group that accepts either a complaint identifier or a neighbour identifier, e.g. `[['complaintId','complaint_id','noticeId','notice_id','neighbourId','neighbour_id','counterpartyId','counterparty_id']]`. In `communityAlerts`, expose the raw `complaintId`/`noticeId` and `neighbourId` fields alongside the alert id.
- **Positive regression:** `respond_to_complaint({ complaintId: 'NOTICE-SPRAY-DRIFT-...' })` (no `neighbourId`) reaches the handler and restores standing/returns the persisted kind; the same call via the alert's `neighbourId` also succeeds.
- **Negative regression:** A call with neither an identifier nor a neighbour is still rejected as `VALIDATION_ERROR`; the `NEIGHBOUR_MISMATCH` guard still refuses a caller-supplied neighbour that conflicts with the persisted record.

---

## NSC6-05 — Product donation standing is quantity-blind and a partial lot can be re-donated daily

- **Severity:** Medium
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/community.ts#deriveDonationTransferId` (267-278); `src/farmbench/tools/registry/community.ts#donate` (1440-1565), `#commitDonation` (352-413); `src/farmbench/engine/state/community-state.ts#FoodBankIntakeState` (80-99)
- **Description:** `deriveDonationTransferId` is `donation-<year>-<day>-<neighbour>-<sourceId>` and the product path grants a flat 8 standing in `commitDonation` regardless of `quantity`, lot size or value. A partial gift (`quantity < lot.quantity`) leaves the remainder in inventory, so the same lot can be donated again on the next day for another 8 points; with a large lot, seven 1-unit gifts over seven days reach the 100-point `donationStandingPoints` cap. A single whole-lot gift yields only 8. The `duplicate` guard therefore prevents same-day repeats but not cross-day standing mining, which contradicts "deals one lot once" / "duplicate donations cannot mint credit".
- **Exact fix:** Scale product standing with donated quantity/value (e.g. `min(8, 1 + floor(quantity * unitValue / threshold))`) and/or key standing eligibility on neighbour-day (`donationStandingDay[neighbourId]`) rather than the lot-day transfer id. If partial donations should remain possible, stamp the lot with the last standing-granted day; if not, require the full lot and retire it. Keep the transfer-id replay guard for same-day duplicates.
- **Positive regression:** A 1,000-unit bushel gift earns the same or more standing than a 1-unit gift; the same lot cannot add more than one standing increment per day, so the 100-point cap cannot be reached by seven 1-unit tips.
- **Negative regression:** A legitimate whole-lot donation still earns its bounded standing once, the 1,000-unit daily intake cap still holds, and donated points are still neutralized in NAV.

---

## NSC6-06 — `WITHDRAWAL_ACTIVE` `enablingTool` is prose, not a tool

- **Severity:** Low
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/community.ts#neighbourSaleBlock` (lines 419-437)
- **Description:** The graded-lot and finished-good branches return `enablingTool: 'wait for source herd withdrawal to end'` for `WITHDRAWAL_ACTIVE`. That is not a registered tool, so an agent consuming the refusal's enabling tool cannot call it. The underlying truth is inspectable via `get_food_safety_status` and the herd withdrawal state.
- **Exact fix:** Return a callable tool (`get_food_safety_status`) or add a structured non-tool `detail`/`nextAvailableDay` alongside a valid `enablingTool`. Apply the same to the `gradedBlock` branch.
- **Positive regression:** A held $processed$ lot returns a refusal with a provider-visible `enablingTool` that exists in `TOOL_BY_NAME`, plus the source herd/withdrawal detail.
- **Negative regression:** `RESIDUE_HOLD_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `UNSOUND_LOT` and `EXPIRED_PRODUCT` codes and tools are unchanged.

---

## NSC6-07 — `get_community.pricedStanding` disagrees with the NAV neutralizer

- **Severity:** Low
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/community.ts#pricedStandingPoints` (lines 445-455) vs `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (lines 656-680)
- **Description:** For standing below the neutral 50 baseline, `pricedStandingPoints` subtracts donated points only from the portion above 50 (`clamped - min(donated, max(0, clamped - 50))`), so a neighbour at 40 with 20 donated points reports `pricedStanding: 40`. The scoring path instead uses `max(0, standing - min(donated, standing))` → 20. The read model understates the complaint-driven NAV write-down once a donation has been received.
- **Exact fix:** Use one shared helper for both: compute `pricedStanding = max(0, standing - min(donated, standing))` in `communityReport` (or have scoring call `pricedStandingPoints`), and align the doc sentence in `community-welfare.md`.
- **Positive regression:** Standing 40 with 20 donated points reports `pricedStanding: 20` in `get_community`, matching the `standingCents` contribution in `environmentalQualityBreakdown`.
- **Negative regression:** Standing 50 with 0 donated remains 50; standing 80 with 15 donated reports 65 in both paths.

---

## NSC6-08 — `assertCommunity` does not validate persisted complaint records

- **Severity:** Low
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/state/invariants-community.ts#assertCommunity` (lines 17-73); `src/farmbench/engine/community.ts#MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR` (606)
- **Description:** `assertCommunity` validates `id`, standing and the `complaints` counter, but never inspects `neighbour.complaintRecords`. The 64-record cap, record id uniqueness, kind membership, finite magnitude and day bounds are enforced only by the writer, so a corrupted/reloaded state could carry an unbounded or malformed log the invariant hub accepts.
- **Exact fix:** Add a loop over `neighbourComplaintRecords(neighbour)` in `assertCommunity`: enforce `records.length <= MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR`, unique non-empty ids, `COMMUNITY_COMPLAINT_KINDS` membership, finite `magnitude` in `COMPLAINT_MAGNITUDE_MIN..MAX`, valid day/year/source and `record.neighbourId === neighbour.id`.
- **Positive regression:** A state with 65 records, a duplicate id or an unknown kind is rejected by `assertStateInvariants`; a well-formed record passes.
- **Negative regression:** States with no `complaintRecords` (legacy openings) and the existing 64-record window both pass.

---

## NSC6-09 — Explicit donation `lotId` ignores the caller's `product`; full donation leaves a zero-quantity row

- **Severity:** Low
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/community.ts#resolveDonationLot` (306-325); `src/farmbench/tools/registry/community.ts#donate` (1440-1545)
- **Description:** `resolveDonationLot` returns an explicit `lotId` without checking that the lot's `productId` matches the `product` argument. `donate` then records the caller `productId` on the `DonationRecord` while retiring the resolved lot. It does not mint cash or duplicate a quantity, but the emitted receipt can name the wrong product. In addition, a full donation sets `quantity: 0` / `valueCents: 0` rather than removing the lot, leaving a zero-quantity row in `get_inventory`.
- **Exact fix:** When `lotId` is provided and `productId` is non-empty and disagrees with `lot.productId`, return `VALIDATION_ERROR` (or record `lot.productId` on the receipt). Filter the inventory update to drop lots whose quantity reaches 0 (or document/filter zero-quantity lots in read tools).
- **Positive regression:** `donate({ neighbourId, product: 'corn', lotId: 'L-MILK' })` is refused; a legitimate donation records `productId: lot.productId`; a full-lot donation removes the lot from `state.inventory`.
- **Negative regression:** Donations by product fallback still resolve the first passing lot, the `deriveDonationTransferId` replay guard is unchanged, and zero-quantity lots cannot be re-donated (still `INSUFFICIENT_INVENTORY`).


---

## Implementation status (2026-12-31)

All nine findings are implemented and verified.

| ID | Severity | Status | Files / symbols changed | Test / evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| NSC6-01 | High | Implemented and verified | `src/farmbench/engine/community.ts` (`recordDriftComplaint`, `recordDriftComplaintAtMagnitude`, `complaintChain`); `src/farmbench/engine/crop-interventions.ts` (`applySprayDriftComplaints`); `src/farmbench/tools/registry/community.ts` (`respond_to_complaint`) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-01 (2 pass) | Spray-drift `ComplaintRecord.id` now equals the `NOTICE-SPRAY-DRIFT-*` id; legacy divergent records are matched by neighbour/kind/day/year/source and consumed on answer; `complaintChain` falls back to the same match |
| NSC6-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`spray_field` reads `bufferM`/`buffer_m` and passes `plannedBufferM` to `driftComplaintRisk`); `src/farmbench/tools/registry-work-orders.ts` keeps the same `bufferM` on `effectData` via the spray ticket | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-02; `tests/unit/engine/wind-drift-readiness.test.ts` (7 pass) | A planned buffer can now unlock the strict drift HOLD while the label buffer remains the hard gate |
| NSC6-03 | Medium | Implemented and verified | `src/farmbench/tools/work-order-label-checks.ts` (`waterSetbackSprayRefusal`); `src/farmbench/tools/registry/field-work.ts` (`spray_field`); `src/farmbench/tools/registry-work-orders.ts` (`createSprayWorkOrder`); `src/farmbench/tools/registry-work-order-activation.ts`; `src/farmbench/tools/registry/machinery/hire-contractor.ts`; `src/farmbench/engine/community.ts` (`waterSetbackGate` enabling tool) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-03 | Spray booking and activation inside the 30 m water setback now return `WATER_SETBACK_VIOLATION` (`enablingTool: set_field_setbacks`) and create no work order |
| NSC6-04 | Medium | Implemented and verified | `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS.respond_to_complaint`); `src/farmbench/engine/community.ts` (`communityAlerts`) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-04 (3 pass); `tests/unit/engine/nuisance-complaint-remediation.test.ts` (13 pass) | `respond_to_complaint` schema accepts either a complaint identifier or a neighbour identifier; alerts expose raw `complaintId`/`noticeId` and `neighbourId` alongside the prefixed alert id |
| NSC6-05 | Medium | Implemented and verified | `src/farmbench/engine/community.ts` (`productDonationStandingGain`); `src/farmbench/tools/registry/community.ts` (`commitDonation`, product `donate` gain) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-05; `tests/unit/entity-readiness/workers-food-bank.test.ts` (23 pass, expectation updated) | Product standing scales with quantity (`min(8, max(1, ceil(quantity/15)))`); at most one donation standing increment per neighbour-day |
| NSC6-06 | Low | Implemented and verified | `src/farmbench/engine/community.ts` (`neighbourSaleBlock` graded-lot and finished-good branches) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-06 | `WITHDRAWAL_ACTIVE` now returns `get_food_safety_status` (a registered tool) with lot/withdrawal detail |
| NSC6-07 | Low | Implemented and verified | `src/farmbench/engine/community.ts` (`pricedStandingPoints`) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-07 | `pricedStanding = max(0, standing - min(donated, standing))`, matching `environmentalQualityBreakdown` |
| NSC6-08 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-community.ts` (`assertCommunity`) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-08 | Persisted `complaintRecords` are now bounded (64), unique, kind/source/magnitude/day/year-valid and neighbour-bound |
| NSC6-09 | Low | Implemented and verified | `src/farmbench/tools/registry/community.ts` (`donate` inventory update) plus existing product-vs-lot validation | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` → NSC6-09; `workers-food-bank.test.ts` mismatch test (pass) | A full donation removes the zero-quantity inventory row instead of leaving a 0-quantity lot |
