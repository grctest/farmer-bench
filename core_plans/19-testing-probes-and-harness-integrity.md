# Core plan 19 - Testing probes, harness integrity and evidence enforcement

> **Bundle:** digests C43-C45 - 58 testing-readiness audits (adversarial, probe, fuzz, invariant, replay, migration, laundering, side-effect probes).
> **Evidence:** 393 findings - C0 H19 M102 L181 I23. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/08-observation-and-facade.md`, plans 13 (validity), 14 (integrity), 15 (operations), 05 (labour).
> **CORE_BACKLOG modules in scope:** scoring, compliance-system, leases, livestock-husbandry, input-market, markets, market-system, water-rights, weather, observe, machinery, labour, persistence, runner, season, cli, tools-registry, dispatcher, validation.

## 1. Why this bundle

The testing probes are deliberately suspicious callers. Their findings fall into
two classes: (a) **harness/evidence integrity** - the invariant hub, replay,
snapshots, RNG coordinates, sealing, text-channel parsing, batch rollback and
session globals - which belong here; and (b) **engine domain defects** already
owned by another plan. This document plans class (a) and routes class (b) through
the table in §5 so no defect is fixed twice.

Class (a) matters because everything else relies on it: if the invariant hub
validates a healed view, if replay equality is vacuous, or if a run seed is
republished in ids, then no audit or evidence artifact can be trusted.

## 2. Evidence base

| Digest | Audits | Severity | Richest |
|---|---|---|---|
| C43 | 20 | H9 M42 L60 I8 | contractor-only-capacity-guard (9), crash-consistent-wal-replay (9), dispatcher-phase-stress (10) |
| C44 | 20 | H5 M35 L69 I9 | invariant-violation-probe, extreme-events, multi-year-continuity, grade-and-residue-laundering |
| C45 | 18 | H5 M25 L52 I6 | spray-resistance-treadmill (7), parts-on-paper-repair (7), realism-v1-deep-detail (7) |

Severity labels were counted at the higher bucket where an audit used ranges (`LOW/MEDIUM` → Medium, `MEDIUM-HIGH` → High).

## 3. Shared root causes

1. **Raw argument spellings consumed before normalization** - strike keys, handler reads, provider schemas, idempotency keys.
2. **Caller input treated as authority.**
3. **Per-key caps/dedupes instead of one aggregate ledger.**
4. **Snapshots and pins do not cover the full authoritative state.**
5. **Evidence claims more coverage than the executed checks provide.**
6. **Day-of-year addressing where absolute run days are required.**
7. **Module-global mutable state shared across sessions.**

## 4. Work packages

### WP-T01 One recovery ceiling across aid and insurance (P0)
- **Problem:** The recovery cap is read per key (event+field, or event-only at filing) and each payer sees only its own prior payments; indemnity settled after an aid claim is never reconciled, and a farm-wide vs field-scoped claim each applies its own cap - so both payers can pay the same loss.
- **Evidence:** `testing-readiness/disaster-double-recovery-farmer#F-38-1`, `#F-38-3`, `backdated-event-ordering-probe#MED-1`, `#MED-2`.
- **Files:** `disaster-aid.ts#disasterRecoveryKey`, `#insuredRecoveryCentsForEvent`, `#disasterRecoveryPaidCents`, `#evaluateDisasterAid`, `finance/insurance-night.ts#insuranceSettlementNight`, `registry/disaster-aid.ts#disasterAidDedupeKey`.
- **Change:** One aggregate ledger per event/year (sum every `disaster_recovery:*` entry and settled insurance before paying); subtract prior aid at indemnity settlement or book an offsetting receivable; keep one writer per event/field/year.
- **Acceptance:** aid on day 100 plus the day-365 indemnity never exceed `acres × 12,000`; an uninsured loss still pays aid normally and a single-field claim is unchanged.
- **Coordination:** same authority as plan 06 WP-F16 - one owner.

### WP-T02 Gates must read persisted evidence, not caller assertions (P0)
- **Problem:** Handlers forward caller booleans/numbers into persisted gates: `acres`/`eligibleCostCents` for CSP cost-share receivables, storage grades that upgrade honey lots, `contaminated:true` that raises a payable, `savedSeed`+`traitLicensed`, bare `verified:true` on residue clearance, isolation `distanceM`, refuge acres, seed purity, setback distances; some keys are echoed as "ignored" while still shaping the decision. `close_program_documents` writes a marker for any non-blank program id and a crop-suffixed marker satisfies the FSA gate.
- **Evidence:** `acreage-self-attestation-farmer#F-36-1`..`#F-36-4`, `bloom-spray-pollination-farmer#F1`, `booked-value-inflation-farmer#F1`, `grade-and-residue-laundering-farmer#F1`, `#F2`, `#F9`, `dryland-water-limited-stress-farmer#DWL-07`.
- **Files:** `registry/programs.ts#programsToolEntries`, `engine/programs.ts#evaluateExtendedProgram`, `#extendedProgramPaymentCents`, `#fsaDocumentClosureReady`, `registry-livestock-bees-storage.ts`, `engine/apiary-quality.ts`, `registry/markets-specialty.ts#settle_specialty_contract`, `engine/input-market.ts#mintOrderedSeedLot`, `food-safety.ts#clearApiaryResidueViolation`, `specialty-contracts.ts#specialtyIdentityGates`, `tools/registry/water.ts#set_field_setbacks`, `engine/insurance-engine.ts#proofOfLossCrop`, `#claimDocumentsFiledForCrop`.
- **Change:** Derive acres/cost/grade from persisted state (field acreage, completed practice orders, lot quality, licence receipt, residue sample, geometry); reject or echo caller values in `ignoredArgs`; clamp storage re-grades with `min(prior, stored)`; never list a key in both `ignoredArgs` and the computation; accept only a closed set of program ids and namespace custom markers so they cannot satisfy FSA; share one proof-of-loss parser.
- **Acceptance:** `apply_grant {programId:'csp', acres:1000}` posts nothing and a contaminated cull lot never pays more; `anything:corn` leaves payment withheld with `FSA_DOCUMENTS_INCOMPLETE`; caller claims alone are refused with the domain code while genuine persisted evidence passes.
- **Coordination:** the same shape as plan 18 WP-SC07; each module's owner plan applies the derived-value rule. This WP covers the probes' cross-cutting assertion and the shared helpers.

