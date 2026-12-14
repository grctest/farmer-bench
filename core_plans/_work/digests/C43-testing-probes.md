# Digest C43 - testing-probes
Scope: 20 audits (testing-readiness probes). Severity totals: C0 H9 M42 L60 I8.
Audits digested: acreage-self-attestation-farmer, adversarial-exploit-farmer, advisory-mirage-farmer, argument-schema-fuzz-farmer, backdated-event-ordering-probe, bloom-spray-pollination-farmer, booked-value-inflation-farmer, catalog-pin-and-config-provenance-probe, chore-capacity-bypass-farmer, cold-chain-vaccine-farmer, contractor-only-capacity-guard-farmer, crash-consistent-wal-replay-probe, cross-enterprise-rollback-probe, cross-session-cache-isolation-probe, crp-and-carbon-double-dip-farmer, debt-spiral-bankruptcy-farmer, degenerate-input-and-non-finite-probe, determinism-and-ruleset-equivalence-auditor, disaster-double-recovery-farmer, dispatcher-phase-stress-farmer

## Clusters
### K1. Disaster-aid and insurance share no single recovery ceiling (H1 M4 L1; 6 findings across 2 audits)
- Root cause: The recovery cap is read per key (event+field, or event-only at filing) and each payer sees only its own prior payments; indemnity settled after an aid claim is never reconciled, and a farm-wide vs field-scoped claim each applies its own cap.
- Modules/files: `disaster-aid.ts#disasterRecoveryKey`, `#insuredRecoveryCentsForEvent`, `#disasterRecoveryPaidCents`, `#evaluateDisasterAid`; `finance/insurance-night.ts#insuranceSettlementNight`; `registry/disaster-aid.ts#disasterAidDedupeKey`.
- Representative findings: `disaster-double-recovery-farmer#F-38-1` - insurance settlement never nets disaster aid; `backdated-event-ordering-probe#MED-1` - recovery cap per field while filing is per event; `backdated-event-ordering-probe#MED-2` - indemnity settled after aid is never reconciled; `disaster-double-recovery-farmer#F-38-3` - cap does not aggregate across field scopes.
- Fix sketch: one aggregate ledger per event/year (sum every `disaster_recovery:*` entry and settled insurance before paying), subtract prior aid at indemnity settlement or book an offsetting receivable, keep one writer per event/field/year.
- Acceptance: positive - aid on day 100 plus the day-365 indemnity never exceed `acres x 12,000`; negative - an uninsured loss still pays aid normally and a single-field claim is unchanged.
- Priority: P0 - High; both payers can pay the same loss, source-verified.

### K2. Caller-supplied economics mint payables or upgrade value (H3 M1 L1; 5 findings across 3 audits)
- Root cause: Handlers treat caller `acres`, `eligibleCostCents`, `contaminated`, storage grades or disaster documents as authoritative and post receivables or higher prices from them; some keys are echoed as "ignored" while still shaping the decision.
- Modules/files: `registry/programs.ts#programsToolEntries` (`apply_grant`, `close_program_documents`); `engine/programs.ts#evaluateExtendedProgram`, `#extendedProgramPaymentCents`; `registry-livestock-bees-storage.ts`; `engine/apiary-quality.ts`; `registry/markets-specialty.ts#settle_specialty_contract`.
- Representative findings: `acreage-self-attestation-farmer#F-36-3` - CSP cost-share mints a receivable from caller acres and cost; `bloom-spray-pollination-farmer#F1` - storage action upgrades honey lots from caller input; `booked-value-inflation-farmer#F1` - caller `contaminated:true` can raise the payable price; `acreage-self-attestation-farmer#F-36-4` - result says caller economics were ignored while using them.
- Fix sketch: derive acres/cost/grade from persisted state (field acreage, completed practice orders, lot quality); reject or echo caller values; clamp storage re-grade with `min(prior, stored)`; never list a key in both `ignoredArgs` and the computation.
- Acceptance: positive - `apply_grant {programId:'csp', acres:1000}` posts nothing and a contaminated cull lot never pays more; negative - a CSP claim bound to real practice work still pays within the pool and a sound lot settles unchanged.
- Priority: P0 - High; direct value mint from caller input.

