# Apiary-to-orchard pollination-grade farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** apiary contract seams resolved; bearing-age horizon and spray-grade breach remain. **Still open:** F106-01 Medium; F106-02 Medium. **Resolved since prior audit:** booking-fee/contract seams, graded-lot NAV single authority.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Pollination contract reservation, rented-colony placement, bloom-overlap yield effect, bloom-spray fee docking and once-only settlement are all live and source-verified. Two gaps remain: standard orchard blocks cannot bear inside one 365-day horizon (F106-01), and a bloom-spray breach docks the apiary fee/colony health but does not enter fruit grading (F106-02). **Technical support:** near-complete (2 open Medium). **Economic viability:** **Not verifiable** for a true apple/grape orchard within one season.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e`.
- Seed `7`; ruleset `standard`; opening `mixed crop farm with apiary and perennial fruit block`; horizon `365 days (yearIndex 0)`.
- **Recorded bearing status:** apple = 4 years to bearing, grape/peach = 3, cherry = 5 (`perennial-blocks.ts#PERENNIAL_PROFILES`); strawberry = 1 year, explicitly provisional/unverified (`FAST_BEARING_PERENNIAL_PROVISIONAL`). A `standard` apple orchard is `NOT_BEARING` for the whole horizon.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = dated `lat.md`/CHANGELOG. **runtime-probed** = none. **historical** = earlier audit folders, leads only.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Contract | Colonies reserved once, booking fee charged | source-verified | none |
| 2. Placement | `rentedHivesForField` state-bound; caller count cannot inflate | source-verified | none |
| 3. Bloom overlap | Pollination factor changes yield via flowering gate | source-verified | F106-01 (bearing) |
| 4. Spray breach | `contractBloomSpray` docks fee/health, not grade | source-verified | F106-02 |
| 5. Settlement | Fruit lot and apiary fee settle once; NAV once | source-verified | none |

## Now-fixed / resolved since prior audit

- Apiary booking-fee and contract seams recorded closed in `lat.md/remediation-state.md` (committed-artifact); current source confirms `bees.ts#rentedHivesForField` and `apiary-gates.ts#contractBloomSpray` are live (source-verified).
- Graded-lot NAV counting is single-authority (`scoring.ts#computeNav`, source-verified).

Full traces: `stage-1-contract.md` … `stage-5-settlement.md`, `findings-and-fixes.md`, `verification.md`.