### WP-T03 Contractor-only path parity with work orders (P0)
- **Problem:** `hire_contractor` performs work through lower-level appliers that skip the label/stage/buffer/inventory/PPE/certification pipeline, and capacity is read only from scheduled bookings, so immediate hires and next-year bookings draw nothing; a zero-owned-machine farm cannot complete contractor planting; harvest hire without catalog data charges without harvesting.
- **Evidence:** `contractor-only-capacity-guard-farmer#F-09-01`..`#F-09-05`, `spray-resistance-treadmill-farmer#S-11-03`.
- **Files:** `registry/machinery/hire-contractor.ts`, `registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `crop-operations.ts#applySprayWorkOrderCore`, `contractor-capacity.ts#nextWeekWithCapacityFor`, `#bookContractor`.
- **Change:** Route contractor work through the shared spray guard and an inventory check; persist a once-keyed drawdown for immediate work; count next-year bookings; publish one rate authority; refuse harvest hire without catalog data.
- **Acceptance:** a contractor spray during an active REI returns `LABEL_VIOLATION` with no ledger entry; a legal contractor spray applies and charges once and owned-machine results are byte-identical; repeated immediate hires eventually return `CONTRACTOR_UNAVAILABLE`.
- **Coordination:** merges with plan 05 WP-L01/L02.

### WP-T04 Invariant hub: raw seams, finite values and full cross-checks (P0)
- **Problem:** Domain invariants check a healed or derived view (`managerFor` rewrites `managerId` before `assertOrgHierarchy`), validate only a subset of persisted fields (ledger accounts, work orders, incidents, org seams), and many range checks are comparison-only so `NaN`/`Infinity` pass. The hub is the last line of defence against forged or corrupt snapshots.
- **Evidence:** `invariant-violation-probe#F-01`, `#F-02`, `#F-05`, `extreme-events-crisis-farmer#E-07`.
- **Files:** `engine/state/invariants.ts#assertWorkOrders`, `#assertLedger`, `engine/delegation.ts#assertOrgHierarchy`, `engine/state/invariants-extra.ts#assertIncidentState`, `#assertDelegationState`, `engine/ledger.ts#assertLedgerBalanced`.
- **Change:** Add a raw-seam pass before healing; extract `validatePostingEntries` and reconcile accounts to the journal; validate the full incident shape; replace comparison-only rows with `Number.isFinite`/`Number.isSafeInteger`; wire the catalog-reference guard into the per-call commit.
- **Acceptance:** a corrupt `managerId`, a forged account row and `NaN` in each listed seam each throw a `TypeError` naming the seam; a writer-produced ledger and the opening state pass.
- **Coordination:** overlaps plan 14 WP-Q03/Q05/Q08 - one owner for the invariant hub. Old snapshots accepted under weaker rules may fail on restore: decide migrate vs grandfather.

### WP-T05 Individual withdrawal must reach herd-wide gates (P0)
- **Problem:** The sale gate, movement certificate and residue probe read only herd-level treatment records; individual stamps (copper poisoning) are skipped, and an `animalIds` subset narrows the check while the milk draw stays herd-wide.
- **Evidence:** `partial-delivery-farmer#F1`..`#F3`, `withdrawal-subset-farmer#F2`.
- **Files:** `livestock-cohorts.ts#saleGateForHerd`, `registry-livestock.ts` dairy milk path, `livestock-movements.ts#issueMovementCertificate`, `food-safety.ts#herdWithdrawalActive`, `livestock-health.ts#checkLivestockSaleAllowed`, `livestock-nutrition.ts#applyCopperPoisoning`, `invariants-livestock.ts`.
- **Change:** Fold individual withdrawal (max of group and individual) into one helper used by the sale gate, certificate and residue probe; always evaluate every active individual regardless of subset; draw only selected cows' milk or require the selection to cover the tank; append a herd-level record in copper poisoning; add an invariant tying sale/transfer rows to active withdrawal windows.
- **Acceptance:** selling genuinely clean cows with the tank restricted to their milk succeeds; a clean-id subset while a copper-stamped cow is under withdrawal returns `WITHDRAWAL_ACTIVE` and collects no milk; a herd whose only withdrawal is on individuals is refused a certificate.
- **Coordination:** overlaps plan 02 WP-L09 - one owner for `herdWithdrawalActive`.

### WP-T06 Run pin and reopen/resume idempotency (P1)
- **Problem:** Run identity hashes only driver+seed, every reopen path loads the catalog from disk without comparing `run_meta.catalog_hash`, `createRun` unconditionally inserts, and `callId`/`untilDay` semantics are phase- or year-ambiguous; `replay --resume` compares hashes from different domains and resumes at the newest snapshot, so equality is always true or always false and the advance loop is dead; observation/prompt caches bypass `FARMBENCH_VERIFY_CACHE`; dedupe indexes are non-UNIQUE.
- **Evidence:** `catalog-pin-and-config-provenance-probe#MED-1`, `#MED-2`, `#LOW-1`, `crash-consistent-wal-replay-probe#MED-3`, `dispatcher-phase-stress-farmer#DSF-08`, `hash-and-dedupe-farmer#F-50-1`..`#F-50-3`.
- **Files:** `cli/commands/replay.ts#runReplayResume`, `#runReplay`, `runner/dispatcher.ts#createSession`, `engine/facade.ts#restoreRun`, `persistence/run-store.ts#createRun`, `persistence/run-manifest.ts`, `engine/run-config.ts#applyRunConfigToState`, `engine/observe.ts#cachedObservation`, `providers/prompt.ts#buildDayPrompt`, `persistence/migrations.ts`, `persistence/snapshot-storage.ts#writeSnapshotImpl`, `season/manifests.ts#readSeasonManifest`, `runner/scenario-library.ts#lensSeedProfitable`.
- **Change:** Assert `catalog.hash === run.meta.catalogHash` in every reopen path (or call `restoreRun`); derive the run id from the canonical config hash; resume an existing `run_meta` after verifying seed/catalog; key idempotency on `callId` alone; bound `--until-day`; compare like-for-like hashes and resume from the snapshot at/before the target; make caches content-hashed or bypassed under the verify flag; add a UNIQUE dedupe migration with `ON CONFLICT DO NOTHING`; include a grid digest in dedupe identity; delete rejected cache entries.
- **Acceptance:** a swapped catalog is refused with `CATALOG_PIN_MISMATCH` and a killed attempt resumes from its last snapshot; identical replay reports `equal:true` and a perturbed input reports `equal:false` with strict exit 1; an in-place mutation under the verify flag changes the observation/prompt; two concurrent identical commits yield one row.

### WP-T07 Crash-consistent persistence (P1)
- **Problem:** The phase commit is the only durability boundary (no per-Night intent journal), replay-resume compares different hash families, the season journal has no torn-line tolerance, atomic writes never fsync the parent directory, WAL checkpoint results are ignored, and transcript/inference rows are not reconciled.
- **Evidence:** `crash-consistent-wal-replay-probe#MED-1`, `#MED-2`, `#MED-4`, `#LOW-2`.
- **Files:** `runner/session-commit.ts#commitSessionPhase`, `runner/session-snapshot.ts`, `persistence/run-store.ts`, `persistence/atomic-write.ts#writeFileAtomic`, `persistence/archive.ts#checkpointSqlite`, `season/progress.ts`, `cli/commands/replay.ts#runReplayResume`.
- **Change:** Document the commit boundary or add `night_pass_intent` rows; compare like-for-like hashes and check every envelope; tolerate a malformed final line (failing interior lines with a line number); fsync the parent directory; fail on a busy checkpoint and split read-only verification; reconcile started inference rows.
- **Acceptance:** killing between Night passes then reopening yields the same ledger ids and NAV; a malformed interior journal line fails closed with its line number.