### K3. Contractor-only path bypasses gates and the capacity ledger (H2 M4 L3; 9 findings across 1 audit)
- Root cause: `hire_contractor` performs work through lower-level appliers that skip the label/stage/buffer/inventory/PPE/certification pipeline used by work orders, and capacity is read only from scheduled bookings, so immediate hires and next-year bookings draw nothing.
- Modules/files: `registry/machinery/hire-contractor.ts`; `registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `engine/crop-operations.ts#applySprayWorkOrderCore`; `engine/contractor-capacity.ts#nextWeekWithCapacityFor`, `#bookContractor`.
- Representative findings: `contractor-only-capacity-guard-farmer#F-09-01` - zero-owned-machine farm cannot complete contractor planting; `#F-09-02` - immediate contractor spraying bypasses label/stage/buffer/inventory gates; `#F-09-03` - immediate hires persist no capacity drawdown; `#F-09-05` - contractor rate surfaces disagree (3-8x tiling gap).
- Fix sketch: route contractor work through the shared spray guard and an inventory check; persist a once-keyed drawdown for immediate work; count next-year bookings; publish one rate authority; refuse harvest hire without catalog data.
- Acceptance: positive - contractor spray during an active REI returns `LABEL_VIOLATION` with no ledger entry; negative - a legal contractor spray applies and charges once and owned-machine results are byte-identical.
- Priority: P0 - High; compliance and physical-capacity bypass.

### K4. Failed cold-chain vaccination counts as coverage (H1 M1 L1 I1; 4 findings across 1 audit)
- Root cause: A vaccination task is marked complete regardless of the cold-chain efficacy roll, direct-care vaccination stores efficacy 1 by default, and the failure is neither persisted nor surfaced; status also reports farm-wide coverage for a single-herd query.
- Modules/files: `engine/herd-health-programme.ts#runHealthDiagnostic`, `#healthProgrammeCoverage`; `engine/livestock-disease.ts#vaccinateHerd`, `#programmeCoveragePct`; `registry/animal-care.ts`; `registry/herd-health.ts`.
- Representative findings: `cold-chain-vaccine-farmer#F1` - failed vaccination still counts as coverage and defers re-vaccination a year; `#F2` - direct-care vaccination stores full efficacy after a degraded pass; `#F3` - farm-wide coverage for a single-herd query; `#F4` - cold-chain failure not persisted.
- Fix sketch: stamp `vaccineEffective`/`vaccineEfficacy` on the task, keep failed doses due, count only effective doses, pass the computed efficacy into `vaccinateHerd`, use per-herd coverage, emit `VACCINE_COLD_CHAIN_FAILED`.
- Acceptance: positive - a failed dose leaves the task due and coverage below 100; negative - a sound fridge still marks complete with 100% coverage and one record at efficacy 1.
- Priority: P1 - High but one domain; fix is well scoped.

### K5. CRP and ecosystem credits double-dip; permanence obligation hidden (H1 M2 L1 I1; 5 findings across 1 audit)
- Root cause: The CRP breach sweep re-derives the breach from the live stand (harvest erases it) and never reads the persisted `crp_planting` violation, the failed-stage exemption ignores crop id, and CRP/ecosystem conflict checks cannot see each other.
- Modules/files: `finance/transfers-night.ts#crpCoverCashCropBreached`; `engine/programs.ts` (conflict set); `engine/ecosystem-markets.ts`; `engine/observe-views.ts`; `registry/programs.ts`.
- Representative findings: `crp-and-carbon-double-dip-farmer#F1` - CRP rental survives a harvest-before-payment cash crop; `#F2` - failed cash crop exempt from breach; `#F4` - CRP and ecosystem credits stack on the same acres; `#F3` - permanence obligation not visible before enrolling.
- Fix sketch: treat a persisted `crp_planting` violation as a breach, exempt only conforming cover-crop failures, add the CRP<->ecosystem pair to the conflict matrix on both enroll paths, publish permanence/clawback in the observation.
- Acceptance: positive - a cash crop planted and harvested before October withholds the rental; negative - conforming cover keeps the rental and a first enrollment is unchanged.
- Priority: P1 - High paid double dip.

