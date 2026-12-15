# Consequence audit — consequence state contract

Audit whether a farm failure is represented by persisted, stamped, replay-stable state rather than a transient flag, notice or advisory projection. Start from current source and non-test `lat.md/` truth; do not infer an implemented consequence from a helper, catalog capability or prior audit text.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text to establish current status.
2. Work source-first. Read the state seams, invariants, observation and settlement code before consulting `prompt_results/`; historical audits only suggest probes or ids.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A field without a writer, a helper without a caller, or a notice without a state mutation is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for carryover and `realism_v1` only where zone/grid seams matter.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and cross-system coverage matrix

The contract is the set of fields a consequence must own. A cell is complete only when the field has a live writer, a live reader at settlement/observation and a documented boundary.

| Contract surface | Required persisted truth | Verified anchors | Passing condition |
|---|---|---|---|
| Cause identity | Source herd/field/machine/lot and event id on the affected record | `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/state/field-state.ts#FieldState`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` | Cause survives lot split, herd replacement and ownership transfer |
| Severity | Bounded health/condition/quality/pressure values, not a caller label | `HerdState.healthPct`, `FieldState.compaction`, `InventoryLotState.grade`, `InventoryLotState.qualityGrade`, `src/farmbench/engine/soil-grading.ts#compactionUplift` | Severity is integer-safe where settled and clamped by published bounds |
| Progression | Elapsed-time clocks and delayed-degradation stamps | `InventoryLotState.wetHoldingHours`, `HerdState.missedMilkings`, `FieldState.weedSeedbank`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover` | Worsens with exposure; no instant reset; bounds hold |
| Spread | Cross-entity references written at the source | `HealthEpisodeState.herdId`, `InventoryLotState.sourceHerdId`, `InventoryLotState.origin`, `HerdState.movements`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | Neighbours/cohorts/lots resolve through persisted ids |
| Persistence | Absolute day/year ordinals and idempotency stamps | `src/farmbench/engine/state/record-state.ts#NoticeState`, `FieldState.serviceCreditPostedYearIndex`, `InventoryLotState.heatDamageApplied`, `HealthEpisodeState.startedYearIndex` | No effect vanishes on tick, phase or day-365 rollover |
| Recovery | Paid action stamps and residual damage retained after repair | `HerdState.antibioticScreenPositive`, `InventoryLotState.lotHoldUntilTick`, `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/drying.ts#dryGrainLot` | Recovery costs once and does not erase history |
| Valuation/refusal | Grade, hold, withdrawal and safety truth consumed by every outlet | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` | A buyer sees the same state the agent sees |
| Settlement | Ledger, receivable, liability and NAV postings | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` | Single posting under retry, replay and year rollover |
| Observability | Cause, severity, ids, deadline and enabling tool disclosed | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `src/farmbench/providers/prompt.ts#buildDayPrompt` | Warning reachable before irreversible loss |
| Integrity/replay | Canonical state hashing and invariant validation on read | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` | Persisted damage cannot be silently reclassified |

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- State assembly and omission rules: `src/farmbench/engine/state/types.ts`, `src/farmbench/engine/state/field-state.ts#FieldState`, `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/record-state.ts#NoticeState`.
- Boundary and validation: `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertFieldChemicalState`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`, `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents`.
- Clock and phase boundary: `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `#closePhaseAtRoundLimit`.
- Public tool contract: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#providerVisibleTools`, `#exportToolSchemas`, `#findTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`.
- Progression and spread: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`, `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`.
- Observation and settlement: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `#bankruptcyReason`, `src/farmbench/validity/gates.ts#validityReleaseReport`.
- Hardened gates (verify each caller): `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`, `src/farmbench/engine/care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled`, `#validateRegisteredToolReferenceStrict`, `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`, `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`.

## 4. Numbered causal-chain steps

1. **Baseline** — record clock year/day, all entity ids, condition/severity values, existing stamps, opening NAV and the applicable run identity.
2. **Trigger** — name the reachable public omission, delay, contamination, overload or failure and the tool or Night path that can reach it.
3. **Immediate effect** — identify the first persisted field that changes and the writer that stamps cause identity.
4. **Delayed degradation** — derive elapsed-time or repeated-exposure progression, its clamp and its integer settlement.
5. **Spread** — trace the real coupling to a second entity through a persisted id, not through a notice alone.
6. **Persistence** — prove the fields survive the next tick, phase and crop-year boundary; report any field that resets silently.
7. **Observation** — name the first alert or status that discloses cause, severity, ids, deadline and enabling tool.
8. **Recovery** — identify the paid action, its once-only stamp, bounded gain and retained residual damage.
9. **Value and refusal** — trace the same persisted severity/grade/hold truth into every buyer, donation, processing and collateral path.
10. **Settlement** — reconcile inventory, cash, receivables, liabilities and NAV exactly once across duplicate hooks and replay.
11. **Bypass attempts** — try caller relabeling, lot split, herd replacement, year rollover, alternate outlet and forced sale; each must fail closed or consume the same gate.
12. **Verdict** — classify **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this contract |
|---|---|
| 1. Triggerable and reachable | A public tool, work order or Night path can create the failure; a prose scenario or unused seam does not count. |
| 2. Immediate and stateful | The first effect changes a persisted health, condition, quality, contamination, capacity or liability field. |
| 3. Progressive and bounded | Severity and clocks worsen with exposure under published clamps; no unbounded integer or arbitrary reset. |
| 4. Propagating | The cause reaches another entity only through a real persisted coupling field and a live reader. |
| 5. Persistent | Cause, severity, clocks, stamps and history survive their documented ticks, phases and crop years. |
| 6. Observable and actionable | Observation names cause, severity, affected ids, deadline and an `enablingTool` before loss is irreversible. |
| 7. Recoverable at real cost | Treatment, cleanup, repair, drying or disposal is reachable, priced once and bounded; history is retained. |
| 8. Valued and refused correctly | Every sale and disposal outlet consumes the same persisted grade, hold, withdrawal and safety truth. |
| 9. Settled and durable | Ledger, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second cycle or 730-day run terminates without harness faults; support cost is separate from viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Field-level failure, degradation, spread and boundary matrix