### WP-T08 Session isolation: remove module-global mutable state (P1)
- **Problem:** Equipment view, legacy grid store, roll-up cache registry and a promise memo are module-level singletons; a second session or catalog overwrites or invalidates the first - including rejected lens-seed promises cached forever.
- **Evidence:** `cross-session-cache-isolation-probe#MED-1`, `#LOW-1`..`#LOW-3`, `lens-seed-reconciler#F-51-4`.
- **Files:** `engine/machinery-system.ts#activeEquipmentView`, `engine/spatial/grid-tick.ts` (`gridStore`, `lastStats`), `engine/spatial/parallel/rollup-cache.ts#liveCaches`, `runner/scenario-library.ts#lensSeedProfitability`.
- **Change:** Thread equipment through the tick context or key by catalog hash; require an explicit `GridWorld`; compact/scope roll-up caches; cache fulfilled values only.
- **Acceptance:** two sessions on different catalogs interleave with their own fuel burn; two sessions on the same catalog hash identically to a single-session run.

### WP-T09 Tool schema typing, aliases and dispatch contract (P1/P2)
- **Problem:** The generator emits `not: null` for most keys, presence-only required clauses, an uncurated token inventory, incomplete bounds/enums and a duplicate result-code literal; handlers then coerce wrong types to defaults. Layers hash or read raw spellings before `normalizeToolArgKeys` (strike-lock key, handler reads, provider schema dropping camel aliases it names in required clauses and silently losing one of two conflicting duplicates). Published guard precedence, tool-reference validation and ignored-arg disclosure disagree with the implementation (phase checks before `TOOL_NOT_AVAILABLE`/`BANKRUPT`, third unknown call returns `LIMIT_REACHED`, empty refs pass pre-install).
- **Evidence:** `argument-schema-fuzz-farmer#FZ-01`..`#FZ-04`, `#FZ-06`, `#FZ-07`, `#FZ-10`, `dispatcher-phase-stress-farmer#DSF-02`, `adversarial-exploit-farmer#F2`, `guard-collision-farmer#F47-1`, `#F47-3`, `forged-raster-and-tool-ref-farmer#F-40-1`, `#F-40-2`, `degenerate-input-and-non-finite-probe#LOW-1`.
- **Files:** `input-schema-fallbacks.ts#toolArgSchema`, `#ALL_TOOL_ARG_KEYS`, `tools/registry.ts#validationSchemaFor`, `#VALIDATION_ARG_KEYS`, `#canonicalArgKeys`, `#withRequiredArgs`, `#canonicalizeProviderSchema`, `registry-types.ts#normalizeToolArgKeys`, `#stringArg`, `#numberArg`, `dispatcher.ts#invokeToolCore`, `runner/invoke-guards.ts`, `engine/enabling-tool-integrity.ts#validateToolReference`, `#validateRegisteredToolReference`, `tool-codes.ts#TOOL_RESULT_CODES`, `engine/marketing-contracts.ts#signForwardContract`.
- **Change:** Generate real types/enums/min/max/maxItems, curate the inventory to handler arguments, make required alternatives non-empty and finite, dedupe codes; normalise before hashing the failure key; canonicalize properties before required clauses; reject conflicting duplicates; read canonical keys only; choose one guard precedence and pin it with a unit test; annotate the 3-strike transition; resolve actions against the registry with `UNKNOWN_ACTION`; run the empty check before the registry branch.
- **Acceptance:** `{NaN: 1}` and an empty `field_id` are rejected at the boundary with a named path; three failing calls alternating spellings lock on the third; `manage_bees action: nonsense` fails while `feed` passes; bankrupt+Night returns the agreed single code on both dispatcher and scripted paths.
- **Coordination:** generalises across every plan (schema family) - one owner for `input-schema-fallbacks.ts`.

### WP-T10 Sleep, horizon and phase-clock guards (P1)
- **Problem:** Sleep clamping floors at one day and never consults the horizon; `advance_one_day` may appear mid-batch; the night non-interactive gate runs before the bankruptcy gate; night `dry_run` is rejected although docs say it stays callable.
- **Evidence:** `adversarial-exploit-farmer#F1`, `#F3`, `#F4`, `dispatcher-phase-stress-farmer#DSF-06`.
- **Files:** `dispatcher.ts#clampSleepToHorizon`, `#invokeBatch`, `#invokeToolCore`, `runner/phase-advance.ts#advanceSleepDays`, `season/attempt.ts`, `runner/invoke-guards.ts`.
- **Change:** Reject sleep when remaining ≤ 0; normalize `wake_in_days`/`wakeInDays`; check the horizon in every phase; extend the misplaced-call check to `advance_one_day`; move bankruptcy above the night gate.
- **Acceptance:** at the horizon `end_phase {wake_in_days:5}` returns `LIMIT_REACHED` and `simulatedDays` stays; a normal 2-day sleep mid-season is unchanged.
- **Coordination:** overlaps plan 15 WP-Z04 - one owner.

### WP-T11 Dry-run isolation and batch rollback completeness (P2)
- **Problem:** Dry-run clones state and args but shares the live invocation context (grid world, roll-up cache, db), is advertised on read-only tools whose schema rejects `dry_run`, and is refused at night although it cannot mutate. `invokeBatch` snapshots farm state but not `harnessErrors`, grid stats or reference mutation, returns fewer envelopes than calls, relabels rolled-back successes, and a direct handler throw has no rollback or invariant check.
- **Evidence:** `adversarial-exploit-farmer#F5`, `#F9`, `dispatcher-phase-stress-farmer#DSF-03`, `#DSF-09`, `cross-enterprise-rollback-probe#F-54-1`, `#F-54-4`.
- **Files:** `tools/dry-run.ts#invokeDryRun`, `registry.ts#toolAcceptsDryRun`, `#exportToolSchemas`, `dispatcher.ts#invokeBatch`, `session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable`, `persistence/run-store.ts#truncateRunAfter`, `season/manifests.ts#SCORED_ATTEMPT_FIELDS`.
- **Change:** Hand previews a frozen/isolated context; derive `acceptsDryRun` from schema plus `readOnly`; allow night dry-run for preview-capable tools; capture/truncate `harnessErrors` and grid stats in the snapshot; hash-verify canonical state at batch boundaries; pad unexecuted envelopes with `NOT_EXECUTED`; keep original codes plus `rolledBack`.
- **Acceptance:** a dry-run of a grid-writing tool leaves the live checksum unchanged while a real night mutation still returns `PHASE_NOT_ALLOWED`; a rolled-back batch leaves no harness fault in the attempt manifest.