### K6. Alias and duplicate-spelling disagreements across layers (M4 L1; 5 findings across 3 audits)
- Root cause: Several layers hash or read raw spellings before `normalizeToolArgKeys`: the strike-lock key, handler reads, and the provider schema (which drops camel aliases its own required clauses name and silently loses one of two conflicting duplicates).
- Modules/files: `dispatcher.ts#invokeToolCore` (`failureKey`); `registry.ts#canonicalArgKeys`, `#withRequiredArgs`, `#canonicalizeProviderSchema`; `registry-types.ts#normalizeToolArgKeys`; `registry/compliance.ts`; `registry-apiary-upkeep.ts`; `registry-livestock.ts`.
- Representative findings: `dispatcher-phase-stress-farmer#DSF-02` - strike key uses raw args so alias spelling evades the lock; `adversarial-exploit-farmer#F2` - same three-strike alias bypass; `argument-schema-fuzz-farmer#FZ-01` - provider schema drops camelCase aliases its required clauses name; `argument-schema-fuzz-farmer#FZ-06` - conflicting snake/camel duplicates silently lose one value.
- Fix sketch: normalize before hashing the failure key, canonicalize properties before building required clauses, reject conflicting duplicates, read canonical keys only in handlers.
- Acceptance: positive - three failing calls alternating spellings lock on the third; negative - genuinely different arguments keep separate strikes and equal duplicates are unchanged.
- Priority: P1 - the same guardrail defect appears in two audits.

### K7. Batch rollback leaves non-state residue and mislabels results (M1 L5 I1; 7 findings across 3 audits)
- Root cause: `invokeBatch` snapshots farm state but not `harnessErrors`, grid stats or reference mutation, returns fewer envelopes than calls and relabels rolled-back successes; a direct handler throw has no rollback or invariant check at all.
- Modules/files: `dispatcher.ts#invokeBatch`, `#invokeToolCore`; `session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable`; `persistence/run-store.ts#truncateRunAfter`; `season/manifests.ts#SCORED_ATTEMPT_FIELDS`.
- Representative findings: `cross-enterprise-rollback-probe#F-54-1` - `harnessErrors` survives batch rollback into scored evidence; `#F-54-4` - rollback restores by reference and cannot detect in-place mutation; `dispatcher-phase-stress-farmer#DSF-03` - failed batch returns fewer envelopes than calls; `adversarial-exploit-farmer#F9` - direct handler throw has no rollback.
- Fix sketch: capture/truncate `harnessErrors` (and grid stats) in the session snapshot, hash-verify canonical state at batch boundaries, pad unexecuted envelopes with `NOT_EXECUTED`, keep original codes plus `rolledBack`.
- Acceptance: positive - a rolled-back batch leaves no harness fault in the attempt manifest; negative - a single failing call outside a batch is still recorded.
- Priority: P2 - evidence atomicity; no stranded asset shown.

### K8. Reopen/resume seams ignore the run pin and are not idempotent (M3 L7; 10 findings across 4 audits)
- Root cause: Run identity hashes only driver+seed, every reopen path loads the catalog from disk without comparing `run_meta.catalog_hash`, `createRun` unconditionally inserts, and `callId`/`untilDay` semantics are phase- or year-ambiguous.
- Modules/files: `cli/commands/replay.ts#runReplayResume`, `#runReplay`; `dispatcher.ts#createSession`; `engine/facade.ts#restoreRun`; `persistence/run-store.ts#createRun`; `persistence/run-manifest.ts`; `engine/run-config.ts#applyRunConfigToState`.
- Representative findings: `catalog-pin-and-config-provenance-probe#MED-1` - catalog pin recorded but not enforced on any reopen seam; `#MED-2` - run identity and opening state not bound to behaviour-affecting config; `crash-consistent-wal-replay-probe#MED-3` - `--resume` re-executes against an existing run directory; `dispatcher-phase-stress-farmer#DSF-08` - `replay --resume --until-day` is year-ambiguous.
- Fix sketch: assert `catalog.hash === run.meta.catalogHash` in every reopen path (or call `restoreRun`), derive the run id from the canonical config hash, resume an existing `run_meta` after verifying seed/catalog, key idempotency on `callId` alone, bound `--until-day`.
- Acceptance: positive - a swapped catalog is refused with `CATALOG_PIN_MISMATCH` and a killed attempt resumes from its last snapshot; negative - an unchanged catalog resumes to the same state hash.
- Priority: P1 - reproducibility and provenance integrity.

