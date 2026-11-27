# Stage 6: execution

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Activation and qualification | activate_work_order | registry-work-order-activation.ts:129 | Re-derives capacity; checks machine capability and operator | `runScheduler` | order status/assigned hand | activation hints | fuel/wear posted once | activateOperationWorkOrder, operatorQualifiedForOperation | source-verified |
| Spray settlement | spray_field completion | `applySprayWorkOrder` (crop-operations.ts:965) | Caller in crop-completion.ts | scheduler completion gate | field chemical state | n/a | costs + efficacy | crop-operations.ts, crop-completion.ts | source-verified |
| Coverage check and spray card | verify_field checkKind=coverage_check\|spray_card | schedulerToolEntries | `evaluateVerificationCheck` (verification.ts:251) | scheduler.ts caller | verification outcomes | findings/rework | `priceMissingRecord` | verification.ts:33, scheduler-verification.ts:23 | source-verified |
| Applicator skill | n/a | `workerSkillFactor` (workforce.ts:1114) has 3 callers incl. crop-completion | Harvest/field paths, not spray-specific | n/a | worker record | n/a | quality/price effect | workforce.ts, crop-completion.ts | source-verified |
| Sprayer prerequisites | manage_sprayer | sprayerHygieneToolEntries | `changeoverReason` gate in createSprayWorkOrder | n/a | hygiene seam, invariant | `manage_sprayer register` hint | n/a | sprayer-hygiene.ts, invariants-extra.ts:1485 | source-verified |

## Complete source trace

Activation is a real capacity/qualification gate (`activateOperationWorkOrder` at registry-work-order-activation.ts:129), and the scheduler owns progress, fuel and wear. `verify_field` admits all eight checkKind values; `VERIFY_CHECK_OPERATIONS` maps six of them to field operations while `feed_audit` and `calibration_check` are standalone audits evaluated in `verification.ts` (source comment at :30-31). `workerSkillFactor` is live in harvest/field paths but is not a spray-specific caller, so the prompt's caution is correct: do not attribute spray efficacy to a harvest skill factor. Sprayer hygiene blockers are enforced at creation via `changeoverReason`.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