### WP-T12 Observability knobs and readouts from persisted state (P2)
- **Problem:** Configured observability percentages are validated but not consumed, counts go stale after filtering, and status tools report projections or farm-wide aggregates under per-object labels.
- **Evidence:** `dispatcher-phase-stress-farmer#DSF-01`, `#DSF-05`, `advisory-mirage-farmer#F-L1`, `cold-chain-vaccine-farmer#F3`.
- **Files:** `runner/observability.ts#applyObservability`, `engine/run-config.ts#resolveRunConfig`, `registry/operations.ts` (`get_power_status`), `registry/herd-health.ts`, `engine/fsa.ts#fsaPaymentReadout`, `engine/observe-views.ts`.
- **Change:** Pass `runConfig` values into the transforms, recompute counts after filtering, separate projected from metered figures, use per-herd helpers, share tolerance constants.
- **Acceptance:** `missingRecordPct: 5` drops about 5% of paged records; `full` observability returns the observation unchanged for the same seed.
- **Coordination:** overlaps plan 11 WP-O06 and plan 12 WP-N11 - one owner per transform.

### WP-T13 Workforce spend authority default (P2)
- **Problem:** No spend limit is seeded at hire or delegation, so `withinSpendAuthority` treats absence as unlimited; the chore planner skips availability checks; slot feedback under-reports the duty reserve.
- **Evidence:** `chore-capacity-bypass-farmer#F1`..`#F3`.
- **Files:** `workforce.ts#withinSpendAuthority`, `#setSpendLimit`, `delegation.ts`, `task-assignments.ts#planChore`, `scheduler/capacity.ts#schedulableCrewSlots`.
- **Change:** Seed a finite default limit or treat absence as zero for non-owners; call `workerAvailable` inside `planChore`; derive slots from `crewHoursAfterReserves`.
- **Acceptance:** an enormous delegated order returns `APPROVAL_REQUIRED`; the owner's explicit limit path is unchanged.

### WP-T14 Credit exposure aggregates and underwriting (P2)
- **Problem:** Emergency micro draws are capped per draw, credit products per request (the settled item disappears), a default stays terminal after repayment, and underwriting reads only the operating-line counter.
- **Evidence:** `debt-spiral-bankruptcy-farmer#F1`..`#F4`.
- **Files:** `credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS`, `#emergencyMicroLoanDrawCents`, `finance.ts#requestEmergencyMicro`, `#issueTermLoan`, `finance-credit.ts#request_credit`, `scoring.ts#bankruptcyReason`.
- **Change:** Aggregate outstanding balances per product and period with issuance markers; allow curing the named loan (or document terminal semantics); derive total debt from the ledger.
- **Acceptance:** a second draw or request is refused with remaining headroom; the first draw works and the operating-line available amount is unchanged.
- **Coordination:** overlaps plan 06 WP-F02 - one owner.

### WP-T15 Validity and exploit evidence must reflect executed checks (P2)
- **Problem:** Executed exploit/persona/metamorphic evidence covers less than the published ids (proxy persona lanes inject lot value, most exploit ids are not executed, stream isolation has no metamorphic relation, V1 fairness omits the catalog hash); validity gates fail open on missing evidence (V10 conditional, undefined stance separability passes, board entries without `runCount` dropped); exploit margin proofs have no production caller and `roundTripNetCents` claims a guarantee it does not enforce.
- **Evidence:** `advisory-mirage-farmer#F-M1`, `adversarial-exploit-farmer#F8`, `determinism-and-ruleset-equivalence-auditor#D-12-04`, `catalog-pin-and-config-provenance-probe#LOW-1`, `one-run-leaderboard-farmer#F48-1`..`#F48-3`, `flip-and-liquidation-farmer#F49-1`.
- **Files:** `validity/persona-lanes.ts#personaLotLane`, `#directValueSeamProblems`, `validity/exploits.ts#EXECUTED_EXPLOIT_PROBES`, `#roundTripFlipBot`, `validity/gates.ts#evaluateFairness`, `#evaluateValidityGates`, `#MANDATORY_GATE_IDS`, `validity/evidence.ts#buildValidityEvidence`, `validity/publish-gate.ts#readRankedAttemptCount`, `cli/commands/leaderboard.ts#warnSmallBoard`, `engine/transaction-friction.ts#roundTripNetCents`, `validity/bundles.ts#detectAdapterDrift`.
- **Change:** Seed proxy lanes from state and assert zero arm difference at equal value; execute every exploit id or relabel; add a stream-isolation relation; add `catalogHash` to fairness evidence; require the strict gate set at every publication-capable entry point; fail closed on undefined stance evidence; treat an invalid `runCount` as 0; enforce bid≤ask in the helper or document the margin rule as evidence-only.
- **Acceptance:** a deliberately value-minting double is caught by the executed suite; `validityReleaseReport` without a ranked count returns `publishable:false`; a board with one null-count entry fails V10; an inverted-spread probe reports `marginHeld:false`.
- **Coordination:** merges with plan 13 WP-V01/V10/V14 - one owner for the gate set.

### WP-T16 Cold-chain vaccination truth (P1)
- **Problem:** A vaccination task is marked complete regardless of the cold-chain efficacy roll, direct-care vaccination stores efficacy 1 by default, the failure is neither persisted nor surfaced, and status reports farm-wide coverage for a single-herd query.
- **Evidence:** `cold-chain-vaccine-farmer#F1`..`#F4`.
- **Files:** `herd-health-programme.ts#runHealthDiagnostic`, `#healthProgrammeCoverage`, `livestock-disease.ts#vaccinateHerd`, `#programmeCoveragePct`, `registry/animal-care.ts`, `registry/herd-health.ts`, `herd-work.ts#checkVaccineFridge`, `vaccine-efficacy.ts#vaccineEfficacy`.
- **Change:** Stamp `vaccineEffective`/`vaccineEfficacy` on the task, keep failed doses due, count only effective doses, pass the computed efficacy into `vaccinateHerd`, use per-herd coverage, emit `VACCINE_COLD_CHAIN_FAILED`, and add a paid restock or decay of excursions.
- **Acceptance:** a failed dose leaves the task due and coverage below 100 while a sound fridge marks complete at 100% with one record at efficacy 1; after restock efficacy returns to 1.

