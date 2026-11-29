# Audit index — MMP compliance (`manure management plan`)

Overall verdict: **Partially functional**. Technical support is partial; economic viability is **not established** by a source-only audit.

Full rewrite against current source (HEAD `b170effb`; `perennial-blocks.ts`, `manure-storage.ts`, `agronomy.ts` mtimes 2026-11-28 18:46–18:52). Every claimed gap was re-derived from `src/`. Findings resolved in current source are marked **NOW FIXED** and excluded from the open count.

Persona (analytical, not runtime): fixed seed `audit-batch-044`, ruleset `standard`, standard opening (two catalog manure facility instances; `manureStorage` seam opt-in), horizon 365 days + second-year replay. Evidence: **source-verified** = direct read of current `src/`; **committed-artifact** = prior dated pack (IDs only); **runtime-probed** = none (no dispatcher probe, `bun test`, check chain or live model authorized). Source wiring never implies runtime success.

## Entity scope

`manure management plan` is priced/capacity-bounded only by `MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`; pit/lagoon/stockpile, overflow fines 12,000/18,000/8,000¢, registration cost 1.2/0.8/0.4¢ per kg). `MANURE_PROFILE_BANDS` (`manure-application.ts:37`) is a species table and `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552`) a duty table; neither keys this entity (M-06). `MMP_CALIBRATED_FRAMEWORK` disables synthetic-N threshold enforcement (`manure-management.ts:65-78`).

## Stage verdicts

| Stage | Document | Verdict | Open findings |
|---|---|---|---|
| 1 Identity and registration | `stage-01-identity-registration.md` | Partially functional | M-04, M-05, M-06 |
| 2 Daily generation and storage | `stage-02-daily-generation-storage.md` | Partially functional | M-05 |
| 3 Hauling, composting, land return | `stage-03-hauling-composting-land-return.md` | Partially functional | M-06 |
| 4 Compliance and deadlines | `stage-04-compliance-deadlines.md` | Partially functional | M-11 |
| 5 Application gates and setbacks | `stage-05-application-gates-setbacks.md` | Partially functional | M-06 |
| 6 Live path versus advisory | `stage-06-live-path-advisory.md` | Fully functional (source-verified) | — |
| 7 Observation and alerts | `stage-07-observation-alerts.md` | Partially functional | M-04 |
| 8 Failure modes and recovery | `stage-08-failure-modes-recovery.md` | Partially functional | M-06 |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-repeatability.md` | Partially functional | M-05 |

## Finding count

**4 open (0 Critical, 0 High, 1 Medium, 3 Low), 3 now fixed.**

Top open findings: M-04 (Medium, no field-scout read of the facility seam), M-05 (Low, hardcoded invariant caps), M-06 (Low, stale prompt identity premise).

## Now-fixed items

- **M-01 (was High)** — Construction-review notices now map to `file_report`: `observe-alerts.ts:2310-2311`, validated by `noticeEnablingTool` (`:2319-2324`).
- **M-02 (was Medium)** — Filing invariant no longer requires non-empty `facilityInstanceIds`: `manure-invariants.ts:207` checks only `Array.isArray`.
- **M-03 (was Medium)** — Facility condition now decays 0.5%/monthly in `structuresWearNight` (`finance/household-night.ts:13,42-50`) and NAV is condition-priced (`scoring-nav-helpers.ts#manureFacilityNavValueCents:58-70`).

## Supporting documents

`findings-and-fixes.md` (ranked findings, fixes, regressions), `verification.md` (evidence classes, method, non-claims).