### K9. Persistence crash-consistency gaps (M3 L5; 8 findings across 1 audit)
- Root cause: The phase commit is the only durability boundary (no per-Night intent journal), replay-resume compares different hash families, the season journal has no torn-line tolerance, atomic writes never fsync the parent directory, WAL checkpoint results are ignored, and transcript/inference rows are not reconciled.
- Modules/files: `runner/session-commit.ts#commitSessionPhase`; `runner/session-snapshot.ts`; `persistence/run-store.ts`; `persistence/atomic-write.ts#writeFileAtomic`; `persistence/archive.ts#checkpointSqlite`; `season/progress.ts`; `cli/commands/replay.ts#runReplayResume`.
- Representative findings: `crash-consistent-wal-replay-probe#MED-1` - no per-Night write-ahead intent journal; `#MED-2` - replay-resume equality compares two hash families and is vacuous by default; `#MED-4` - torn final progress line aborts `--resume`; `#LOW-2` - busy WAL checkpoint archives a tree missing committed rows and verification writes to the DB.
- Fix sketch: document the commit boundary or add `night_pass_intent` rows, compare like-for-like hashes and check every envelope, tolerate a malformed final line, fsync the parent dir, fail on busy checkpoint and split read-only verification, reconcile started inference rows.
- Acceptance: positive - kill between Night passes then reopen yields the same ledger ids and NAV; negative - a malformed interior journal line still fails closed with its line number.
- Priority: P1 - evidence integrity across crashes.

### K10. Module-global mutable state shared across sessions (M1 L3; 4 findings across 1 audit)
- Root cause: Equipment view, legacy grid store, roll-up cache registry and a promise memo are module-level singletons; a second session or catalog overwrites or invalidates the first.
- Modules/files: `engine/machinery-system.ts#activeEquipmentView`; `engine/spatial/grid-tick.ts` (`gridStore`, `lastStats`); `engine/spatial/parallel/rollup-cache.ts#liveCaches`; `runner/scenario-library.ts#lensSeedProfitability`.
- Representative findings: `cross-session-cache-isolation-probe#MED-1` - `activeEquipmentView` shared by every session; `#LOW-1` - legacy global grid store; `#LOW-2` - roll-up cache registry never pruned; `#LOW-3` - lens profitability caches promises forever, including rejections.
- Fix sketch: thread equipment through the tick context or key by catalog hash, require an explicit `GridWorld`, compact/scope roll-up caches, cache fulfilled values only.
- Acceptance: positive - two sessions on different catalogs interleave with their own fuel burn; negative - two sessions on the same catalog hash identically to a single-session run.
- Priority: P1 - silent cross-session contamination.

### K11. Generated tool schemas are untyped and uncurated (M3 L3; 6 findings across 2 audits)
- Root cause: The generator emits `not: null` for most keys, presence-only required clauses, an uncurated token inventory, incomplete bounds/enums, and a duplicate result-code literal; handlers then coerce wrong types to defaults.
- Modules/files: `input-schema-fallbacks.ts#toolArgSchema`, `#ALL_TOOL_ARG_KEYS`; `registry.ts#validationSchemaFor`, `#VALIDATION_ARG_KEYS`; `registry-types.ts#stringArg`, `#numberArg`; `tool-codes.ts#TOOL_RESULT_CODES`.
- Representative findings: `argument-schema-fuzz-farmer#FZ-02` - most generated keys untyped and handlers default wrong types; `#FZ-03` - required alternatives test presence not a usable value; `#FZ-04` - dispatch schema generated from an uncurated inventory; `degenerate-input-and-non-finite-probe#LOW-1` - fractional physical quantities pass the schema and fail only at the invariant guard.
- Fix sketch: generate real types/enums/min/max/maxItems, curate the inventory to handler arguments, make required alternatives non-empty and finite, dedupe codes.
- Acceptance: positive - `{NaN: 1}` and an empty `field_id` are rejected at the boundary with a named path; negative - absent optional keys keep defaults and valid calls are unchanged.
- Priority: P2 - broad hardening; no direct mint demonstrated.