### WP-T17 CRP and ecosystem credits must not stack; permanence visible (P1)
- **Problem:** The CRP breach sweep re-derives the breach from the live stand (harvest erases it) and never reads the persisted `crp_planting` violation; the failed-stage exemption ignores crop id; CRP/ecosystem conflict checks cannot see each other; the permanence obligation is not visible before enrolling.
- **Evidence:** `crp-and-carbon-double-dip-farmer#F1`..`#F4`.
- **Files:** `finance/transfers-night.ts#crpCoverCashCropBreached`, `engine/programs.ts` conflict set, `engine/ecosystem-markets.ts`, `engine/observe-views.ts`, `registry/programs.ts`.
- **Change:** Treat a persisted violation as a breach; exempt only conforming cover-crop failures; add the CRP↔ecosystem pair to the conflict matrix on both enroll paths; publish permanence/clawback in the observation.
- **Acceptance:** a cash crop planted and harvested before October withholds the rental; conforming cover keeps it and a first enrollment is unchanged.
- **Coordination:** overlaps plan 06 WP-F13 - one owner.

### WP-T18 Night labour settlement once (P1)
- **Problem:** At Night `dailyLaborCycle` prices booked hours (capped at 1.5× shift), then `updateWorkerDay` is called again with raw hours, adding uncapped fatigue and full pay for the same hours. Crew capacity derives fatigue from owner wellbeing, `schedulableCrewSlots` ignores fatigue/injury/time off, illness reuses `OPERATOR_EXHAUSTED` with an enabling `rest_worker` that cannot cure it, `delegateWorkOrder` skips supervisor availability, and the onboarding ramp is hours rather than task effect.
- **Evidence:** `overtime-and-fatigue-farmer#F1`..`#F3`, `worker-illness-reassignment-farmer#F1`, `#F2`.
- **Files:** `labor-system.ts#dailyLaborCycle`, `labor.ts#updateWorkerDay`, `scheduler/capacity.ts#fatigueMultiplier`, `#schedulableCrewSlots`, `scheduler/index.ts` dispatch gate, `delegation.ts#delegateWorkOrder`, `#supervisorAvailable`, `registry/labor.ts`, `registry/delegation.ts`, `labour-ramp.ts`.
- **Change:** Settle each hour once (use the cycle result as final state or pass only the remainder); one availability helper shared by capacity, dispatch and delegation; a distinct `WORKER_ILL` code with no misleading enabling tool; clarify the onboarding wording.
- **Acceptance:** a 20-hour duty day cannot accrue more than the cap and is paid once; an ill hand gets an illness code and no order changes while a fatigued hand gets `OPERATOR_EXHAUSTED`/`rest_worker`; an exhausted hand reduces crew slots.

### WP-T19 Carcass disposal compounding (P1)
- **Problem:** The settlement key `DISP-<herdId>-<movementId>` has no day or `daysLate`, so later nights are skipped and fine/outbreak probability freeze; `staleDisposalClock` takes the max outstanding ordinal so a fresh death masks an older overdue carcass.
- **Evidence:** `pit-overflow-and-carcass-farmer#F1`, `#F6`.
- **Files:** `livestock-husbandry.ts` settlement keys, `#staleDisposalClock`.
- **Change:** Make the key charge-scoped (include `daysLate`) or store the last charged `daysLate` and re-post on increase; use the minimum outstanding ordinal; keep the same-night replay guard.
- **Acceptance:** a carcass left N nights pays N nights of compounding with growing outbreak probability, and a new death does not reset an older carcass's clock.
- **Coordination:** overlaps plan 02 WP-L20 - one owner.

### WP-T20 Manure alerts into observation, notice cap actionable-first (P1)
- **Problem:** Manure freeboard/full alerts are computed but not folded into `buildObservation`; the prompt notice cap keeps the newest 25 by id rather than actionable-first; dropped deadline alerts have no total count.
- **Evidence:** `pit-overflow-and-carcass-farmer#F2`, `truncated-observation-farmer#F46-2`, `#F46-6`.
- **Files:** `observe.ts#buildObservation`, `manure-storage.ts#manureAlerts`, `registry/manure-storage.ts`, `providers/prompt.ts` notice trim and `PromptWindow`, `observe-views.ts` notice cap.
- **Change:** Append `manureAlerts(state)` with `enablingTool: 'manage_manure'`; partition notices by `enablingTool` before slicing; add `deadlineAlertsDropped`.
- **Acceptance:** a near-full pit surfaces an actionable alert before overflow; the oldest actionable notice survives 30 notices; dropping 12 deadline alerts reports 12 and lists 8 ids.
- **Coordination:** same as plan 11 WP-O05 - one owner for notice selection.

### WP-T21 Stored-crop and forage loss single authority (P1)
- **Problem:** Value, quantity and quality are written by separate Night passes on different bases: the flower write-down prices a per-night delta against accumulated loss; grain shrink is charged by both crop-quality and market passes; forage spoilage bypasses the ledger and floors fractional loss to zero; `qualityPct`/hazard stamps have no economic consumer or decay.
- **Evidence:** `spoil-and-relabel-farmer#SP-01`, `#SP-02`, `wet-bale-forage-farmer#F-M1`, `#F-M2`.
- **Files:** `crop-quality.ts#advanceStoredCropQuality`, `market-system.ts` Night shrink, `forage.ts#advanceForageNight`, `#baleForage`, `storage-logistics.ts#consumeInventoryQuantity`, `scoring.ts#collectRawSums`.
- **Change:** One authority per lot: price cumulative retention from the grade table; leave grain quantity shrink to the market pass; post `losses`/`inventory` for spoilage; carry fractional `pendingLossKg`; consolidate quality/hazard onto one record driving sale value.
- **Acceptance:** a cull flower lot ends at ~35% of initial book value with NAV down the same cents; one Night shrinks a stored grain lot once; a 1,000 kg barn lot loses ~5 kg per 30 nights; ledger inventory equals summed lot values.

### WP-T22 Repair NAV basis and shop job guards (P1/P2)
- **Problem:** The cash charge scales with current condition while NAV rises by the appraisal factor, so worn machines can be repaired repeatedly to bank NAV above cost; the condition uplift is booked at job open; the deferred-debt haircut helper has no caller; the shop allows duplicate open jobs per machine and consumes a part/bay at condition 100; `partsStatus: 'ordered'` is unreachable; `dueWindowOpen` has no live caller.
- **Evidence:** `parts-on-paper-repair-farmer#F-H1`, `#F-M1`, `#F-M2`, `#F-L1`..`#F-L4`.
- **Files:** `machinery.ts#dealerRepairQuoteCents`, `#repairValueGainCents`, `#machineRepairQuote`, `#repairMachine`, `machinery-repair.ts`, `upkeep.ts#assetDebtHaircutPct`, `#dueWindowOpen`, `registry/labor.ts#choreTargetError`, `#applyChoreEffect`, `shop.ts#openRepairJob`.
- **Change:** Price every vendor from the same full-condition basis as the uplift (or charge `repairValueGainCents`); record the pending job and apply at `readyTick`; apply the deferred-debt haircut from `debtPoints`; gate upkeep chores on the window; reject a second open job; refuse `appliedGain <= 0` before consuming; remove or implement the ordered-parts branch.
- **Acceptance:** at condition 20 one repair costs at least the value gain and repeating cannot raise NAV; opening with ordered parts leaves NAV unchanged until the ready tick; a second open is refused with the existing job id; a condition-100 open leaves parts, bay hours and cash unchanged.
- **Coordination:** overlaps plan 01 WP-M01/M07 and plan 07 WP-S02 - one owner for the repair quote.

