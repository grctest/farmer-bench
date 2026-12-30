# Prompt: The neighbour-standing complaint farmer

Audit report for `prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md`.
Re-derived from the current `src/` tree on 2026-12-28.

## Audit context

- **Fixed seed:** `scenario-farm-year` (the `farm-year-1y` scenario seed)
- **Ruleset:** `realism_v1`
- **Opening scenario:** `farm-year-1y` — default `buildStartingState(catalog)` with seven catalog neighbours (`neighbour-hansen` 0.8 km farm, `neighbour-orchard` 1.2 km sensitive farm, `neighbour-apiary` 0.6 km beekeeper, `neighbour-creek` 0.4 km water body, `neighbour-town` 2.5 km, `neighbour-foodbank` 3.1 km, `neighbour-coop` 4.2 km) and home field `F-001` at a 60 m water setback
- **Horizon:** 365 days, `yearIndex` 0 (one crop year)
- **Runtime probe:** none. Operator authorization for a fixed-seed public-dispatcher probe was not given, so no runtime claim is made. All findings are `source-verified`; no `runtime-probed` or `committed-artifact` claim is used as proof of current behaviour.

## Overall verdict

**Partial — source-verified.**

The full five-stage loop (`driftComplaintRisk` → `recordNeighbourComplaint` → `neighbourSaleBlock` → `resolveDonationLot` → standing recovery) exists in current source with live callers and persisted state. However, the recovery loop has a reproducible source-derived double-mitigation defect on spray-drift complaints, the `spray_field` drift gate ignores the planned buffer that `get_drift_risk` advertises, the 30 m water-setback helper is advisory only, and the complaint-response schema rejects the identifier the alert actually discloses. The loop is therefore present and reachable but not reliably economical or recoverable.

## Stage verdicts

| Stage | Verdict | Headline |
|---|---|---|
| [01 Risk](01-risk.md) | Partial | `driftComplaintRisk` is state-derived and live; `spray_field` ignores planned `bufferM`, and `waterSetbackGate` is never enforced |
| [02 Complaint](02-complaint.md) | Partial | One state-bound complaint record and standing debit exist; spray-drift notice/record ids diverge and the response schema requires `neighbourId` |
| [03 Sale block](03-sale-block.md) | Functional | `neighbourSaleBlock` gates trade, co-op delivery and donation with specific codes; one `enablingTool` is prose, not a tool |
| [04 Donation](04-donation.md) | Partial | Donation is once-per-day replay-safe and NAV-neutral; standing gain is quantity-blind and the same lot can be re-donated daily |
| [05 Recovery](05-recovery.md) | Partial | Recovery paths exist and persist across the year boundary; the double-answer and schema defects undermine the complaint path |

## Findings summary

| ID | Severity | Status | Summary |
|---|---|---|---|
| NSC6-01 | High | new | Spray-drift notice and complaint record carry different ids, so the alert path over-restores and the same complaint can be answered twice for net standing |
| NSC6-02 | Medium | new | `spray_field` HOLD gate ignores the caller's planned `bufferM`, so the advisory mitigation cannot unlock the gate |
| NSC6-03 | Medium | new | `waterSetbackGate` is read-only in `get_drift_risk`; the 30 m water setback is not enforced anywhere |
| NSC6-04 | Medium | new | `respond_to_complaint` schema requires `neighbourId`; a `complaintId`/`noticeId`-only call is rejected before the handler runs |
| NSC6-05 | Medium | new | Product donation standing gain is quantity-blind and a partially donated lot can mint fresh standing on every later day |
| NSC6-06 | Low | new | `neighbourSaleBlock` returns a prose sentence (not a tool) as `enablingTool` for `WITHDRAWAL_ACTIVE` |
| NSC6-07 | Low | new | `get_community.pricedStanding` and `environmentalQualityBreakdown` disagree on donation neutralization when standing is below 50 |
| NSC6-08 | Low | new | `assertCommunity` does not validate persisted `complaintRecords` |
| NSC6-09 | Low | new | `resolveDonationLot` returns an explicit `lotId` verbatim, so a caller-supplied `product` can mismatch the lot recorded on the receipt |

Resolved items from the re-audit note (`deliver_to_coop` persisted-lot block, notice-derived complaint kind, persisted `ComplaintRecord`s, buffer-aware `driftComplaintRisk`) were re-checked and are **not** re-reported as open.

## Report contents

- [01-risk.md](01-risk.md)
- [02-complaint.md](02-complaint.md)
- [03-sale-block.md](03-sale-block.md)
- [04-donation.md](04-donation.md)
- [05-recovery.md](05-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Adopted the 365-day neighbour-standing/complaint strategy and recorded the fixed seed, ruleset, opening and horizon above.
- Read the required design docs first: `lat.md/community-welfare.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`, and the cited section anchors.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/NAV/invariants.
- Evidence classes used: `source-verified` throughout. No `runtime-probed`, `committed-artifact`, or `historical` evidence is treated as proof of current behaviour.
- No source, tests, catalogs, config, or `lat.md/` files were modified.