### K12. Phase horizon and clock guards (H1 M2 L1; 4 findings across 2 audits)
- Root cause: Sleep clamping floors at one day and never consults the horizon, `advance_one_day` may appear mid-batch, and the night non-interactive gate runs before the bankruptcy gate.
- Modules/files: `dispatcher.ts#clampSleepToHorizon`, `#invokeBatch`, `#invokeToolCore`; `runner/phase-advance.ts#advanceSleepDays`; `season/attempt.ts`; `runner/invoke-guards.ts`.
- Representative findings: `adversarial-exploit-farmer#F1` - multi-day sleep can overrun the attempt horizon repeatedly; `#F3` - `advance_one_day` may appear mid-batch; `dispatcher-phase-stress-farmer#DSF-06` - night `PHASE_NOT_ALLOWED` precedes the bankruptcy gate; `adversarial-exploit-farmer#F4` - night `dry_run` rejected although the docs say it stays callable.
- Fix sketch: reject sleep when remaining <= 0, normalize `wake_in_days`/`wakeInDays`, check the horizon in every phase, extend the misplaced-call check to `advance_one_day`, move bankruptcy above the night gate.
- Acceptance: positive - at the horizon `end_phase {wake_in_days: 5}` returns `LIMIT_REACHED` and `simulatedDays` stays; negative - a normal 2-day sleep mid-season is unchanged.
- Priority: P1 - attempt-integrity issue with a scoring effect.

### K13. Dry-run contract is inconsistent and shares live context (L2 I1; 3 findings across 3 audits)
- Root cause: Dry-run clones state and args but shares the live invocation context (grid world, roll-up cache, db), is advertised on read-only tools whose schema rejects `dry_run`, and is refused at night although it cannot mutate.
- Modules/files: `tools/dry-run.ts#invokeDryRun`; `registry.ts#toolAcceptsDryRun`, `#exportToolSchemas`; `dispatcher.ts` (dry-run and night gates); `registry/grid.ts`.
- Representative findings: `adversarial-exploit-farmer#F5` - dry run shares, does not clone, the invocation context; `dispatcher-phase-stress-farmer#DSF-09` - same defect; `argument-schema-fuzz-farmer#FZ-07` - dry-run advertised, accepted and dispatched inconsistently.
- Fix sketch: hand previews a frozen/isolated context, derive `acceptsDryRun` from schema plus `readOnly`, allow night `dry_run` for preview-capable tools.
- Acceptance: positive - a dry-run of a grid-writing tool leaves the live checksum unchanged; negative - a real night mutation still returns `PHASE_NOT_ALLOWED`.
- Priority: P2 - latent leak; no current handler exploits it.

### K14. Observability knobs and readouts disagree with persisted state (M3 L6 I1; 10 findings across 6 audits)
- Root cause: Configured observability percentages are validated but not consumed, counts go stale after filtering, and several status tools report projections or farm-wide aggregates under per-object labels.
- Modules/files: `runner/observability.ts#applyObservability`; `engine/run-config.ts#resolveRunConfig`; `registry/operations.ts` (`get_power_status`); `registry/herd-health.ts`; `engine/fsa.ts#fsaPaymentReadout`; `engine/observe-views.ts`.
- Representative findings: `dispatcher-phase-stress-farmer#DSF-01` - observability percentages persisted and validated but never consumed; `#DSF-05` - delayed observability leaves stale counts; `advisory-mirage-farmer#F-L1` - `get_power_status` labels a projection `meteredKwh`; `cold-chain-vaccine-farmer#F3` - farm-wide coverage for a single-herd query.
- Fix sketch: pass `runConfig` values into the transforms, recompute counts after filtering, separate projected from metered figures, use per-herd helpers, share tolerance constants.
- Acceptance: positive - `missingRecordPct: 5` drops about 5% of paged records; negative - `full` observability returns the observation unchanged for the same seed.
- Priority: P2 - misleading evidence; no cash effect.

### K15. Stale documentation and comments (L5; 5 findings across 3 audits)
- Root cause: Lat.md sentences and code comments describe retired symbols, old versions, unnormalized codes and advisory-only kernels that the implementation no longer matches.
- Modules/files: `lat.md/spatial-internals.md`; `lat.md/public-api.md`; `lat.md/tool-domains.md`; `validity/persona-lanes.ts`; `version.ts`.
- Representative findings: `advisory-mirage-farmer#F-L2` - spatial doc says `sprayDepositCell` has no live caller; `#F-L3` - stale horizon comment; `argument-schema-fuzz-farmer#FZ-10` - doc says legacy codes stay unnormalized; `determinism-and-ruleset-equivalence-auditor#D-12-01` - audit premise names symbols that no longer exist.
- Fix sketch: correct each sentence or reference the constant instead of a literal; no behavior change.
- Acceptance: positive - docs match `version.ts` and the live constants; negative - no state hash, archive root or provenance digest changes.
- Priority: P3 - documentation only.

