# ARC/PLC program (`arc_plc`) entity audit

- Prompt: `prompts/plan-prompt/program-01-fsa-arc-plc.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only audit; no dispatcher probe was authorized or run, so no claim is `runtime-probed`.
- Ruleset facts are `source-verified` against the current tree; prior audit text is `historical` and is not used for status.

## Overall verdict

**Partially functional** — the election, acreage, document-closure, Night-posting and once-only settlement loop exists and is wired, but ARC payment size is partly caller-controlled and the per-person payment limit is enforced per crop.

- Technical support: the loop is exposed (`apply_grant`, `file_acreage_report`, `close_program_documents`, `get_programs`) and settles in `postFsaArcPlc` from `settlementSweepsNight`. Two High-severity economic defects remain.
- Economic result: not established. One seed or the generic reference profitability cannot prove `arc_plc` profitability, and the ARC benchmark can be inflated by the caller.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and terms | Partial | [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) |
| 2 | Eligibility and enrolment | Pass | [stage-2-eligibility-and-enrolment.md](stage-2-eligibility-and-enrolment.md) |
| 3 | Acreage, deadlines and records | Pass | [stage-3-acreage-deadlines-and-records.md](stage-3-acreage-deadlines-and-records.md) |
| 4 | Payment computation | Partial | [stage-4-payment-computation.md](stage-4-payment-computation.md) |
| 5 | Night posting and once-only settlement | Pass | [stage-5-night-posting-and-once-only-settlement.md](stage-5-night-posting-and-once-only-settlement.md) |
| 6 | Live path versus advisory | Pass | [stage-6-live-path-versus-advisory.md](stage-6-live-path-versus-advisory.md) |
| 7 | Observation and alerts | Pass | [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) |
| 8 | Profit, invariants and repeatability | Not verifiable | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
