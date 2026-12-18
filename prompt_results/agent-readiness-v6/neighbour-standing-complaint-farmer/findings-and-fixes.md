# Findings and fixes — neighbour-standing complaint farmer

Scope: current `src/farmbench`, source-verified. No tests, no dispatcher probe, no live provider. Finding IDs in this report (`NSC-11`…) are local to this re-audit; the prompt's **prior** `NSC-01` (already resolved) is referred to explicitly as "prior NSC-01" and is **not** counted as open here.

## Severity ranking

| ID | Severity | One-line finding | Stage |
|---|---|---|---|
| NSC-11 | **High** | `respond_to_complaint` restores standing from a notice that never docked standing (investigated-alarm RESOLVED notices), minting NAV for cash | 5 Recovery |
| NSC-12 | **High** | Donation and neighbour-sale consumption gates omit the treatment-withdrawal probe, so withdrawal-active animal lots pass | 3 Sale block / 4 Donation |
| NSC-13 | **Medium** | NAV donation neutralizer disagrees with `get_community` and can turn a gift into a NAV write-down | 4 Donation |
| NSC-14 | **Medium** | `get_drift_risk` provider schema omits `bufferM`, so the buffer-aware advisory risk is not expressible by a provider | 1 Risk |
| NSC-16 | **Low** | `resolveDonationLot` explicit-id path does not check the named product, so receipts can mislabel the donated lot | 4 Donation |

Totals: **Critical 0, High 2, Medium 2, Low 1**.

Stage 2 (Complaint) is **fully functional**: a source check of `registry.ts#withRequiredArgs` (738-786) shows that `file_complaint` re-adds the full `fallbackArgKeysFor` set because it has `REQUIRED_TOOL_ARGS`, so `kind` and `magnitude` are present in the provider schema. An earlier draft of this audit tentatively flagged this as a gap; that claim was withdrawn after tracing the second schema stage. It is recorded here only to make the correction auditable.

---

## NSC-11 [High] — Notice-only complaint response mints standing

- **Location:** `src/farmbench/tools/registry/community.ts#respond_to_complaint` lines 1783-1791 (accepts a notice with no persisted record), 1836-1856 (`magnitude = record?.magnitude ?? 1`, debit, cost, `standingRestored`); `src/farmbench/engine/community.ts#applySecurityAlarmInvestigationEffect` 1411-1422 (raises standing +2, writes no `ComplaintRecord`), `#applySecurityNightComplaints` 1593/1621 (emits `SECURITY_ALARM_COMPLAINT` notice with id `NOTICE-SECURITY-ALARM-RESOLVED-…`), `#complaintKindForNoticeCode` 701-711, `#isComplaintNoticeCode` 718-722.
- **Why:** an investigated alarm *raises* neighbour standing and produces a notice coded `SECURITY_ALARM_COMPLAINT`. That code is accepted by `isComplaintNoticeCode` as a complaint. `respond_to_complaint` finds no `ComplaintRecord`, derives `kind='trespass'`, `magnitude=1`, `debit≈12`, charges `debit×100 ≈ 1,200c`, and restores `min(12,debit)=+12` standing. At `STANDING_CENTS_PER_POINT = 400` (`scoring.ts:414`) that is `+4,800c` NAV for `1,200c` cash, repeatable whenever a new alarm is raised and investigated. Prior v2 finding **NF-2** is a historical lead; this is re-derived from current source.
- **Exact fix:** in `registry/community.ts#respond_to_complaint`, gate restoration on a persisted record: compute `const standingRestored = record === undefined ? 0 : Math.min(12, debit);` and when it is `0` consume/remove the notice but skip `mirrorNeighbourStanding` and the `repairs` debit (return `OK` with `standingRestored: 0, cashUnchanged: true`). Additionally change the investigated-alarm notice code from `SECURITY_ALARM_COMPLAINT` to a non-complaint code (for example `SECURITY_ALARM_INVESTIGATED`) in `community.ts#applySecurityNightComplaints` (line 1621) so it is never offered by `communityAlerts` or `complaintChain`. Keep the genuine spray/causal/event/wildlife paths (all of which persist a `ComplaintRecord`) unchanged.
- **Positive regression:** at Night, investigate an open alarm; `get_community` shows no new `complaintRecords` entry and no `respond_to_complaint` alert for `NOTICE-SECURITY-ALARM-RESOLVED-…`; calling `respond_to_complaint` with that id returns `standingRestored: 0`, leaves cash, standing and NAV unchanged.
- **Negative regression:** a real spray-drift complaint (persisted record from `applySprayDriftComplaints`): `respond_to_complaint` consumes the record and notice, debits `debit×100` to `repairs`, restores exactly `min(12,debit)` standing once, and a second call returns `UNKNOWN_NOTICE`.

## NSC-12 [High] — Donation/neighbour-sale gate omits the withdrawal probe

