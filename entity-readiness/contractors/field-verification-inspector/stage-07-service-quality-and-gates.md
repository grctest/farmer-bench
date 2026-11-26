# Stage 7 — Service quality and gates

**Stage verdict: Partially functional.** All eight check kinds have live switch branches that compare persisted effect data against `COMBINE_BOUNDS`, `SPRAYER_BOUNDS`, planter depth/skill or an overdue calibration; the ecosystem-credit gate turns on agent-filed operations-log records and refuses evidence with no such records. The weaknesses are that `feed_audit`/`bin_probe` use caller-supplied readings rather than stored ration/inventory truth, and the condition/skill/calibration inputs are caller-chosen inspector resources. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Eight kinds admitted by handler and `VERIFY_CHECK_KINDS` (source-verified). |
| Reachable | Pass | Each branch reachable with a matching completed effect kind (source-verified). |
| Executed | Pass | Comparisons execute in `evaluateVerificationCheck` (source-verified). |
| Effective | Partial | Six kinds read persisted effect data; two read caller readings; resource gates caller-chosen (source-verified). |
| Observable+recoverable | Pass | Every reason is a stable string returned in result/notice (source-verified). |
| Settled+durable | Partial | Credit NAV-only (stage 10) (source-verified). |
| Repeatable+economical | Pass | Deterministic comparisons, no seeded noise (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| `dig_check` compares planter depth, down-force band, plate/meter crop tokens, tender, skill | source-verified | `src/farmbench/engine/verification.ts:340-384` (`COMBINE_BOUNDS` not used; planter fields) | Pass |
| `stand_count` compares depth, population target, plate/meter, tender, skill | source-verified | `verification.ts:181-219` | Pass |
| `coverage_check` compares nozzle, pressure, boom height, carrier to `SPRAYER_BOUNDS` | source-verified | `verification.ts:386-415`; `src/farmbench/engine/state/foundation-seams.ts:134-142` | Pass |
| `spray_card` same bounds plus calibration debit | source-verified | `verification.ts:221-257` | Pass |
| `loss_check` compares concave/fan/speed to `COMBINE_BOUNDS` | source-verified | `verification.ts:417-442`; `foundation-seams.ts:124-132` | Pass |
| `bin_probe` compares combine settings and moisture limit | source-verified | `verification.ts:289-329` | Partial (moisture caller-supplied) |
| `feed_audit` compares ration counts and skill | source-verified | `verification.ts:259-287` | Partial (counts caller-supplied) |
| `calibration_check` fires on overdue routine | source-verified | `verification.ts:331-338`; `src/farmbench/tools/registry/scheduler.ts:614-645` | Pass |
| `verify_ecosystem_credits` requires agent-filed operations-log evidence on the inspected field | source-verified | `src/farmbench/engine/ecosystem-markets.ts:173-200`, `210-244`, `336-388` | Pass |
| Evidence with no agent-filed record is rejected | source-verified | `ecosystem-markets.ts:349-355`, `364-370`; handler `advanced-systems.ts:1485-1521` (`REJECTED`) | Pass |
| Planter/sprayer/combine calibration debit consumed behind the matching check | source-verified | `verification.ts:41-55`, `171-174`, `496-502`; `scheduler.ts:614-645` | Pass |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` check kinds enumerated in prose (`scheduler.ts:518-519`); `verify_ecosystem_credits` evidence keys `fieldId`, `loggedActions`, `practice` (`advanced-systems.ts:1463-1497`).
- **Registration / availability predicate.** As stage 1; `verify_ecosystem_credits` phase `*` with no prerequisite (`advanced-systems.ts:1460-1462`).
- **Handler.** `scheduler.ts:633-659` calls the evaluator with effect data from the prior order; `advanced-systems.ts:1490-1498` calls `verifyEcosystemCreditsFromState` with caller-supplied evidence.
- **Engine mutation.** `verification.ts:180-444` switch branches; `ecosystem-markets.ts:336-388` returns a verified/rejected record persisted at `advanced-systems.ts:1500-1511`. Agent-filed check at `ecosystem-markets.ts:191-199` filters `filedByAgent`, matching `action` and `targetId`.
- **Scheduler/Night caller.** None for the comparisons; all synchronous in the handler. Ecosystem credits settle through a separate tool (`settle_ecosystem_credits`, `advanced-systems.ts:1526+`), not the clean-audit credit path.
- **Persisted state + invariants.** `VerificationRecord` reasons persisted (`verification.ts:514-559`); `EFFECT_VERIFY` check-kind whitelist (`invariants-foundation.ts:803`); ecosystem record bounds in `src/farmbench/engine/state/invariants-advanced-systems.ts:936-940`.
- **Observation/alert.** Reason strings in result/notice (`scheduler.ts:904-947`) and `reasons` from ecosystem verification (`advanced-systems.ts:1516-1520`).
- **Ledger/NAV settlement.** Priced ISSUE responses post costs (stage 2/10); ecosystem credits settle through `postLedgerEntry` in `settle_ecosystem_credits` (`advanced-systems.ts:1567+`), separate from the 5,000¢ clean-audit credit.
- **Exact source symbols.** `verification.ts#evaluateVerificationCheck` (144), `#evaluatePracticeEvidence` (464), `#calibrationFindingForCheck` (496); `foundation-seams.ts#COMBINE_BOUNDS` (125), `#SPRAYER_BOUNDS` (135), `#VERIFY_CHECK_KINDS` (60); `ecosystem-markets.ts#ecosystemEvidenceValid` (174), `#ecosystemFieldPracticeEligible` (211), `#verifyEcosystemCreditsFromState` (336); `scheduler.ts` evaluator call (633).
- **Evidence class.** All **source-verified**. `lat.md/compliance-trade.md:37-41,55-59` and `lat.md/precision-agronomy.md` are **committed-artifact** intent. No **runtime-probed** evidence.

## Findings raised

- **FVI-02 (High)** — feed_audit and bin_probe do not read persisted ration/grain truth.
- **FVI-03 (High)** — condition/skill/calibration gates use inspector-chosen resources.
- **FVI-04 (High)** — matching effect data can come from an incomplete order.
- **FVI-11 (Low)** — missing-record detection is not field-scoped.
