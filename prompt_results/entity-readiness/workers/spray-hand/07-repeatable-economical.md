# Stage 7 — Repeatable and economical

**Verdict: Not verifiable.** Seed `farmbench-audit-sprayhand-01`, `standard`, 365-day horizon. Evidence: source-verified static only; **no runtime probe**.

## Evidence matrix

| Requirement | Source symbol | Evidence |
|---|---|---|
| Second cycle / durability of credentials, skill, cooldowns, standing | `workforce.ts#attemptCertification` (persists cert/skill/attempts/cooldown), `advanceStandingDuties` (round counters), `advanceSprayStandingDuties` (roundCount), `labour-compliance.ts#advanceLabourComplianceNight` | source-verified (durable by construction); not executed |
| Guard paths fail safely | `workforce.ts` (uncertified → gate), `application-constraints.ts` (REI/wind/buffer), `labour-compliance.ts#sprayPPEStocked`, `registry-work-orders.ts#createSprayWorkOrder` (all pre-mutation returns) | source-verified |
| Idempotency replay | `dispatcher.ts#idempotencyKey`, `ledger.ts#hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`, `community.ts` complaint key `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` | source-verified |
| Fixed-seed 365-day run reaches terminal state without harness faults | dispatcher + `runTick` + scoring chain | **not re-probed** (explicitly skipped per operator constraint) |
| Technical support vs economic viability separated | — | source-only; economics not inferred |

## Complete trace / reasoning

- A second spray cycle is reachable in source: certifications and skill persist on `labour.workers`, retry cooldown on `workerSeams`, stance/residue on `extendedSystems.sprayerHygiene`, neighbour standing in `state.neighbours`, and plant-back/REI stamps on fields. `advanceSprayStandingDuties` rotates assignees by `roundCount`.
- Guard paths fail safely in source: every guard in `createSprayWorkOrder` returns before `createOperationWorkOrder`, so no chemistry is reserved and no crop quality is minted on rejection; a failed exam still commits its 6,000¢ fee and cooldown by design.
- The economy settles wages, exam fees, chemistry, over-application waste, PPE and violation fines through `postLedgerEntry` and `scoreFarmRun`. **No claim of role profitability is made**: neither the scripted reference artifact (a committed artifact, not proof of today's source) nor a single seed establishes it.
- Because no dispatcher probe or test command was run per the operator's hard constraint, this stage cannot be certified as "fully functional". A source-only audit may establish a defect or an impossibility; it cannot prove that a dispatcher path succeeds.

## Open finding

- None unique to this stage; SPRAY-01/02/07b carry into repeatability because they alter what a repeated compliant cycle actually enforces and pays.
