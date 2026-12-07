# Stage 4 — Filings

`file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations`: requirement
discovery, current-clock filing, lateness penalties, annual revisions, MMP deadline
sweeps, once-only Night charges.

## Tools / symbols

- `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`
- `src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling`
- `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (316-453),
  `#auditComplianceFilings` (482-...), `#sweepMmpDeadlines` (632-...)

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | filing + status tools registered | source-verified |
| Reachable | requirement discovery from program state | source-verified |
| Executed | sweep iterates `COMPLIANCE_FILING_REQUIREMENTS` | source-verified |
| Effective | `evaluateComplianceFiling` sets penalty by lateness/cap | source-verified |
| Observable | `COMPLIANCE_PENALTY`/`COMPLIANCE_WAIVED` notices | source-verified |
| Settled/durable | penalty posts to `fines`/`cash` with a per-year marker | source-verified |
| Repeatable | marker prevents re-posting; force-majeure waiver path | source-verified |

## Trace

- **Once-only:** for each requirement the sweep computes a `marker`
  (`complianceMissingKey`/`compliancePenalizedKey`) and skips if already in applications
  (`compliance.ts:346-349`); after posting it pushes the marker (`:449-451`). One miss →
  one regulator hit; `recordViolationReputation` is the single reputation authority
  (`:441-448`).
- **Deadline arithmetic:** `scheduledComplianceDueDay` with fallback warning
  (`:350-368`); `evaluateComplianceFiling` decides state/penalty (`:370-385`).
- **Lateness:** penalty from evaluation, capped by `requirement.penaltyCapCents`
  (`:405-448`).
- **Annual revision/audit:** `auditComplianceFilings` runs day ≥ 330 once per year using
  `compliance_audited:<year>` marker (`:468-495`).
- **MMP sweeps:** `sweepMmpDeadlines` at `:632`.
- **Property tax installments:** skipped here, handled elsewhere (`:332-338`).

## Assessment

**Functional (source).** Deadlines, penalties, caps and once-only markers are implemented;
reputation is applied once. Runtime magnitudes not re-probed.