- **Location:** `src/farmbench/tools/registry/community.ts:1467-1470` (`lotConsumptionBlock(lot, state.clock, { seed })` in `donate`), `src/farmbench/engine/community.ts#neighbourSaleBlock` 400-408 (`sharedOutletLotBlock(lot, state.clock, 'neighbour_sale', { seed })`), `#donationOutletDecision` 290-292; authority `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` 892-940 (line 928: `withdrawalActive: options.withdrawalActive ?? false`), `#lotWithdrawalProbe` 188-213, `residueTestOutcome` 252-275 (line 273-275: withdrawal raises residue risk from 0 to 0.65).
- **Why:** `lotConsumptionBlock` deliberately takes per-lot treatment-withdrawal truth from the caller because a lot cannot see herd treatments. All three community outlets call it without that truth, so a milk/egg/meat lot from a herd under active antibiotic withdrawal is treated as withdrawal-free: the residue draw uses risk 0, the lot passes, and a gift earns standing. `lat.md/compliance-trade.md` and `lat.md/community-welfare.md` both state the shared gate is reused so "a held or unsound lot cannot be laundered through a gift". Prior testing-readiness finding **F-26-01** is a historical lead; this is re-derived from current source.
- **Exact fix:** import `lotWithdrawalProbe` into `community.ts` and `registry/community.ts`. At each call site compute `const probe = lotWithdrawalProbe(state.livestock, lot, state.clock.ticks, state.inventory)` and pass `...(probe.lineageComplete ? { withdrawalActive: probe.withdrawalActive } : {})` into `lotConsumptionBlock` / `sharedOutletLotBlock`. When `probe.withdrawalActive` is true, return a block with code `WITHDRAWAL_ACTIVE` and `enablingTool: 'wait for source herd withdrawal to end'` before any cap consumption, inventory decrement or standing write. Thread an optional `withdrawalActive` parameter through `donationOutletDecision` so its caller can supply the probe as well.
- **Positive regression:** dairy herd with an active treatment withdrawal and a fresh milk lot: `donate(product:'milk', lotId:…)` and `trade_with_neighbour(action:'sell', product:'milk')` both refuse `WITHDRAWAL_ACTIVE`; inventory, receipt, standing and cash unchanged.
- **Negative regression:** the same lot after withdrawal lapses (or from an untreated herd): `donate` settles `OK` within the intake cap with a replay keyed receipt and the documented standing gain; neighbour sale settles at the standing-adjusted price.

## NSC-13 [Medium] — NAV neutralizer disagrees with `get_community` and can write down a gift

- **Location:** `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` lines 640-649 (`pricedStanding = Math.max(0, standing - Math.min(donatedPoints, standing))`); `src/farmbench/engine/community.ts#pricedStandingPoints` 442-451 (`clamped - Math.min(donated, Math.max(0, clamped - 50))`), used by `communityReport` at line 536.
- **Why:** scoring subtracts *all* donated points from the whole standing, while the agent-facing report subtracts only the donated points above the neutral 50. With standing 20 and 40 donated points, scoring prices `0` → `−20,000c`, but `get_community` reports `pricedStanding: 20` → `−12,000c`. With standing 100 and 60 donated points, scoring prices `40` → `−4,000c` while the report says `50` (neutral). A no-cash gift can therefore create an undisclosed NAV write-down, and observation cannot reconcile to the score. `lat.md/scoring.md#NAV and counterfactual evidence` promises the bucket is neutralized so a gift books no NAV credit. Prior v2 finding **NF-4** is a historical lead; this is re-derived from current source.
- **Exact fix:** make one authority: export `pricedStandingPoints` from `community.ts` (or move it to a dependency-free helper such as `state/community-state.ts` and re-export from both) and replace the inline expression in `scoring.ts#environmentalQualityBreakdown` line 646-649 with `pricedStandingPoints(standing, donatedPoints)`. Add a reconciliation assertion that the report's `pricedStanding` equals the scoring input for every neighbour.
- **Positive regression:** standing 60 with 20 donated points → both `get_community.pricedStanding` and the scoring input are 50; donation adds no NAV credit and no write-down.
- **Negative regression:** standing 20 from genuine complaints with 0 donated points → NAV write-down stays `−12,000c`; complaint debits still price at 400c/point.

## NSC-14 [Medium] — `get_drift_risk` provider schema drops `bufferM`