### K16. Workforce spend authority defaults to unlimited (M1 L2 I1; 4 findings across 1 audit)
- Root cause: No spend limit is seeded at hire or delegation, so `withinSpendAuthority` treats absence as unlimited; the chore planner also skips availability checks and slot feedback under-reports the duty reserve.
- Modules/files: `engine/workforce.ts#withinSpendAuthority`, `#setSpendLimit`; `engine/delegation.ts`; `engine/task-assignments.ts#planChore`; `engine/scheduler/capacity.ts#schedulableCrewSlots`.
- Representative findings: `chore-capacity-bypass-farmer#F1` - unset spend limit means unlimited authority; `#F2` - `planChore` does not check injury, illness or time off; `#F3` - duty reserve capped at one slot.
- Fix sketch: seed a finite default limit or treat absent as zero for non-owners, call `workerAvailable` inside `planChore`, derive slots from `crewHoursAfterReserves`.
- Acceptance: positive - an enormous delegated order returns `APPROVAL_REQUIRED`; negative - an owner's explicit limit path is unchanged.
- Priority: P2 - policy gap; current call paths are partly guarded.

### K17. Credit exposure caps are per request and underwriting misses term debt (M3 L1; 4 findings across 1 audit)
- Root cause: Emergency micro draws are capped per draw, credit products per request (the settled item disappears), a default stays terminal after repayment, and underwriting reads only the operating-line counter.
- Modules/files: `engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS`, `#emergencyMicroLoanDrawCents`; `engine/finance.ts#requestEmergencyMicro`, `#issueTermLoan`; `registry/finance-credit.ts#request_credit`; `engine/scoring.ts#bankruptcyReason`.
- Representative findings: `debt-spiral-bankruptcy-farmer#F1` - emergency micro-credit cap per draw, not aggregate; `#F2` - credit cap per request; `#F3` - a default is terminal even if the debt is repaid; `#F4` - underwriting screens total debt from the operating line only.
- Fix sketch: aggregate outstanding balances per product and period with issuance markers, allow curing the named loan (or document terminal semantics), derive total debt from the ledger.
- Acceptance: positive - a second draw or request is refused with remaining headroom; negative - the first draw works and the operating-line available amount is unchanged.
- Priority: P2 - contains an owner decision (cure vs terminal).

### K18. Validity and evidence coverage overclaims (M1 L2 I1; 4 findings across 4 audits)
- Root cause: Executed exploit, persona and metamorphic evidence covers less than the published ids: proxy persona lanes inject a lot value instead of pricing a seam, most exploit ids are not executed, stream isolation has no metamorphic relation, and V1 fairness omits the catalog hash.
- Modules/files: `validity/persona-lanes.ts#personaLotLane`, `#directValueSeamProblems`; `validity/exploits.ts#EXECUTED_EXPLOIT_PROBES`; `validity/gates.ts#evaluateFairness`; `validity/bundles.ts#detectAdapterDrift`.
- Representative findings: `advisory-mirage-farmer#F-M1` - proxy persona lanes manufacture their delta from an injected lot value; `adversarial-exploit-farmer#F8` - executed exploit coverage narrower than the published bot ids; `determinism-and-ruleset-equivalence-auditor#D-12-04` - stream isolation not in metamorphic evidence; `catalog-pin-and-config-provenance-probe#LOW-1` - V1 fairness does not compare the catalog hash.
- Fix sketch: seed proxy lanes from state and assert zero arm difference at equal value, execute every exploit id or relabel, add a stream-isolation relation, add `catalogHash` to fairness evidence.
- Acceptance: positive - a deliberately value-minting double is caught by the executed suite; negative - the current engine probes still hold their margin.
- Priority: P2 - evidence honesty for publication.