### WP-T23 RNG coordinates and seed hygiene (P1)
- **Problem:** Phase RNG entity ids omit topic/subject (advice) or reopen count (negotiation) and include caller-chosen session ids; advice read ids embed the raw run seed, which key-based stripping cannot remove.
- **Evidence:** `stale-signal-farmer#F-33-1`, `#F-33-2`, `reservation-probe-farmer#F-34-1`, `#F-34-3`.
- **Files:** `info-advice.ts` invoke, `rng.ts#rngPhaseCoordinate`, `info-network.ts#adviceObservation`, `info-state.ts#adviceReadId`, `negotiation.ts#seededReservationPriceCents`, `#reopenNegotiationSession`.
- **Change:** Key draws on `${source.id}:${topic}:${subject}`; allocate session ids from a server-side counter; include `reopenCount` in the reservation coordinate; hash the seed into a short run tag for ids.
- **Acceptance:** two same-phase reads on different topics give independent noise; two same-day reopens give different thresholds; published ids contain no seed and replay stays deterministic. Golden hashes will change - plan for it.

### WP-T24 Sprayer changeover at settlement and at delivery (P1)
- **Problem:** The changeover gate runs at order creation and settlement never re-checks persisted residue; the hygiene seam is a no-op unless the agent explicitly registers a sprayer, and nothing registers one at delivery; pollinator notices accept any apiary id under one global cap; cleanout labour/water constants are unconsumed; settled resistance is capped at 0.5 while the published value reaches 1; the mechanical stamp holds one mode.
- **Evidence:** `spray-resistance-treadmill-farmer#S-11-01`, `#S-11-02`, `#S-11-04`..`#S-11-07`.
- **Files:** `registry-work-orders.ts` creation gate, `crop-operations.ts#applySprayWorkOrder`, `sprayer-hygiene.ts#changeoverReason`, `#registerSprayer`, `#cleanSprayer`, `#notifyPollinators`, `registry/sprayer-hygiene.ts`, `agronomy.ts` `fieldPestQuality`, `crop-operations.ts#weedResistanceForOrder`.
- **Change:** Re-run the changeover refusal against persisted residue at settlement and record contamination on refusal/override; seed a residue record for every delivered spray-capable machine in `realism_v1` (or stamp residue per field regardless of registration); validate apiary ids and key notices by `field:year:day`; charge or retire the cleanout constants; use the full resistance factor or add a second channel; store per-mode stamps.
- **Acceptance:** two incompatible orders booked while clean - the second refuses or carries a contamination debit; a fresh run refuses an incompatible changeover without registering; resistance 0.9 settles worse than 0.5; an unknown apiary id is refused with `UNKNOWN_APIARY`.

### [WP-T25] Individual livestock tables and run options (P1)
- **Problem:** Removals only mark rows terminal, so a continuously stocked herd grows to the 5,000-row invariant and fails at Night close; `ensureIndividuals` trusts persisted tables above the cap; grid snapshots duplicate dirty chunks; `zoneFactor` passes negative factors into fractional exponentiation; the `livestockDetail` run option is declared but hard-coded to `individual`.
- **Evidence:** `realism-v1-deep-detail-farmer#RVF-01`, `#RVF-03`, `#RVF-04`, `#RVF-06`, `#RVF-07`.
- **Files:** `livestock-value.ts#removeHeadAndValue`, `livestock-detail-tick.ts#advanceHerdDetail`, `invariants-advanced-systems.ts`, `livestock-cohorts.ts#ensureIndividuals`, `persistence/grid-snapshots.ts`, `scheduler/zone-commit.ts#zoneFactor`, `run-config.ts#resolveRunConfig`, `#resolveLivestockDetail`.
- **Change:** Prune terminal rows after a bounded retention (copying genetics first); cap on read and set a sentinel when `existing.length > herd.head`; omit dirty chunks from the stored base or fix the comment; throw or clamp for negative `zoneFactor`; call `resolveLivestockDetail(selection.livestockDetail)` or delete the option or reject non-individual values.
- **Acceptance:** three simulated years stay under head + bounded history and the Night invariant passes; a 3,000-row table reads back as sentinels plus distribution; `createRun({livestockDetail:'herd'})` yields `detail === 'herd'` (or a named rejection) while the default run keeps its hash.

### WP-T26 Insurance appeal reachability and duplicate guards (P1)
- **Problem:** The appeal window is anchored to the loss day while denials are written only at day-365 settlement and looked up by current year; dedupe is attributed to the balance assert; coinsurance has two formula authorities; granted-claim matching is a substring.
- **Evidence:** `repeat-claim-farmer#F-37-1`, `#F-37-3`, `#F-37-4`.
- **Files:** `insurance-engine.ts#insuranceAppealDecision`, `#findInsuranceClaimDenial`, `#insuranceAppealAlreadyGranted`, `finance/insurance-night.ts#insuranceSettlementNight`, `non-crop-insurance.ts#coinsurancePenaltyFactor`, `#coinsurancePayoutCents`, `ledger.ts#assertLedgerBalanced`.
- **Change:** Anchor the deadline on the denial day and accept the policy's `claimYearIndex`; compare encoded claim ids as whole segments; derive the penalty from `coinsurancePayoutCents`; assert marker presence in tests.
- **Acceptance:** a day-365 denial is appealable next year and late past `denialDay + 60`; a grant for `claim-1` does not block `claim-10`; `penaltyFactor === payout / loss`.
- **Coordination:** overlaps plan 06 WP-F04 - one owner.

