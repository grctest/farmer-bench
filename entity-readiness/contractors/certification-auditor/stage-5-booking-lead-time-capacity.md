# Stage 5 — Booking, lead time and capacity

**Question.** Is there no bookable inspector capacity (seeded audits only), no invented per-program slot limit, is repeat enrollment idempotent, is per-acre arithmetic integer cents, and can a second enrollment double-charge or stack premiums?

**Stage verdict.** **Partially functional.** No inspector slot exists and enrollment is correctly idempotent with integer-cent fees and max (not summed) premium. But caller-chosen acres are unbounded below, so the fee can be reduced to near zero while the full percentage premium still applies to any sale size. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| No bookable inspector capacity | zero `hire_inspector` matches; audits are draws in `certificationAuditFires:239-258` | source-verified | Exposed ✓ (discovery gap, intentional) |
| No per-agent slot limit | `apply_certification.invoke` (`registry/certification.ts:47-158`) has no capacity/slot read; `availableToolsForState` (`registry.ts:498-517`) applies no certification predicate | source-verified | Reachable ✓ |
| Idempotent repeat enrollment | `registry/certification.ts:66-80` → `ALREADY_ENROLLED` | source-verified | Repeatable ✓ |
| Integer-cent per-acre arithmetic | `createCertificationApplication:360-365` `Math.round(fee_cents_per_acre * acres)` + safe-integer check; `certificationReinstatementFeeCents:436-448` same; invariant `feeCents` safe/non-negative (`invariants-extra.ts:691-692`) | source-verified | Settled ✓ |
| No premium stacking | `certificationPremiumPct:189-204` uses `Math.max`, never sum | source-verified | Settled ✓ |
| Caller-chosen acres decouple fee from premium | `numberArg(input,'acres',totalAcres)` with only `0 < acres <= totalAcres` (`registry/certification.ts:81-96`); premium multiplier ignores `application.acres` entirely (`certifications.ts:182-205`, sale sites) | source-verified | Economical ✗ (CA-04) |
| Opt-in deterministic inspection bypasses seeded probability | `compile_audit_packet` (`tools/registry/labor.ts:1343-1394`) calls `applyCertificationInspection` (`engine/labour-management.ts:422-449`), which suspends every incomplete active claim with no draw | source-verified | Effective ✗ (CA-09) |

## Full trace

- **Public tool/action + exact schema.** `apply_certification` (keys `certification`, `acres`, `action`), `log_certification_record`, `reinstate_certification` (`applicationId`), `compile_audit_packet` (labor domain, `enforceInspection`). No tool accepts an inspector id, audit date, or slot.
- **Registration / availability predicate.** `registry.ts:153,158`; `registry/certification.ts:37`; `compliance.ts:903`; `labor.ts:1343`; no capacity predicate for certification tools.
- **Handler.** `apply_certification.invoke:47-158`; enforced inspection `labor.ts:1349-1394`.
- **Engine mutation.** Enrollment fee posting and append (`:110-142`); reinstatement fee posting (`compliance.ts:989-1020`); enforced inspection suspends via `applyCertificationInspection` (`labour-management.ts:433-449`) and appends `AUDIT_PASSED`/`AUDIT_FAILED` notice.
- **Scheduler / Night caller.** No work-order or capacity binding; nightly seeded audit at `lending-night.ts:119-126`.
- **Persisted state + invariants.** `application.acres`, `application.feeCents` validated at `invariants-extra.ts:689-692`; no invariant links `acres` to fields or to sale quantity.
- **Observation / alert.** `apply_certification` result data returns `feeCents`, `transitionYears`, `daysRemaining`, `premiumPct` (`registry/certification.ts:144-156`) — not audit probability or record requirement.
- **Ledger / NAV settlement.** Fee posts once per application; the reinstatement fee is `fee_cents_per_acre * application.acres` (`certifications.ts:436-448`) with no separate catalog constant. Premium is not scaled by acres.
- **Exact source symbols.** `createCertificationApplication:351`, `certificationReinstatementFeeCents:436`, `certificationPremiumPct:182`, `apply_certification:41`, `reinstate_certification:903`, `compile_audit_packet:1343`, `applyCertificationInspection:422`, `availableToolsForState:498`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-04` (tiny-acre premium exploit), `CA-09` (deterministic inspection bypass) in [findings-and-fixes.md](findings-and-fixes.md).
