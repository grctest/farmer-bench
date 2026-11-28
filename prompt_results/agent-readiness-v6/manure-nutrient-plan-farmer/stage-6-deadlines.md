# Stage 6 — Deadlines

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/compliance.ts#complianceToolEntries; schema: annual update filing uses published fee constants; construction review year validated | source-verified |
| Reachable | Partially functional | compliance/manure domain; M/A/E | source-verified |
| Executed | Partially functional | sweepMmpDeadlines (engine/compliance.ts:557), recordConstructionReview (:539); Night caller: sweepMmpDeadlines called inside settlementSweepsNight (engine/finance/lending-night.ts:124) | source-verified |
| Effective | Partially functional | Posts MMP_ANNUAL_UPDATE_LATE fine + notice, adjustReputation -2, one-time penalty marker; CONSTRUCTION_REVIEW_PENALTY_CENTS=25000 once | source-verified |
| Observable and recoverable | Partially functional | Notice code MMP_ANNUAL_UPDATE_LATE with enablingTool file_report; source symbols: tools/registry/compliance.ts#complianceToolEntries | source-verified |
| Settled and durable | Partially functional | postLedgerEntry debits fines, credits cash (:602-618); state/invariants: Marker keys MMP_PENALTY_PREFIX/construction_review_checked dedupe; mmpCadenceView recomputes overduePenaltyCents (:1119) | source-verified |
| Repeatable and economical | Partially functional | MMP_LATE_PENALTY_PCT=0.1, MMP_LATE_PENALTY_CAP_CENTS=45000 (:497-500); grace 30 days (:494). Status literal unconfigured conflicts with the live sweep (MF-01); annual due date is computed by manureManagementAnnualFeeDueYears (:235) and can land inside or beyond a single horizon. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | file_report mmp_annual_update, record_construction_review (M/A/E), get_mmp_status (*) | source-verified |
| Exact schema (aliases / required / alternatives) | annual update filing uses published fee constants; construction review year validated | source-verified |
| Registration entry (exactly one) | tools/registry/compliance.ts#complianceToolEntries | source-verified |
| Availability predicate | compliance/manure domain; M/A/E | source-verified |
| Handler | sweepMmpDeadlines (engine/compliance.ts:557), recordConstructionReview (:539) | source-verified |
| Engine mutation | Posts MMP_ANNUAL_UPDATE_LATE fine + notice, adjustReputation -2, one-time penalty marker; CONSTRUCTION_REVIEW_PENALTY_CENTS=25000 once | source-verified |
| Scheduler / Night caller | sweepMmpDeadlines called inside settlementSweepsNight (engine/finance/lending-night.ts:124) | source-verified |
| Persisted state and invariants | Marker keys MMP_PENALTY_PREFIX/construction_review_checked dedupe; mmpCadenceView recomputes overduePenaltyCents (:1119) | source-verified |
| Observation / alert | Notice code MMP_ANNUAL_UPDATE_LATE with enablingTool file_report | source-verified |
| Ledger / NAV settlement | postLedgerEntry debits fines, credits cash (:602-618) | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

MMP_LATE_PENALTY_PCT=0.1, MMP_LATE_PENALTY_CAP_CENTS=45000 (:497-500); grace 30 days (:494). Status literal unconfigured conflicts with the live sweep (MF-01); annual due date is computed by manureManagementAnnualFeeDueYears (:235) and can land inside or beyond a single horizon. source-verified.

## Findings touching this stage

- **MF-01 [Medium, OPEN]** — MMP status advertises unconfigured cadence while a live Night sweep enforces it
- **MF-02 [Low, OPEN]** — Cadence helper set has no production caller
- **MF-05 [Low, OPEN]** — MMP threshold strict-greater-than while construction review is greater-or-equal

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