- **Location:** `src/farmbench/tools/registry/community.ts#get_drift_risk` 1904-1971 (reads `bufferM` at 1922-1925 and passes it to `driftComplaintRisk` at 1935-1940; description advertises it); `src/farmbench/tools/registry.ts#readToolArgKeys` 346-389 and `#READ_ARG_ALLOWLIST` 304-328; `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` includes `bufferM` at line 1062 but read narrowing removes it. Committed artifact `docs/reference/tools/community-9.json` lists only `complaint_id, crop_id, field_id, fromDay, limit, toDay, yearIndex, zone_id`.
- **Why:** `get_drift_risk` is a read tool (`/^get_/`), so generated provider keys are limited to the read allow-list, ENV-readiness keys actually recorded, and id-suffixed keys. `bufferM` is none of these, so the planned setback — the input specifically added by the F112-03 buffer-aware remediation — cannot be expressed by a provider. The handler honours it, but the dispatcher's read validation uses the same narrowed key set, so an agent-supplied `bufferM` would be rejected before reaching the handler. This is a provider-exposure failure, not an engine failure.
- **Exact fix:** add `'bufferM'` and `'buffer_m'` to `READ_ARG_ALLOWLIST` in `src/farmbench/tools/registry.ts` (the direct allow-list branch of `readToolArgKeys`, which does not depend on the handler-surface table), or declare an explicit `inputSchema` on the `get_drift_risk` entry with `cropId`, `fieldId` and `bufferM`. Regenerate `docs/reference/tools/community-9.json` and the provider tool manifest with the sanctioned script.
- **Positive regression:** `get_drift_risk(cropId:'corn', bufferM:10)` is accepted by dispatch and returns a strictly lower `driftComplaintRisk` than `bufferM:0` for the same neighbour/wind; caller `windMs` is still echoed in `ignoredArgs`.
- **Negative regression:** omitted `bufferM` produces today's risk and `bufferApplied: false`; an unrelated unknown key still returns `VALIDATION_ERROR`.

## NSC-16 [Low] — Explicit-id donation does not validate the named product

- **Location:** `src/farmbench/engine/community.ts#resolveDonationLot` 303-318 (explicit id returned verbatim); `src/farmbench/tools/registry/community.ts:1404-1405` (caller `productId`), `:1419` (resolve), `:1505` (receipt detail uses caller `productId`).
- **Why:** when `lotId` is supplied, the lot is resolved by id without checking `lot.productId === productId`. The receipt `DonationRecord.productId` is then written from the caller label, so `get_community` and downstream read paths can report a donated product that is not the lot actually retired. Safety is not bypassed (`neighbourSaleBlock` uses `lot.productId`), so impact is limited to history/observation integrity.
- **Exact fix:** in `donate.invoke` immediately after `resolveDonationLot`, add `if (lot !== undefined && lot.productId !== productId) return { state, code: 'PRODUCT_MISMATCH', data: { productId, lotId: lot.id, actualProductId: lot.productId } };` (register `PRODUCT_MISMATCH` in `tools/tool-codes.ts` if a dedicated code is preferred), or pass `lot.productId` into the `commitDonation` detail instead of the caller label. Apply the same check in `trade_with_neighbour.invoke` for symmetry.
- **Positive regression:** `donate(product:'corn', lotId:'<milk-lot-id>')` refuses with `PRODUCT_MISMATCH`; inventory, receipt, standing and cash unchanged.
- **Negative regression:** matching product and lot settle `OK` and the persisted receipt `productId` equals the resolved lot's `productId`.

---

## Resolved since prior audit

No prior `agent-readiness-v6/neighbour-standing-complaint-farmer` folder existed; **no claim was removed as resolved** in this re-run. The following items were checked against current `src/farmbench` and are considered resolved/addressed from the prompt's own notes and prior v2 leads; they are **not** re-reported as open:

- **prior NSC-01** — "deliver_to_coop passes the persisted lot to neighbourSaleBlock": confirmed at `src/farmbench/tools/registry/community.ts:589-594` (`neighbourSaleBlock(state, lot.productId, lot, context?.seed)`).
- **F112-01 (notice-derived complaint kind)** — addressed: `community.ts#complaintKindForNotice` 728-740 / `#complaintKindForNoticeCode` 701-711, consumed by `registry/community.ts#respond_to_complaint` 1793-1799 and `community.ts#complaintChain` 1424-1498.
- **F112-02 (persisted `ComplaintRecord`s)** — addressed: `community.ts#ComplaintRecord` 592-600, `#complaintRecordId` 621-634, `#recordNeighbourComplaint` 788-852, `#findComplaintRecord` 658-664, `#consumeComplaintRecord` 671-695, bounded by `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64` (603).
- **F112-03 (buffer-aware `driftComplaintRisk`)** — addressed in the engine: `community.ts#driftBufferMitigationFactor` 966-973 and the `bufferM` parameter of `#driftComplaintRisk` 981-1029 (used at 1016-1019). Its **provider-schema reachability** is a distinct new defect, reported as NSC-14 rather than as a re-opening of F112-03.
- **Prior High finding status:** the matching v6 audit reproduced no open High. This re-audit did not assume that result: NSC-11 and NSC-12 were re-derived independently from current source (`respond_to_complaint` notice-only branch; missing withdrawal probe), with the prior v2 NF-2 and F-26-01 used only as historical leads for probe targets.

## Cross-cutting note (not a finding)

`neighbourSaleBlock` is a food-safety gate; neighbour standing does not hard-block a neighbour sale — it prices it (`communityStandingMultiplier`, 0.95–1.05) and moves the NAV standing bucket at 400c/point. The only structural sale block is the buyer blacklist (`buyerStandingBlock`), a separate reputation authority. This matches `lat.md/community-welfare.md#Community standing` and `lat.md/marketing-channels.md#Direct channels`, so it is documented as intended behaviour rather than reported as a defect.