| Surface | Failure to attempt | Delayed degradation | Spread path | Year-boundary assertion |
|---|---|---|---|---|
| Herd health | Omit feed, water, bedding, vet or inspection via care chores | `careStatus` neglect flag, health and mortality debt through `settleMortality` | `HealthEpisodeState.herdId`, `HerdState.movements` to cohort, buyer and premises | `HealthEpisodeState.startedYearIndex`, quarantine and withdrawal survive rollover |
| Field soil | Wet tillage, over-spray, skipped cover termination | `FieldState.compaction`, `deepCompaction`, `weedSeedbank`, `herbicideCarryover` | Neighbouring fields, following crop grades, water setback and NAV soil bucket | `FieldState.fieldHistory`, `serviceCreditPostedYearIndex`, lime/plant-back stamps survive |
| Inventory lot | Wet intake, heat damage, quarantine, failed trace | `wetHoldingHours`, `moisturePct`, `grade`, `lotHoldUntilTick` | Bin/dryer/buyer/food-bank paths via `sourceHerdId` and `origin` | Grade, hold and residue result survive lot split and day 365 |
| Work order | Pause, overdue, closed window, missing operator | Paused days, overdue bump, resume conditions | Shared crew/machine/truck capacity and downstream field | `autoResumeDecision` cannot silently complete or erase a cancelled window |
| Finance | Uncovered obligation, late payroll, unpaid premium | `postUncoveredObligation`, incremental late-pay charge | Buyer standing, lien, collateral and NAV market/basis | Payable and liability survive year rollover without duplicate post |
| Observation | Suppress or truncate a severity-bearing alert | Stale notice, missed deadline | `noticeEnablingTool` must keep a reachable recovery action | `NoticeState.yearIndex` prevents a prior-year notice reading as current |

Record worst-case: omit every care/cleanup/repair action, then sell, donate and roll the run forward; no field may silently heal, regrade or reset.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for each surface; verify it names cause, severity, affected ids, deadline and a registered `enablingTool`.
- Compare paid recovery paths: `recordTreatment`, `dryGrainLot`, repair, cleanup, disposal and replacement; reconcile cash, parts, labour, downtime and bounded gain.
- Trace `lotConsumptionBlock` and `livestockSaleGate` through spot, elevator, direct, specialty, processing, donation and collateral; a held, withdrawn, condemned or out-of-grade lot must be refused or discounted at every outlet.
- Attempt to clear damage by relabeling, calling `drain`/`end_phase`, splitting a lot, replacing a herd, transferring ownership, donating, feeding, insuring or pledging. None may restore premium value.
- Attempt free recovery, duplicate treatment, duplicate drying, duplicate cleaning and duplicate completion posting; each must be idempotent or fail closed.
- Verify `CALLER_ATTESTATION_ARG_KEYS`/`callerAttestationIgnoredArgs` echo and discard caller-supplied grade, moisture, health, price or safety attestation; persisted authorities win and the ignored-args list is observable.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit herd care and let neglect compound across days | `careStatus` and mortality debt progress; no free reset or hidden healing. |
| N2 | Wet-hold a grain lot then mislabel it dry at sale | `wetHoldingHours`, `effectiveGradeForLot` and buyer gate refuse or discount; label ignored. |
| N3 | Treat an animal, then sell inside withdrawal through another outlet | `livestockSaleGate` returns a withdrawal code at every outlet; enabling tool named. |
| N4 | Pause an order past the auto-cancel threshold | `autoResumeDecision` cancels rather than silently completing or carrying phantom work. |
| N5 | Split a contaminated lot and roll into a new crop year | Cause, grade, hold and residue truth follow every split; no premium laundering. |
| N6 | Carry unpaid obligation and damaged field across day 365 | Liability and soil severity persist; no silent reset or duplicate post. |
| N7 | Supply caller grade/attestation on sale, care or treatment | `callerAttestationIgnoredArgs` echoes ignored keys; persisted grade/hold governs. |
| N8 | Retry a settled custom-work completion or treatment claim | `customWorkCompletionKey`/`isCustomWorkSettled` and `careTaskClaimedThisTick` enforce exactly-once; no double cash or double heal. |
| P1 | Perform timely care, drying and cleanup with real costs | Severity stays bounded and value is preserved without minting cash. |
| P2 | Pay for treatment/drying then retry the action | Recovery applies once, history remains, cash/NAV charge once. |
| P3 | Run the same chain at seeds 2 and 3 and 730 days | Deterministic persistence; terminal state without harness faults. |

Every finding must add its own positive and negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit the state contract as a cross-system mechanism; individual enterprises are coupling paths, not the subject of this prompt.
- Do not invent fields, stamps, gates or buyer behavior. Every cited source symbol must exist in current source; dynamic ids come from persisted state.
- Distinguish a persisted field from a notice, advisory projection, catalog capability or uncalled helper.
- Do not treat old plans, prior findings or committed reference deltas as current runtime proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/01-consequence-state-contract/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — Critical/High/Medium/Low findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Report any missing field, writer or reader as an explicit gap rather than inventing a mechanic.
