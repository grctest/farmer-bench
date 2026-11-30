# Stage 6 — Deadlines — manure and nutrient-plan farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Exposed | Functional | `get_mmp_status`, notices | source-verified |
| Reachable | Functional | `file_report`, `record_construction_review`, `get_mmp_status` recovery | source-verified |
| Executed | Functional | `engine/compliance.ts#sweepMmpDeadlines:557` via `engine/finance/lending-night.ts#settlementSweepsNight:124`; `MMP_LATE_PENALTY_PCT`/`MMP_LATE_PENALTY_CAP_CENTS` | source-verified |
| Effective | Partially functional | `recordConstructionReview` and `CONSTRUCTION_REVIEW_AU_THRESHOLD` live; status still says `'unconfigured'` (MF-01) | source-verified |
| Observable and recoverable | Functional | `observe.ts:2622` cadence + notices; enabling tool `file_report` | source-verified |
| Settled and durable | Functional | penalty postings balanced through ledger | source-verified |
| Repeatable and economical | Not verifiable | no fixed-seed 365-day run; annual due date horizon check not runtime-probed | not re-probed |

## Complete trace

Deadline sweeps post MMP late fines/notices through the Night settlement order, and recovery uses `get_mmp_status`/`file_report`. The open gap is MF-01: status text advertises no cadence while enforcement is live; MF-02 adds uncalled cadence helpers.

## Findings touching this stage

- **MF-01 [Medium, OPEN]** — status advertises unconfigured cadence while the sweep enforces it.
- **MF-02 [Low, OPEN]** — cadence helpers have no production caller.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Historical stage analysis above is retained; no runtime probe was run.
