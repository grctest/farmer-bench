# Neighbour-standing complaint farmer — agent readiness v6 (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** co-op delivery bypasses shared safety gate (NSC-01). **Still open:** NSC-01 High. **Resolved since prior audit:** none (no prior folder); four core helpers live.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` (2026-11-28 21:23 UTC). No earlier v6 folder existed for this persona; all findings below are formed from direct current-source reads. Prior audit folders are used only as leads and are labelled **historical**. No source, test, config, catalog, `lat.md/`, prompt, or golden artifact was modified.

## Overall verdict: Partially functional

Complaint recording, standing, donation and standing-priced neighbour trade are live and durable. One **source-verified High** gap: `deliver_to_coop` calls `neighbourSaleBlock(state, lot.productId)` without the resolved lot, so the shared state-derived food-safety gate that `trade_with_neighbour` and `donate` enforce is skipped at the co-op outlet for raw grain lots.

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day margin was measured and no dispatcher probe was run.

## Persona parameters and evidence policy

- Seed: `audit-045-neighbour` (recorded parameter only; no dispatcher run executed). Ruleset: `standard`. Opening scenario: default/base opening state. Horizon: 365 days.
- Evidence classes: **source-verified** for all registry/handler/engine/Night/settlement traces; **committed-artifact** for `lat.md/`, root `README.md`, `CHANGELOG.md`; **historical** for older audits. No **runtime-probed** evidence.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Risk | Fully functional by source | [stage-1-risk.md](stage-1-risk.md) |
| 2 | Complaint | Fully functional by source | [stage-2-complaint.md](stage-2-complaint.md) |
| 3 | Sale block | Partially functional | [stage-3-sale-block.md](stage-3-sale-block.md) |
| 4 | Donation | Fully functional by source | [stage-4-donation.md](stage-4-donation.md) |
| 5 | Recovery | Fully functional by source | [stage-5-recovery.md](stage-5-recovery.md) |

## Top open issue

- **NSC-01 (High):** `deliver_to_coop` omits the `lot` argument to `neighbourSaleBlock`; for non-processed products the gate returns `null` when no lot is passed, so held/residue-failed/unsound grain can reach the co-op without the block enforced by every other outlet.

## Now-fixed / resolved items

- None. No prior finding for this persona existed in a v6 folder; no prior claim was found to be resolved by current source. `driftComplaintRisk`, `recordNeighbourComplaint`, `resolveDonationLot` and the Night complaint pass all still reproduce as live.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).