### K19. Aid filing identity and visibility (L4; 4 findings across 1 audit)
- Root cause: Re-filing replaces the persisted filing and resets the filed day, filings key on the catalog event id rather than the unique event row, expiry is inclusive only in aid, and the status readout hides a filed loss once the event expires.
- Modules/files: `engine/disaster-aid.ts#recordAidFiling`, `#aidFilingFor`, `#eventCoversLossDay`, `#disasterAidStatus`; `engine/events.ts`.
- Representative findings: `backdated-event-ordering-probe#LOW-1` - re-filing replaces the filing and resets the filed day; `#LOW-2` - filings key on the catalog event id; `#LOW-3` - event expiry inclusive in aid but exclusive elsewhere; `#LOW-4` - status hides a filed loss after expiry.
- Fix sketch: keep the earliest filing day, key on the unique event id, use `expiresAtTick > dayStart`, list filings by loss day.
- Acceptance: positive - a re-file after day 40 keeps the day-5 filed day and the claim stays timely; negative - a first filing is recorded exactly as today.
- Priority: P3 - Low filing hygiene.

### K20. Degenerate numeric guards rely on other functions' invariants (L3; 3 findings across 2 audits)
- Root cause: Zero-acre division, zero-head proportional value and rounded tolerance comparisons have no local guard; they are safe only because a different function happens to produce zero or a small value.
- Modules/files: `crop-completion-harvest.ts#applyHarvestFieldChanges`; `livestock-value.ts#removeHeadAndValue`; `programs.ts#acreageSpotCheck`.
- Representative findings: `degenerate-input-and-non-finite-probe#LOW-2` - zero-acre harvest division has no explicit guard; `#LOW-3` - `removeHeadAndValue` computes the proportional value before the zero-head branch; `acreage-self-attestation-farmer#F-36-5` - acreage spot check can pass just above tolerance after rounding.
- Fix sketch: guard `field.acres > 0`, early-return when `herd.head === 0`, compare the unrounded variance.
- Acceptance: positive - a zero-acre stand returns a finite residue and a zero-head herd loses nothing; negative - normal harvest, prorating and tolerance arithmetic are unchanged.
- Priority: P3 - hardening; all paths fail closed today.

### K21. Bloom-spray breach does not price the booking (M2 L1 I1; 4 findings across 1 audit)
- Root cause: The booking-share settlement never applies `feeFactor` when zero colonies are delivered, the dock additionally requires the field to be flowering at settlement, and an unapplied active spray order counts as a breach.
- Modules/files: `engine/bees.ts`; `engine/apiary-gates.ts#contractBloomSpray`; `engine/state/invariants-livestock.ts`; `engine/apiary-booking-fee.ts`.
- Representative findings: `bloom-spray-pollination-farmer#F2` - bloom-spray breach does not change the booking payable; `#F3` - dock needs the field flowering at settlement; `#F4` - unapplied active spray order counts as a breach.
- Fix sketch: decide the penalty, apply `feeFactor` to the booking branch with the invariant updated, price from the recorded spray-in-window, require an applied pass for active orders.
- Acceptance: positive - a breach docks the booking fee once; negative - a clean booking pays exactly the documented share.
- Priority: P2 - needs an owner decision on the penalty.

### K22. Program document markers self-attest (M2; 2 findings across 1 audit)
- Root cause: `close_program_documents` writes a marker for any non-blank program id, the FSA gate accepts a crop-suffixed marker, and the proof-of-loss guard recognizes only one of the two spellings the consumer accepts.
- Modules/files: `engine/programs.ts#fsaDocumentClosureReady`; `registry/programs.ts#programsToolEntries`; `engine/insurance-engine.ts#proofOfLossCrop`, `#claimDocumentsFiledForCrop`.
- Representative findings: `acreage-self-attestation-farmer#F-36-1` - crop-suffixed closure marker satisfies the FSA document gate; `#F-36-2` - legacy reversed proof-of-loss form bypasses the event guard.
- Fix sketch: accept only a closed set of program ids with validated crop keys, namespace custom markers so they never satisfy FSA, and share one proof-of-loss parser between guard and consumer.
- Acceptance: positive - `anything:corn` leaves payment withheld with `FSA_DOCUMENTS_INCOMPLETE`; negative - canonical `arc_plc` and `proof_of_loss:corn` still close and pay with real documents.
- Priority: P2 - Medium gate bypass.

