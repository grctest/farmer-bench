# Stage 6: Audit failure

**Auditor question.** Fail an audit under --seed 1; is the certificate revoked and the premium removed on the next sale?

## Design claim

A failed audit must revoke the claim and remove the premium on subsequent sales.

## Source-verified evidence

`engine/certifications.ts#resolveCertificationSale:970-1000` calls `certificationAuditFires(seed, application.id, definition, clock)` (`:477`) only when `certificationRecordsComplete` (`:443`) is false; on a fired audit it calls `suspendCertification` (`:775-793`), records a violation and returns `premiumPct:0`. Night path `engine/labour-management.ts:470-485` independently suspends applications. `certificationStatusFromState` is clock-derived, so a suspension lapses after `suspendedUntilDay`. Audit probability is 35% and seeded, so a specific `--seed 1` failure is not deterministically requestable through a tool.

## Runtime / artifact evidence

Source-verified; the seed-1 scripted year contains no certification audit. Committed artifact only for the passing path.

## Verdict

**PARTIAL — revocation and premium removal are live, but there is no published deterministic seed-1 failed-audit probe and the threshold draw is not agent-observable.**

## Fix

Publish a seeded audit-failure scenario with an explicit seed whose draw fires, and expose `lastAuditPassed`/`suspendedUntil` in `get_certifications` observation.

