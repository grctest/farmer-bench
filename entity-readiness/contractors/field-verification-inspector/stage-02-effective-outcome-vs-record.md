# Stage 2 — What it actually does versus what it only records

**Stage verdict: Partially functional.** `evaluateVerificationCheck` is a real computation over persisted work-order effect data, machine condition, operator skill, calibration debit and operations-log actions; its PASS/ISSUE result gates rework pay, priced downstream responses, notices, the verification record and the clean-audit credit. However two of the eight kinds (feed_audit, bin_probe) read caller-supplied measurements rather than persisted truth, and the condition/skill/calibration inputs are chosen by the caller rather than derived from the inspected work. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Single tool, handler live (source-verified). |
| Reachable | Pass | No extra prerequisite; requires machine/operator/work order (source-verified). |
| Executed | Pass | Dispatcher calls handler; result code `OK` or specific rejection (source-verified). |
| Effective | Partial | Real computation and real gates, but caller-chosen readings/resources weaken truth binding (source-verified). |
| Observable+recoverable | Partial | Result + notice disclose finding; no status tool for history/readiness (source-verified). |
| Settled+durable | Partial | Outcomes persisted and bounded; credit is NAV-only, no cash/ledger posting (source-verified; see stage 10). |
| Repeatable+economical | Partial | Second cycle works but re-posts costs across rounds (source-verified; see stage 5). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| PASS/ISSUE computed from effect data, not a stored label | source-verified | `src/farmbench/engine/verification.ts:144-180`, `445-450` | Pass |
| Effect data derived from persisted work orders when `state` supplied | source-verified | `verification.ts:109-133`, `157-163` | Pass |
| Handler passes prior order effect data explicitly | source-verified | `src/farmbench/tools/registry/scheduler.ts:633-659` (`effectData: prior.effectData` at 636) | Pass |
| Outcome drives rework pay and downstream priced effects | source-verified | `scheduler.ts:718-741`, `753-900` | Pass |
| Outcome persisted through `recordVerificationOutcome` | source-verified | `scheduler.ts:920-921`; `verification.ts:543-575` | Pass |
| Outcome gates clean-audit credit | source-verified | `verification.ts:578-624`; `src/farmbench/engine/scoring.ts:775-791` | Pass |
| feed_audit and bin_probe readings are caller-supplied | source-verified | `verification.ts:94-104`, `259-287`, `317-324`; `scheduler.ts:618-632`, `646-656` | Partial |
| Skill/condition/calibration use caller-chosen inspector resources | source-verified | `scheduler.ts:572-581`, `582-607`, `633-645` | Partial |
| ISSUE findings never cleared by rework | source-verified | `verification.ts:556-559`, `612-617` | Partial |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` as in stage 1; `checkKind` chooses one of eight switch branches in `verification.ts:180-444`. Exact readings schema keys `rationComponentsFed`, `rationComponentsExpected`, `grainMoisturePct` are generated as numeric properties (`input-schema-fallbacks.ts` JSON table + `toolArgSchema` numeric suffix rule at line 918).
- **Registration / availability predicate.** Same as stage 1 (`registry.ts:133`, `498-517`). `evaluateVerificationCheck` itself is also exported from the public engine barrel (`src/farmbench/public/engine.ts:487`, `engine-core.ts:225`) as an advisory helper; the live caller is the handler.
- **Handler.** `scheduler.ts:520-948`. It resolves `prior` (`529`), validates `checkKind` (`550-571`), binds machine/operator (`572-607`), reads readings (`618-632`), calls `evaluateVerificationCheck` (`633-659`), then applies priced effects and persists.
- **Engine mutation.** `evaluateVerificationCheck` (`verification.ts:144-450`) builds `reasons` and returns `finding` with `reworkHours = 0|1` (`445-450`). `recordVerificationOutcome` (`543-575`) appends a `VerificationRecord` and recomputes the credit. `verificationFieldsFor` (`578-619`) derives checks/issues/missingRecords/reworkHours/auditReady for downstream readers.
- **Scheduler/Night caller.** The verify work order is created already `complete` (`scheduler.ts:686-695`); the scheduler completion hook is a no-op for this effect kind (`src/farmbench/engine/crop-completion.ts:1428-1430`). No Night system reads verification state; `runTick` (`src/farmbench/engine/tick.ts:80`) simply persists the augmented state.
- **Persisted state + invariants.** `VerificationState` augmentation (`verification.ts:525-535`), outcomes capped by `MAX_VERIFICATION_OUTCOMES = 24` (`538`). Invariants cover work-order effect coupling (`invariants.ts:478-491`) and check-kind membership (`invariants-foundation.ts:803`) but not the verification seam itself (no `verification` match in any `invariants*.ts`).
- **Observation/alert.** On ISSUE, a notice is appended with `downstreamCode` and the reason list (`scheduler.ts:904-917`); the handler result returns `finding`, `reasons`, `reworkHours`, `downstreamCode`, `extraCostCents`, `spoilageDockedCents` (`922-947`). `buildObservation` (`src/farmbench/engine/observe.ts:1669`) does not project verification outcomes; only operations-log alerts reach it (`src/farmbench/engine/observe-views.ts:2132`).
- **Ledger/NAV settlement.** Priced ISSUE responses post through `postLedgerEntry` (`src/farmbench/engine/ledger.ts:132`) for feed audit (`scheduler.ts:823-839`), calibration (`874-898`) and missing records (`src/farmbench/tools/registry/scheduler-verification.ts:38-46`). The clean-audit credit is set as a state field and read into NAV (`scoring.ts:406-425`); no ledger entry is posted for it (stage 10).
- **Exact source symbols.** `verification.ts#evaluateVerificationCheck` (144), `#verificationEvidenceForState` (110), `#recordVerificationOutcome` (543), `#verificationFieldsFor` (578), `#cleanAuditCreditCents` (622); `scheduler.ts#verify_field.invoke` (520); `scheduler-verification.ts#priceMissingRecord` (22); `operations-log.ts#loggedActionsFor` (160); `crop-completion.ts` verify no-op (1428); `ledger.ts#postLedgerEntry` (132); `scoring.ts#stewardshipSignals` (775).
- **Evidence class.** All **source-verified**. No **runtime-probed** result; design intent from `lat.md/compliance-trade.md:37-41,55-59` is **committed-artifact**.

## Findings raised

- **FVI-02 (High)** — feed_audit and bin_probe compare caller-supplied readings, not persisted inventory/ration records.
- **FVI-03 (High)** — condition/skill/calibration gates use caller-chosen inspector resources.
- **FVI-04 (High)** — prior work order need not be complete.
- **FVI-08 (Medium)** — ISSUE outcomes are sticky with no rework-clear path.
- **FVI-05 (Medium)** — no agent-facing verification status surface.