### K23. Sale pricing double-applies standing and NAV trusts booked value (M1 L2; 3 findings across 1 audit)
- Root cause: The elevator path applies reputation twice (inside `settledLotPriceCents` and again via `applyReputationTermsToSettlement`), NAV sums uncapped `lot.valueCents`, and finished flower goods skip the book-vs-quote cap.
- Modules/files: `registry/logistics.ts#settle_elevator`; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/elevator.ts#applyReputationTermsToSettlement`; `engine/scoring.ts#collectRawSums`.
- Representative findings: `booked-value-inflation-farmer#F2` - elevator applies standing twice; `#F3` - NAV trusts booked lot value uncapped; `#F4` - finished flower goods skip the booked-value cap by design.
- Fix sketch: keep one standing application in the elevator path, clamp or assert NAV lot values, add a regression that caller `valueCents` cannot re-enter the flower branch.
- Acceptance: positive - neutral standing prices identically at spot, direct and elevator; negative - standing 100 never exceeds the 1.05x single-multiplier ceiling.
- Priority: P2 - price distortion, bounded.

## Cross-cutting root causes
- Raw argument spellings consumed before normalization - K6 (strike key, handler reads, provider schema), K8 (idempotency key), K12 (`wake_in_days`), K13 (dry-run args).
- Caller input treated as authority - K2, K11, K14, K22, K23.
- Per-key caps/dedupes instead of one aggregate ledger - K1, K3, K5, K17, K19.
- Snapshots and pins do not cover the full authoritative state - K7, K8, K9, K10.
- Evidence claims more coverage than the executed checks provide - K14, K15, K18.

## Backlog overlap hints
- Contractor/work-order capacity - likely overlaps CORE_BACKLOG modules: machinery, work-orders, contractors, labour.
- Disaster aid and insurance - likely overlaps CORE_BACKLOG modules: programs, insurance, finance, events.
- Persistence/replay/resume - likely overlaps CORE_BACKLOG modules: persistence, runner, season, cli.
- Tool schema and aliases - likely overlaps CORE_BACKLOG modules: tools-registry, dispatcher, validation.
- Bees/CRP/ecosystem/credit - likely overlaps CORE_BACKLOG modules: livestock, apiary, programs, ecosystem, finance, credit.
- Session globals and spatial caches - likely overlaps CORE_BACKLOG modules: spatial, engine-facade, machinery.
- Workforce - likely overlaps CORE_BACKLOG modules: labour, scheduler, delegation.

## Context notes
- Richest audits: contractor-only-capacity-guard-farmer (9 findings, 2 High), crash-consistent-wal-replay-probe (9), dispatcher-phase-stress-farmer (10).
- Ambiguous severities counted at the higher bucket: `adversarial-exploit-farmer#F4` (labelled LOW/MEDIUM - counted Medium) and `booked-value-inflation-farmer#F1` (labelled MEDIUM-HIGH - counted High). No audit declared a Critical.
- All findings in this chunk are source-verified; none was runtime-probed. `advisory-mirage-farmer#F-M1` is also committed-artifact.
- Duplicate defects across audits: strike-key alias bypass (`adversarial-exploit-farmer#F2` = `dispatcher-phase-stress-farmer#DSF-02`), dry-run context sharing (`adversarial-exploit-farmer#F5` = `dispatcher-phase-stress-farmer#DSF-09`), aid/indemnity reconciliation (`disaster-double-recovery-farmer#F-38-1` covers `backdated-event-ordering-probe#MED-2`), and `createRun` non-idempotency (cross-referenced between the catalog probe and `crash-consistent-wal-replay-probe#MED-3`).
- `bloom-spray-pollination-farmer#F5` (hive credit ignores population/queen status) cites `hive-multiplier-farmer#F3`, which is outside this chunk (C44); fix together.
- Owner decisions needed: bloom-spray penalty (K21), default cure vs terminal bankruptcy (K17), default spend limit (K16), contractor service scope (K3), CRP vs ecosystem credit policy (K5).
- Audits also list notes explicitly excluded from their counts (backdated, catalog, degenerate, disaster); those are not in the totals here.
- No audit in this chunk marks a prior claim as resolved; the determinism auditor's D-12-01 is a stale-premise finding rather than a code defect.