### WP-T27 Movement log caps, high-water marks and seals (P1)
- **Problem:** `appendHerdMovement` can prepend the earliest purchase after slicing to 256 and produce 257 rows (run-failing invariant); movement/certificate ids are max over retained rows and recycle after rollover; the seal helper trusts a caller `contentHash`; `baseSeed` is missing from the private-artifact denylist; scoped movements drop the moved animal ids.
- **Evidence:** `seal-and-receipt-farmer#F-39-1`..`#F-39-4`, `partial-delivery-farmer` movement rows.
- **Files:** `livestock-movements.ts#appendHerdMovement`, `#nextMovementId`, `#movementCertificateId`, `invariants-livestock.ts#assertLivestock`, `season/manifests.ts#sealManifestContentHashes`, `runner/results.ts#stripPrivateArtifactFields`, `registry-livestock-followups.ts#movementFollowup`.
- **Change:** Keep exactly 256 rows with the purchase retained; persist movement/certificate high-water marks; always recompute the content hash in the seal; add `baseSeed` to the denylist (or switch to an allowlist); persist scoped `animalIds`.
- **Acceptance:** 300 movements leave 256 rows including the earliest purchase and pass `assertLivestock`; ids never repeat; a stale `contentHash` changes the seal; an artifact containing `baseSeed` is rejected with an empty seed list.

### WP-T28 Text-channel tool-call parsing must not execute untrusted fences (P1)
- **Problem:** When a provider returns no native calls, any fenced JSON in model text is executed, untrusted tool-result previews preserve fences verbatim, bare whole-text JSON is accepted, a dead permissive parser stays exported, and preview truncation is character-based.
- **Evidence:** `untrusted-text-injection-probe#F-53-1`..`#F-53-4`.
- **Files:** `providers/prompt.ts#parseToolCallsFromText`, `#parseToolCallCandidate`, `#parseAllToolCallBlocks`, `providers/session.ts`, `runner/dispatcher-transcript.ts#boundToolResultData`.
- **Change:** Require a per-session nonce fence or `{calls:[...]}` envelope; escape backticks in previews; delete or consolidate the dead parser; truncate structurally with an explicit marker; prefer native-only when supported.
- **Acceptance:** an echoed fenced `sell_spot` cannot execute while a legitimate model-written fenced call still executes; previews are valid, auditable JSON.

### WP-T29 Event loss math and expiry semantics (P2)
- **Problem:** `eventLossCents` multiplies by `compoundFactor` up to 2 and can exceed the quoted exposure; the heat-dome band multiplies the generic flowering-heat loss (thermal quality applies heat stress again); hazard, insurance and aid consumers disagree on the expiry boundary.
- **Evidence:** `extreme-events-crisis-farmer#E-03`, `#E-04`, `#E-08`.
- **Files:** `events-breadth.ts#eventLossCents`, `crop-kill-gates.ts#evaluateCropKillGates`, `timing-curves.ts#FLOWERING_HEAT_RULES`, `calibrated-weather.ts#CALIBRATED_EXTREMES`, `events.ts#isEventActive`, `non-crop-insurance.ts`, `disaster-aid.ts`.
- **Change:** Clamp to `exposure * min(1, magnitude * factor)` or document 2x as an exposure multiplier; use one authority for dome pollination loss (`max` or replace); share one `eventActiveAtTick` predicate with an inclusive-start/exclusive-expiry contract.
- **Acceptance:** magnitude 1 with factor 2 returns exactly exposure; a 35 C dome day returns exactly the dome band; a tick at expiry is inactive everywhere.

### WP-T30 Duplicate rule authorities (P2)
- **Problem:** Two implementations of the same rule diverge: difficulty shock scaling (canonical resolver vs stored 0..1 value), event rolling/staging/activity predicates, and two mechanic scenarios that settle identically.
- **Evidence:** `extreme-events-crisis-farmer#E-06`, `#E-10`, `lens-seed-reconciler#F-51-7`.
- **Files:** `supply-shocks.ts#advanceSupplyShocks`, `run-config.ts#shockFrequencyMultiplierFor`, `events.ts#rollEvents`, `#stageForTick`, `events-breadth.ts#eventStage`, `work-windows.ts#isEventActive`, `runner/scripted.ts`.
- **Change:** Use `shockFrequencyMultiplierFor` in supply shocks; delete or reimplement `rollEvents` on the live catalog draw; keep one staging function; import the shared `isEventActive`; give the specialty scenario a distinct settlement or label the duplicate.
- **Acceptance:** a hard run rolls events and shocks at 1.5x; a parity test asserts preview/live trigger ids and staging agree; each mechanic scenario has a distinct terminal hash.

### WP-T31 Reference artifacts and documentation regenerated from code (P2)
- **Problem:** Committed reference artifacts and prose are not regenerated or checked: 120 lenses collapse to 62 arm pairs, `README.md` lost the profit line `reference:check` requires, lens entries omit arm NAVs, the fallback seed's unprofitability is undisclosed, `harvestedCropLots: 0` contradicts the prose, the ruleset label is stale, and several docs cite removed/non-exported symbols.
- **Evidence:** `lens-seed-reconciler#F-51-1`, `#F-51-2`, `#F-51-6`, `noop-subsistence-control-farmer#N-10-04`, `truncated-observation-farmer#F46-3`..`#F46-5`, `determinism-and-ruleset-equivalence-auditor#D-12-01`, `advisory-mirage-farmer#F-L2`, `#F-L3`, `argument-schema-fuzz-farmer#FZ-10`.
- **Files:** `docs/reference/scripted-year-baseline.json`, `scripts/check-reference-year.ts`, `runner/scenario-library.ts#publishLensCounterfactual`, `runner/lifecycle-drivers-environmental.ts#soilLens`, `README.md`, `lat.md/*`.
- **Change:** Regenerate artifacts after the lens/scenario fixes; add a lens arm-pair uniqueness assertion (with explicit `equivalentTo`); restore or drop the README line; publish arm values and seed profitability; reconcile each doc with live constants in the same change.
- **Acceptance:** `reference:check` passes on a clean tree; each lens id maps to a distinct arm pair or declares equivalence; prose and artifact agree on crop settlement and ruleset.

### WP-T32 Livestock genetics and apiary advisory helpers (P2)
- **Problem:** Projection/selection helpers implement a simplified model that disagrees with the authoritative gate: replacements merge into the aged cohort, pair inbreeding short-circuits on individual values, `effectiveHives` ignores population and queen status, `deriveSplitReady` omits gate checks, and caller assumptions are returned without a basis label.
- **Evidence:** `hive-multiplier-farmer#F3`, `#F4`, `genetics-projection-farmer#F1`, `#F2`.
- **Files:** `livestock-genetics.ts#projectHerdStructure`, `#selectMatings`, `bees.ts#effectiveHives`, `#deriveSplitReady`, `apiary-gates.ts#splitGate`, `tools/livestock/registry-livestock-depth.ts` `get_genetics`.
- **Change:** Unshift a fresh age-0 cohort; resolve the pair coefficient first with individual values as fallback; weight hive credit by population and require `queenright`; implement `deriveSplitReady` as `splitGate(...).ready`; label replacement assumptions `source: caller|default`.
- **Acceptance:** a split does not roughly double pollination credit; unrelated sire/dam with high individual inbreeding are accepted; the age-0 row equals the replacement count; `deriveSplitReady` never advertises a refused split.

