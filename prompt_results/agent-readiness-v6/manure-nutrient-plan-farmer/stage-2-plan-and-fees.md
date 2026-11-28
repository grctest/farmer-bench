# Stage 2 — Plan and fees

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/compliance.ts#complianceToolEntries; schema: mmp, mmp_initial, mmp_annual_update aliases present (tools/registry/compliance.ts:470-476); generic fallback reads daysLate/dailyPenaltyCents/capCents via numberArg (:537-541) | source-verified |
| Reachable | Partially functional | manure/compliance domain; M/A/E | source-verified |
| Executed | Partially functional | filingPenaltyCents generic fallback (:537); MMP-specific path uses published constants; Night caller: None (synchronous filing) | source-verified |
| Effective | Partially functional | Writes compliance.manureManagementPlan seam; filing fee quote MMP_INITIAL_FILING_FEE_CENTS=25000, annual $0.15/AU min 1500 cap 50000 (manure-management.ts:14-20) | source-verified |
| Observable and recoverable | Partially functional | Notices carry enablingTool file_report; source symbols: tools/registry/compliance.ts#complianceToolEntries | source-verified |
| Settled and durable | Partially functional | postLedgerEntry on generic fallback; MMP filing fee quoted, not posted in simulation; state/invariants: Plan seam persisted in state; feeCollection=implemented_provisional_simulation_only (:202) | source-verified |
| Repeatable and economical | Partially functional | Fee collection is explicitly simulation-only and externalSubmission=not_performed (:204); the generic fallback accepts caller-authored dailyPenaltyCents/capCents (MF-03), and synthetic-NMP reporting is a separate syntheticNThresholdEnforcement=disabled path (:213) distinct from the mandatory MMP filing. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | file_report report_type=mmp/mmp_initial/mmp_annual_update (M/A/E), record_construction_review (M/A/E), get_nmp_status (*) | source-verified |
| Exact schema (aliases / required / alternatives) | mmp, mmp_initial, mmp_annual_update aliases present (tools/registry/compliance.ts:470-476); generic fallback reads daysLate/dailyPenaltyCents/capCents via numberArg (:537-541) | source-verified |
| Registration entry (exactly one) | tools/registry/compliance.ts#complianceToolEntries | source-verified |
| Availability predicate | manure/compliance domain; M/A/E | source-verified |
| Handler | filingPenaltyCents generic fallback (:537); MMP-specific path uses published constants | source-verified |
| Engine mutation | Writes compliance.manureManagementPlan seam; filing fee quote MMP_INITIAL_FILING_FEE_CENTS=25000, annual $0.15/AU min 1500 cap 50000 (manure-management.ts:14-20) | source-verified |
| Scheduler / Night caller | None (synchronous filing) | source-verified |
| Persisted state and invariants | Plan seam persisted in state; feeCollection=implemented_provisional_simulation_only (:202) | source-verified |
| Observation / alert | Notices carry enablingTool file_report | source-verified |
| Ledger / NAV settlement | postLedgerEntry on generic fallback; MMP filing fee quoted, not posted in simulation | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Fee collection is explicitly simulation-only and externalSubmission=not_performed (:204); the generic fallback accepts caller-authored dailyPenaltyCents/capCents (MF-03), and synthetic-NMP reporting is a separate syntheticNThresholdEnforcement=disabled path (:213) distinct from the mandatory MMP filing. source-verified.

## Findings touching this stage

- **MF-01 [Medium, OPEN]** — MMP status advertises unconfigured cadence while a live Night sweep enforces it
- **MF-03 [Medium, OPEN]** — Generic filing fallback accepts caller-authored penalty rate and cap
- **MF-05 [Low, OPEN]** — MMP threshold strict-greater-than while construction review is greater-or-equal

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
