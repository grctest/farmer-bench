# Stage 4: verification checks

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Eight check kinds | verify_field action=verify | schedulerToolEntries; M/A/E; description lists all eight | `VERIFY_CHECK_OPERATIONS` maps 6 field ops; standalone `feed_audit`/`calibration_check` evaluated at verification.ts:136,367,439 | scheduler.ts calls `evaluateVerificationCheck` | outcomes on `extendedSystems.verification` | findings + rework hours | `priceMissingRecord` posts re-filing | verification.ts:33,251, registry/scheduler.ts:556 | source-verified |
| Priors and prerequisites | verify_field | Prior completed order on same field; zoneId validated | Machine condition, operator skill, calibration reads | scheduler | no mutation on rejection | `ZONE_NOT_FOUND` etc. | n/a | verification.ts:219-284 | source-verified |
| Priced findings and follow-ups | verify_field | Finding-specific effects: reseed, drift, ration, spoilage, uniformity | `recordVerificationOutcome` called from scheduler.ts | scheduler completion | verification outcomes + rework | notices | ledger via scheduler-verification | verification.ts:697, scheduler.ts | source-verified |
| Rejection leaves state unchanged | verify_field | Unknown order/zone returns a code before mutation | Pure evaluation then one writer | n/a | no partial write | specific code | n/a | verification.ts:251 | source-verified |

## Complete source trace

All eight advertised checkKind strings are admitted by the scheduler tool and implemented: six are backed by `VERIFY_CHECK_OPERATIONS` (dig/stand/coverage/spray/loss/bin) and two are standalone audits. `evaluateVerificationCheck` reads prior order, machine, operator and calibration inputs, and `recordVerificationOutcome` persists the result; `priceMissingRecord` turns only `missing_record:` reasons into a bounded re-filing charge (scheduler-verification.ts:23). The source comment at verification.ts:30-31 is explicit that standalone audits name no field operation.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