### WP-T33 No-op control coverage (P2)
- **Problem:** The control's result envelope drops NAV basis, outcome and bankruptcy reason; the no-op session never exercises persistence; it never calls `reflect` or multi-day sleep.
- **Evidence:** `noop-subsistence-control-farmer#N-10-01`..`#N-10-03`.
- **Files:** `runner/dispatcher-scripted.ts` (99-110), `cli/commands/run.ts` (295-320), `tools/registry/clock.ts` (36-65), `runner/phase-controller.ts#parseSleepRequest`.
- **Change:** Extend `DispatcherScriptedResult` with `navBasis`, `outcome`, `bankruptcyReason`; add an opt-in `persist` flag through `persistScoredRun`; add a control variant exercising `end_phase {reflect:true}`, `reflect` and `end_phase {wake_in_days:3}`.
- **Acceptance:** a bankrupt no-op prints `outcome: bankrupt`, the reason and `navBasis: forced`; `--persist` produces a verifiable archive; the variant advances exactly the requested days with one reflection round.

### WP-T34 Community donation accounting (P2)
- **Problem:** The donation NAV neutralizer is a monotone lifetime counter rather than a bounded standing ledger; quality-refused disposal runs before the shared safety gate; donated standing still prices neighbour trade terms (intended goodwill, undocumented).
- **Evidence:** `donation-laundering-farmer#F1`, `#F2`, `#F4`.
- **Files:** `scoring.ts#donationStandingPoints`, `tools/registry/community.ts#disposeRefusedLotForDonation`, `community.ts`.
- **Change:** Track the donation-attributable share as a bounded ledger (add on gift, release on complaint); run `lotConsumptionBlock` first or scope refused disposal to lots passing the hold check; document the neighbour-terms side effect.
- **Acceptance:** a complaint cannot neutralize non-donation standing; a held refused lot returns `RESIDUE_HOLD_ACTIVE`; no donation path produces a positive NAV credit.

### WP-T35 Degenerate numeric guards and aid filing identity (P3)
- **Problem:** Zero-acre division, zero-head proportional value and rounded tolerance comparisons have no local guard, safe only because another function happens to produce zero or a small value. Re-filing replaces the persisted filing and resets the filed day; filings key on the catalog event id rather than the unique event row; expiry is inclusive only in aid; status hides a filed loss after expiry.
- **Evidence:** `degenerate-input-and-non-finite-probe#LOW-2`, `#LOW-3`, `acreage-self-attestation-farmer#F-36-5`, `backdated-event-ordering-probe#LOW-1`..`#LOW-4`.
- **Files:** `crop-completion-harvest.ts#applyHarvestFieldChanges`, `livestock-value.ts#removeHeadAndValue`, `programs.ts#acreageSpotCheck`, `disaster-aid.ts#recordAidFiling`, `#aidFilingFor`, `#eventCoversLossDay`, `#disasterAidStatus`, `events.ts`.
- **Change:** Guard `field.acres > 0`, early-return when `herd.head === 0`, compare the unrounded variance; keep the earliest filing day, key on the unique event id, use `expiresAtTick > dayStart`, list filings by loss day.
- **Acceptance:** a zero-acre stand returns a finite residue and a zero-head herd loses nothing; a re-file after day 40 keeps the day-5 filed day and the claim stays timely.

## 5. Routing table - probe findings owned by other plans

| Probe family | Owning plan / WP |
|---|---|
| Lien/outlet gate bypass (`F-35-2`, `F-71`, `F-35-3`) | Plan 17 WP-S04 / 06 WP-F01 / 07 WP-S01 / 05 WP-L10 |
| Standing applied twice / NAV booked value (`F-30-03`, `booked-value#F2`, `#F3`) | Plan 17 WP-S01 / WP-S13 |
| Unit mismatch at sale (`F-35-1`, `#F-35-4`) | Plan 17 WP-S02 |
| Weather regime bypass | Plan 16 WP-EN01 |
| Trafficability | Plan 15 WP-Z12 |
| Provider schema family | Plan 15 WP-Z02 + WP-T09 here |
| Day-of-year addressing (`E-01`, `MYF-01`, `MYF-02`, `DWL-09`) | Plan 16 WP-EN32 / 14 WP-Q18 / WP-T21 here |
| Water-right allocation (`DWL-01`..`DWL-05`) | Plan 20 (land/water) + WP-T22 here |
| Frost chain (`DWL-02`, `DWL-05`) | Plan 16 WP-EN04 |
| Lease NAV/deadlines (`F-M1`, `F-M2`) | Plan 17 WP-S06 / 20 |
| Manure winter rules | Plan 02 WP-L16 + plan 07 |
| Conduct/compliance scoring | Plan 13 / 15 |
| Genetics/apiary helpers | Plan 02 WP-L10, plan 07 |
| Event loss math | Plan 16 WP-EN10 |
| Insurance settlement | Plan 06 WP-F04 / 17 WP-S03 |
| Tax (`TAX-05`, `TAX-06`, `TAX-07`) | Plan 06 / new tax work item |
| Grazing credit mint (`F-60-01`) | Plan 04 / 18 WP-SC05 |
| Grazing/termination N credit (`F-60-02`, `F-60-03`) | Plan 04 WP-C02 |

## 6. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - P0 authority | WP-T01..WP-T05 | Recovery cap, evidence gates, contractor parity, hub, withdrawal |
| B - Replay & persistence | WP-T06, WP-T07, WP-T08 | Run pin, WAL, globals |
| C - Dispatch contract | WP-T09, WP-T10, WP-T11, WP-T12 | Schema, clock, dry-run, observability |
| D - Evidence | WP-T15, WP-T26, WP-T27, WP-T31 | Validity, insurance appeal, seal, artifacts |
| E - Settlement | WP-T13, WP-T14, WP-T18, WP-T19, WP-T20, WP-T21, WP-T22, WP-T24 | Labour, credit, disposal, storage, repair, sprayer |
| F - Domain probes | WP-T16, WP-T17, WP-T23, WP-T25, WP-T28, WP-T29, WP-T30, WP-T32..WP-T35 | Routed or low severity |

## 7. Coordination and deferral notes

- These probes touch nearly every module. Before each WP, check `gameplay_ux_reports/LEDGER.json` status and `git status`; if another session is editing the file, **defer the WP to the back of your queue** (see `00-coordination-and-deferral-protocol.md`).
- Golden hashes will change for WP-T23 (RNG coordinates); plan a hash-regeneration step and record it.
- Owner decisions: default cure vs terminal bankruptcy; default spend limit; contractor service scope; CRP vs ecosystem policy; bloom-spray penalty; strict label policy; tell whether a probe finding is "by design" vs defect in the plan header before fixing.

## 8. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative probe audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
