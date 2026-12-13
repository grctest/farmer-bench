# Stage 6 - Audit failure

Question: fail an audit under `--seed 1`; is the certificate revoked and the premium removed on the next sale?

## Evidence chain

- Seeded draw: `src/farmbench/engine/certifications.ts#certificationAuditFires` (`certifications.ts:569-588`) uses `uniform(seed, 'events', clock.day, rngPhaseCoordinate(yearIndex, 'night', 'certification', applicationId), 0) < audit_probability_pct/100`.
- Night audit: `auditCertificationsNight` (`certifications.ts:687-788`) runs once per application per crop year (`certificationNightAuditKey`, `:591-596`), only for active claims with incomplete records (`:711-721`). It marks `lastAuditYearIndex`/`lastAuditPassed: false` (`:730-748`), and on a firing draw calls `suspendCertification` plus `recordViolation({kind:'certification_fraud'})` (`:753-762`) and posts the fraud fine (`:605-669`, `:764-770`). It is invoked from `src/farmbench/engine/finance/lending-night.ts:137-150`.
- Sale audit: `resolveCertificationSale` (`certifications.ts:1073-1099`) runs the same draw on every sale for each active claim with incomplete records, suspends, records the violation, and forces `paidPct = 0` for that sale (`:1100`).
- Revocation: `suspendCertification` (`certifications.ts:868-891`) writes `status: 'suspended'`, `lastAuditPassed: false` and `suspendedUntilDay/YearIndex` (default 365 days). `certificationStatus` keeps the claim suspended until that date (`certifications.ts:85-93`) and `activeCertifications` excludes it (`:217-227`), so the next sale resolves premium 0.
- Paid reinstatement: `reinstate_certification` (`src/farmbench/tools/registry/compliance.ts:1036`) charges `certificationReinstatementFeeCents` and calls `reinstateCertification` (`certifications.ts:913-954`), which sets `lastAuditPassed: true` and restores the derived status.

## What works

A failed audit really revokes the premium: suspension removes the claim from the active set, the sale pays no premium, a fraud fine posts, and the claim cannot be quietly relabelled. Since a 365-day suspension runs past the season end, the loss lasts the run unless the agent pays to reinstate.

## What is broken or missing

- **The audit is not agent-controllable.** The agent cannot "fail an audit" on demand; it can only leave records incomplete and wait for the seeded draw. Under a fixed seed the outcome is deterministic but not knowable from the observation - `get_certifications` publishes `auditProbabilityPct`, not the day's draw.
- **A skipped Night draw is recorded as a failed audit.** `certifications.ts:730-748` stamps `lastAuditPassed: false` before checking `drawFires`; on a miss it returns (`:749-752`) leaving the failed stamp. `get_certifications` audit history then shows a failure that never happened.
- **`sell_spot` can roll the suspension back** (stage 5): `markets-tool-sell-spot.ts:672` restores `preAuditState` on a later refusal.
- **Reinstatement marks the audit passed without an audit.** `reinstateCertification` (`certifications.ts:946`) sets `lastAuditPassed: true` for a fee; records are still required at the next sale, so the premium remains record-gated, but the audit history is rewritten.

## Agent impact

The agent's real protection against a failed audit is keeping records complete; the real recovery is a paid reinstatement plus filing. The observation does not tell it when the draw will hit.

## Fix

- Stamp `lastAuditPassed` only when an audit actually runs; leave it unchanged (or add `lastAuditSkipped`) on a miss.
- Keep the audit state on refusal (stage 5 fix).
- On reinstatement, set a distinct `reinstatedAt` instead of `lastAuditPassed: true`, so the history stays honest.
