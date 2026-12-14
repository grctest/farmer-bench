# Digest C27 - integrity-state
Scope: 15 audits (agent-extra-readiness/integrity). Severity totals: C0 H4 M22 L49 I0.
Audits digested: at-most-once-settlement, bankruptcy-terminal-freeze, canonical-replay-farmer, catalog-reference-ban-farmer, closed-period-ledger-integrity, collateral-lien-sale-guard, concurrent-rollback-snapshot-farmer, failfast-invariant-farmer, id-uniqueness, ledger-cash-reconciliation-farmer, postcommit-immutability-farmer, safe-integer-quantity-farmer, schema-version-migration-gate, snapshot-watermark-farmer, year-boundary-carryover

## Clusters
### K1. Closed-period close is a no-op seal (H1 L2; 3 findings across 1 audit)
- Root cause: `close_period` persists `{ ...ledger, closed: false }` after `closePeriod` returns a sealed ledger, so the closed flag never survives the tool call; only the `period_closed` marker prevents a second close, and the balance-sheet readout derives `closed` from the cleared boolean.
- Modules/files: `finance-tax.ts#close_period`, `#get_balance_sheet`; `engine/ledger.ts#closePeriod`, `#postLedgerEntry`.
- Representative findings: `closed-period-ledger-integrity#LED-01` - close_period reopens the ledger immediately; `closed-period-ledger-integrity#LED-02` - get_balance_sheet reports closed:false; `closed-period-ledger-integrity#LED-05` - no tool-level post-close test.
- Fix sketch: keep a `closedAtTick` watermark, have `postLedgerEntry` reject at/below it, stop clearing `closed`, report close from marker/watermark, add a dispatcher-level post-close test.
- Acceptance: positive - a posting at the closed tick is rejected (or lands in a new period above the watermark); negative - a later-tick posting succeeds, Night settlement continues, ledger unit/property tests stay green.
- Priority: P0 - High; contradicts the documented freeze guarantee and strands post-close income/expense.

### K2. Bankruptcy terminal gate lets paid tools mutate state and hides the reason (H1 M1 L2; 4 findings across 1 audit)
- Root cause: `isTerminatedCallBlocked` is name-prefix based (`get_` allowed) instead of using the resolved tool's `readOnly`; `availableTools` returns `[]` after bankruptcy so the only reason-publishing view cannot be called; guard ordering and finance readouts do not surface the reason.
- Modules/files: `runner/invoke-guards.ts#isTerminatedCallBlocked`; `runner/dispatcher.ts#availableTools`, `#invokeToolCore`; `tools/registry/info-advice.ts#get_advice`; `tools/registry/finance.ts#get_insolvency_status`, `#get_credit_status`, `#get_lender_status`.
- Representative findings: `bankruptcy-terminal-freeze#BF-01` - paid get_ mutation not blocked; `bankruptcy-terminal-freeze#BF-03` - terminal reason hidden; `bankruptcy-terminal-freeze#BF-04` - guard precedence doc mismatch; `bankruptcy-terminal-freeze#BF-05` - credit/lender views silent.
- Fix sketch: pass the resolved `ToolDefinition` into the predicate and use `isReadOnlyTool`; return permitted terminal tools instead of `[]`; test `isBankrupt` explicitly; add `bankruptcyReason`/`insolvent` to observation and credit/lender payloads; fix or align the documented precedence.
- Acceptance: positive - bankrupt `get_advice` returns `BANKRUPT` with state unchanged, and `get_insolvency_status` is callable and reports the reason; negative - solvent paid advice still posts, `get_observation`/`reflect` stay callable.
- Priority: P0 - High; a bankrupt agent can still move cash and terminal NAV.

### K3. Org-hierarchy invariant validates a healed chart, not persisted manager links (H1; 1 finding across 1 audit)
- Root cause: `managerFor` rewrites absent, self-referential or non-supervising `managerId` to `W-owner` before `assertOrgHierarchy` checks, so unknown managers, non-foremen, self-management and raw over-span are never rejected.
- Modules/files: `engine/delegation.ts#managerFor`, `#orgChart`, `#assertOrgHierarchy`; `engine/state/invariants-extra.ts#assertDelegationState`.
- Representative findings: `failfast-invariant-farmer#F-01` - invariant never checks the persisted manager link.
- Fix sketch: add a raw-seam pass over `workerSeams[].managerId` before healing (exists among employed workers or owner, foreman unless owner, not self, raw span), keep the healed chart for display/dispatch.
- Acceptance: positive - `W-999` manager, self-managed foreman, hand under a non-foreman and six raw reports each throw; negative - flat owner crew and a valid foreman with five reports pass.
- Priority: P0 - High; the documented invariant guarantee is not enforced.

### K4. Fractional lot quantities are written by post-harvest and inventory consumers (H1 M2 L1; 4 findings across 1 audit)
- Root cause: kg-to-lot-unit conversions and rate×acres products are stored unrounded while the hub requires a safe-integer `inventory.quantity`; the shared consumer checks finite-positive only, and `lotQuantityKg` accepts fractional kg.
- Modules/files: `engine/postharvest.ts#kgToLotUnit`, `#lotQuantityKg`, `#processHarvestLot`; `engine/crop-operations.ts#consumeFertilizerInventory`; `engine/storage-logistics.ts#consumeInventoryQuantity`; `core/money.ts#assertNonNegativeInteger`.
- Representative findings: `safe-integer-quantity-farmer#S-01` - process_harvest_lot always trips the hub; `safe-integer-quantity-farmer#S-02` - unrounded fertilizer remainder; `safe-integer-quantity-farmer#S-03` - shared consumers accept non-integers; `safe-integer-quantity-farmer#S-05` - fractional kg lot.
- Fix sketch: round once at the storage boundary (`toScaledInteger`) and recompute kg from rounded units; assert non-negative safe integer on every inventory write; use the same rounded number for reservation, consumption and the compliance view.
- Acceptance: positive - every unit and non-multiple quantity processes with integer graded/raw lots summing to the input; negative - whole-number applications and existing settlement paths unchanged.
- Priority: P0 - High; a legal, exposed tool cannot commit.

### K5. Ledger invariant is weaker than the ledger writer and never reconciles accounts to the journal (M2 L2; 4 findings across 3 audits)
- Root cause: `assertLedgerBalanced` checks only global and per-posting debit/credit sums; it does not re-apply entry rules, recompute account rows from postings, or reject duplicate `onceKey`s; the once-key short-circuit hides the closed check and `closePeriod` can seal an unbalanced ledger.
- Modules/files: `engine/ledger.ts#assertLedgerBalanced`, `#validateEntries`, `#postLedgerEntry`, `#closePeriod`; `engine/state/invariants.ts#assertLedger`.
- Representative findings: `failfast-invariant-farmer#F-02`; `ledger-cash-reconciliation-farmer#L-01`; `closed-period-ledger-integrity#LED-03`; `closed-period-ledger-integrity#LED-04`.
- Fix sketch: export `validateEntries` as `validatePostingEntries` and run it per posting; recompute per-account totals from `postings`; require unique non-empty `onceKey`s; move the closed check before the once-key check; assert balance at `closePeriod` entry.
- Acceptance: positive - forged account row, repeated/unknown account, negative amount, duplicate onceKey and unbalanced close each throw; negative - writer-produced open and closed ledgers pass.
- Priority: P1 - Medium; the tamper path feeds cash parity and NAV (restore compatibility needs a migrate-vs-grandfather decision).

### K6. Finance aggregates are not reconciled to ledger accounts (M2; 2 findings across 2 audits)
- Root cause: only `term_loan` is compared with `finance.termLoans`; `operatingLineCents` is never compared with the `operating_loan` account and `debtCents` with nothing, while tax and micro-interest fields are unvalidated.
- Modules/files: `engine/state/invariants.ts#assertFinance`, `#assertLedger`; `engine/state/finance-state.ts#FinanceState`.
- Representative findings: `failfast-invariant-farmer#F-03`; `ledger-cash-reconciliation-farmer#L-02`.
- Fix sketch: require `operating_loan` balance === `operatingLineCents` and `debtCents` === operating line + Σ term loans; bound optional tax/micro-interest fields as safe integers within the current day.
- Acceptance: positive - operating-line/account mismatch, debt mismatch and future `microInterestChargedThroughDay` throw; negative - opening state and post-borrow state pass.
- Priority: P1 - corrupted aggregates silently move the credit ceiling.

### K7. Id allocators recycle ids from live collections (M4; 4 findings across 1 audit)
- Root cause: `nextMachineId`/`nextFieldId` use highest live id + 1 and many mints use `array.length + 1`; a sale or settlement frees the highest suffix so the id is re-minted while terminal records still reference the old one; the hub sweep is per-list only and misses global namespaces.
- Modules/files: `tools/registry/machinery.ts#nextMachineId`, `#findEquipmentLoan`; `tools/registry/land-auctions.ts#nextFieldId`; `tools/registry/leases.ts#nextFieldId`; `tools/registry/markets.ts` (SCHED mint); `core/ids.ts#ID_PREFIXES`; `engine/state/invariants.ts#assertUniqueIds`.
- Representative findings: `id-uniqueness#I-01` - machine id reuse aliases the old loan; `id-uniqueness#I-02` - field id reuse; `id-uniqueness#I-03` - length+1 collisions; `id-uniqueness#I-04` - hub sweep incomplete.
- Fix sketch: persist per-prefix high-water sequences and allocate with `nextSequenceAfter`; resolve/clear stale references on sale; store the exact loan id on the machine; add a cross-collection uniqueness pass (excluding field-scoped zone ids).
- Acceptance: positive - sell the highest machine, re-buy, `cancel_order` cannot reverse the old loan, and a terminal order's machine id does not resolve to a new machine; negative - normal acquisition ordering unchanged.
- Priority: P1 - a stale prefix match can credit cash.

### K8. Hub validators are shape-only: NaN passes, fields are unbounded, sweeps are partial (M3 L1; 4 findings across 2 audits)
- Root cause: comparison-only range checks are false for `NaN`; work-order and coverage validators do not resolve references or bound fields; the money/quantity sweep is a hand-maintained allowlist.
- Modules/files: `engine/state/invariants-livestock.ts#assertPredationState`, `#assertPoultryState`; `engine/state/invariants-extra.ts` (listed sites); `engine/state/invariants.ts#assertWorkOrders`, `#assertNonNegative`; `engine/scheduler/work-orders.ts#assertCoverageInvariants`.
- Representative findings: `failfast-invariant-farmer#F-05` - NaN/Infinity accepted; `failfast-invariant-farmer#F-04` - work-order dangling/unbounded fields; `failfast-invariant-farmer#F-11` - coverage cross-checks missing; `safe-integer-quantity-farmer#S-04` - partial money/quantity allowlist.
- Fix sketch: finite-aware predicates everywhere; resolve field/machine/operator ids and enforce the status-binding table; bound ticks, days, distances, `cellM` and zone keys; derive the money sweep from a registry.
- Acceptance: positive - NaN, dangling refs, `remaining > total` and doneAcres mismatch each throw; negative - opening state and valid orders pass.
- Priority: P1 - the hub is the last line of defense for persisted state.

### K9. Per-call commit and facade writers skip catalog-reference and hub guards (L5; 5 findings across 2 audits)
- Root cause: the per-call commit path runs only `assertStateInvariants`, so catalog-aliased handler state commits until the next phase; `applyFieldZones` returns a mutated run with no guard; the fingerprint backstop only detects >=3-key string-id rows.
- Modules/files: `runner/dispatcher.ts#invokeToolCore` (1538-1554); `engine/facade.ts#applyFieldZones`; `engine/state/catalog-reference.ts#rowFingerprint`, `#isCatalogObject`.
- Representative findings: `catalog-reference-ban-farmer#CAT-02`; `catalog-reference-ban-farmer#CAT-03`; `catalog-reference-ban-farmer#CAT-04`; `failfast-invariant-farmer#F-09`; `failfast-invariant-farmer#F-10`.
- Fix sketch: call `assertNoCatalogReferences` (or `detachCatalogReferences`) beside the invariant check at commit; guard `applyFieldZones`; index catalog rows by canonical content hash as well as shape.
- Acceptance: positive - a stub handler returning a catalog leaf is rejected and nothing commits; negative - structurally cloned values and ordinary tool calls succeed.
- Priority: P1 - boundary-consistency gap, not corruption (the catalog is frozen).

### K10. Replay/resume builds a session without checking the run's catalog hash (M1; 1 finding across 1 audit)
- Root cause: `createSession` never reads `run.catalogHash` while `restoreRun` does; replay bypasses `restoreRun`, so a catalog edit silently changes id resolution for a stored run.
- Modules/files: `runner/dispatcher.ts#createSession`; `cli/commands/replay.ts#runReplayResume`; `engine/facade.ts#restoreRun`.
- Representative findings: `catalog-reference-ban-farmer#CAT-01` - replay resume ignores the catalog hash.
- Fix sketch: compare `run.catalogHash` with the loaded bundle in `createSession` (single place) and throw a catalog-hash error; add a replay-resume regression.
- Acceptance: positive - resume refuses after a catalog edit; negative - unchanged catalog replays to the same state hash.
- Priority: P1 - weakens the run-to-catalog binding on a supported path.

### K11. NAV basis and frame attribution diverge across snapshot, scoring and replay (M2 L1; 3 findings across 2 audits)
- Root cause: snapshot/status NAV uses the holding basis and omits the NPC capacity adjustment scoring applies; replay diff always uses holding NAV for bankrupt terminal frames and carries no basis label; tool calls at a shared tick appear in two adjacent intervals.
- Modules/files: `engine/facade.ts#computeNavSnapshot`; `engine/scoring.ts#scoreFarmRun`, `#npcCapacityNavAdjustmentCents`; `runner/replay-cursor.ts#diffFrames`, `#diffFramesWithToolCalls`.
- Representative findings: `bankruptcy-terminal-freeze#BF-02`; `canonical-replay-farmer#CR-01`; `canonical-replay-farmer#CR-06`.
- Fix sketch: one NAV fold for snapshot/scoring/replay (forced basis when bankrupt), add `navBasis` to `FrameDiff`, attribute tool calls to the interval ending at their tick.
- Acceptance: positive - snapshot NAV equals score terminal NAV and a bankrupt frame reports a forced-basis delta; negative - solvent frames keep current holding deltas bit-for-bit.
- Priority: P1 - agent-visible NAV disagrees with scored NAV by up to 20 bps.

### K12. Settlement marker, quote and notice id diverge across payment paths (L3; 3 findings across 1 audit)
- Root cause: explicit settlement writes only the note while Night paths write typed fields; the guard accepts either; enterprise status still values settled records; two Night passes price from different sources with different notice ids.
- Modules/files: `tools/registry/advanced-systems.ts#settle_ecosystem_credits`; `engine/ecosystem-markets.ts#ecosystemCreditsSettled`, `#ecosystemNavCents`; `engine/financial-lifecycle.ts`.
- Representative findings: `at-most-once-settlement#E-01`; `at-most-once-settlement#E-02`; `at-most-once-settlement#E-03`.
- Fix sketch: stamp both marker forms (or one documented marker), add a ledger `onceKey` `ecosystem:<recordId>`, filter settled records in status NAV, use one settlement owner with one pricing helper and one notice id.
- Acceptance: positive - explicit settle then both Night passes yields exactly one posting and one marker; negative - a normal settle path is unchanged.
- Priority: P1 - Low today, but the marker split is one edit from double payment.

### K13. Collateral/pledge model is only partially wired to sale outlets and covenants (M2 L4; 6 findings across 1 audit)
- Root cause: `sell_product` checks the lien against the product id instead of the lot id; pledgeable collateral is narrower than both the description and the borrowing base; the collateral-sale covenant is armed by a refused attempt; `LIEN_LOCK_MODE` understates the mechanism; the capex covenant sees only machinery; covenant pricing starts at day 306.
- Modules/files: `tools/registry/markets.ts#sell_product`; `engine/lender.ts#lienSaleGuard`, `#resolveCollateralValueCents`, `#checkLenderCovenants`; `tools/registry/finance-credit.ts#pledge_collateral`; `engine/transaction-friction.ts#LIEN_LOCK_MODE`; `engine/credit.ts#withCovenantCapex`.
- Representative findings: `collateral-lien-sale-guard#CL-01`; `collateral-lien-sale-guard#CL-02`; `collateral-lien-sale-guard#CL-03`; `collateral-lien-sale-guard#CL-05`.
- Fix sketch: resolve consumed lots before settling and guard each lot id; make pledge scope and description agree; arm the covenant on completed unconsented sales; feed capex from all capital paths; run the check in the review window or publish `nextPricedCheckDay`; update the lien-lock readout.
- Acceptance: positive - a pledged honey lot is refused, then sellable after payoff+release, and a structure purchase breaches the cap; negative - unpledged sales and machine pledges behave as today.
- Priority: P1 - CL-01 lets pledged collateral be sold.

### K14. Migration and legacy-data gates accept unverified state (M3 L4; 7 findings across 2 audits)
- Root cause: `MIGRATIONS` has no version-contiguity assertion and the version comes from fields; legacy backfills hash shape-accepted state without invariants; v10 adds `row_hash` without backfill so NULL rows stay unverified; migration tests skip v3 and v5-9; the raw `db` handle bypasses the gate; WAL pragmas run before the future-version check.
- Modules/files: `persistence/migrations.ts#MIGRATIONS`; `persistence/run-store.ts#migrate`, `#backfillStateHashes`, `#backfillOpeningStates`, `#openRunStore`, `#RunStore.db`; `persistence/snapshot-storage.ts#parseHashedRow`.
- Representative findings: `schema-version-migration-gate#SVM-01`; `schema-version-migration-gate#SVM-02`; `schema-version-migration-gate#SVM-03`; `postcommit-immutability-farmer#P-02`.
- Fix sketch: assert versions `1..N` at load and `index + 1` in migrate; validate backfilled rows and abort on failure; add a v11 row_hash backfill then treat NULL as mismatch; parameterize legacy tests; keep `db` internal; precheck the version before pragmas.
- Acceptance: positive - a v9 store migrates and every ledger/event row verifies on read; negative - a tampered v4 store fails migration and leaves `user_version` at 4.
- Priority: P1 - tamper evidence is the purpose of the schema.

### K15. Day-phase ticks bypass validation; summary tier and notice dedup are env-gated (L3; 3 findings across 3 audits)
- Root cause: only the Night-close tick runs the full hub; `assertSummaryInvariants` is behind `FARMBENCH_VALIDATE_SUMMARY`, so dawn/morning/afternoon/evening mutations (and the notice stable-id reemission check) are unchecked until Night.
- Modules/files: `engine/tick.ts#runTick`, `FARMBENCH_VALIDATE_SUMMARY`; `engine/facade.ts#endPhase`; `engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission`.
- Representative findings: `failfast-invariant-farmer#F-06`; `ledger-cash-reconciliation-farmer#L-03`; `id-uniqueness#I-05`.
- Fix sketch: call `assertSummaryInvariants` unconditionally on every tick, keep the full hub at Night close and `validateAlways`; document `validate: false` as benchmark-only.
- Acceptance: positive - a day tick corrupting cash/ledger equality is rejected immediately; negative - normal ticks and the tick-bench path pass.
- Priority: P2 - narrower detection window, not a correctness hole at commit.

### K16. Canonical authority is duplicated and manifest bytes are not reproducible (L5; 5 findings across 2 audits)
- Root cause: `canonicalHashCached` has no production caller despite a doc claim; `envelopeStateHash` re-implements the canonical formula; manifest `createdAt` breaks byte reproducibility; the domain-validity branch is not isolated by a test; the canonical envelope codec has no boundary caller.
- Modules/files: `core/canonical.ts#canonicalHashCached`; `runner/dispatcher.ts#envelopeStateHash`; `persistence/run-manifest.ts#writeRunManifest`, `#RunManifest`.
- Representative findings: `canonical-replay-farmer#CR-02`; `canonical-replay-farmer#CR-03`; `canonical-replay-farmer#CR-04`; `failfast-invariant-farmer#F-07`.
- Fix sketch: one hash entry point (wire or delete the cached helper), derive `createdAt` from the run clock, add an invariant-reason test, annotate or wire the envelope codec.
- Acceptance: positive - writing the manifest twice yields identical bytes and `envelopeStateHash === canonicalHash`; negative - existing manifests with wall-clock `createdAt` still verify.
- Priority: P2 - reproducibility and drift risk, no live misbehavior.

### K17. Snapshot rollback and persistence cursor contracts are incomplete (L8; 8 findings across 2 audits)
- Root cause: the session snapshot stores `run` by reference (immutability precondition undocumented) and restores the transcript by length (padding after a mid-batch trim); `harnessErrors` retention is undocumented and cache telemetry is not restored; the semaphore is misnamed as the ordering authority; watermarks are unobservable, the count cursor does not verify its prefix, and transcript append is not idempotent on a crash-retry.
- Modules/files: `runner/session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable`; `runner/session-commit.ts#commitSessionPhase`; `persistence/snapshot-storage.ts#readWatermarks`, `#persistLedgerAndEvents`; `persistence/run-store.ts#appendTranscriptEntriesImpl`.
- Representative findings: `concurrent-rollback-snapshot-farmer#CR-01`; `concurrent-rollback-snapshot-farmer#CR-02`; `snapshot-watermark-farmer#W-01`; `snapshot-watermark-farmer#W-03`.
- Fix sketch: document or freeze the immutability precondition; snapshot transcript entries or clamp; document retained seams; restore cache counters; persist a transcript watermark and last-row hash with the append watermark.
- Acceptance: positive - committing the same slice twice yields one set of entries and a changed prefix row is caught at commit; negative - normal rollback and commit unchanged.
- Priority: P2 - latent preconditions and crash-window duplication, no live leak found.

### K18. Year-boundary aging relies on fields legacy orders may lack (L3; 3 findings across 1 audit)
- Root cause: `pausedDays` falls back to `currentDay - pausedDay` when `pausedYearIndex` is absent, clamping negative to 0 across day 365; the yesterday-pause alert uses the same fallback; a one-year attempt can barely cross the boundary for probes.
- Modules/files: `engine/scheduler/carry-over.ts#pausedDays`; `engine/observe-alerts.ts` (394-399); `runner/dispatcher.ts#clampSleepToHorizon`.
- Representative findings: `year-boundary-carryover#Y-01`; `year-boundary-carryover#Y-03`; `year-boundary-carryover#Y-02`.
- Fix sketch: migrate or reject paused orders without `pausedYearIndex` on restore, require `currentYearIndex` in aging helpers, reuse `pausedDays` in the alert; run boundary probes in a multi-year or horizon-free session.
- Acceptance: positive - a day-363 pause in year 1 reports at least 2 paused days and is not "yesterday" on day 10 of year 2; negative - same-year pauses unchanged.
- Priority: P2 - legacy/restored state only; `Y-02` is a probe-reachability limit, not a carryover bug.

### K19. Fault attribution and hash trust at the persistence boundary (L3; 3 findings across 2 audits)
- Root cause: post-commit change throws an untyped `Error` without the run id; corrupt handler state is reported as agent `VALIDATION_ERROR` with no harness fault; row hashes are unkeyed and stored beside the data, and replay convergence is documented without the identical-replay qualifier.
- Modules/files: `persistence/snapshot-storage.ts#persistLedgerAndEvents`; `persistence/run-store.ts#truncateRunAfter`; `runner/dispatcher.ts` (1538-1554); `tools/tool-codes.ts#classifyToolError`.
- Representative findings: `postcommit-immutability-farmer#P-01`; `postcommit-immutability-farmer#P-03`; `failfast-invariant-farmer#F-08`.
- Fix sketch: throw a typed `HarnessError`/`PersistedDataError` with run and entity ids; record `harnessFaultFrom` on post-handler invariant failures; document identical replay and externally anchor the archive root.
- Acceptance: positive - corrupt handler state yields one harness fault and commits nothing; negative - malformed arguments still yield `VALIDATION_ERROR` with no harness fault.
- Priority: P2 - evidence quality and adversarial tamper posture.

### K20. Cash update and deferred-pay documentation patterns (L2; 2 findings across 1 audit)
- Root cause: three call sites update cash arithmetically and are safe only because they pass no `onceKey`; deferred-pay settlement runs in the evening phase while the docs describe Night.
- Modules/files: `engine/markets.ts` (1049-1050, 1067-1108); `engine/crop-operations.ts` (1291); `engine/water-rights.ts` (2032); `engine/marketing-contracts.ts` (840-841, 853-894).
- Representative findings: `ledger-cash-reconciliation-farmer#L-05`; `ledger-cash-reconciliation-farmer#L-04`.
- Fix sketch: read `accountBalanceCents(ledger, 'cash')` after every posting and reserve arithmetic updates for non-cash fields; move the pass into the Night composer or document the evening phase.
- Acceptance: positive - posting with a pre-existing onceKey leaves `cashCents` unchanged; negative - the normal sale path is unchanged.
- Priority: P2 - one edit away from a silent desync.

## Cross-cutting root causes
- Invariant hub trusts shape and never cross-checks derived aggregates (accounts vs journal, finance vs ledger, uniqueness, bounds) - K5, K6, K8, K7, K15.
- Guards sit at the wrong boundary: phase/Night instead of commit, product id instead of lot id, live heap instead of persisted sequence - K2, K7, K9, K13.
- Duplicated authorities for canonical hash, NAV basis, settlement pricing and notice ids - K11, K12, K16.
- Legacy or restored data is accepted without the verification new writes receive - K14, K17, K18, K2 (BF-03).
- Integer discipline is enforced at the hub but not at the storage/write boundary - K4, K8.
- Tool-level and migration-level test gaps let regressions survive a green suite - K1, K14, K16.

## Backlog overlap hints
- Finance/ledger/period close - likely overlaps CORE_BACKLOG modules: finance, scoring.
- Collateral, liens, covenants - likely overlaps CORE_BACKLOG modules: finance, leases, insurance.
- Id allocation and stale references - likely overlaps CORE_BACKLOG modules: machinery, leases.
- Fractional quantities and inventory consumers - likely overlaps CORE_BACKLOG modules: storage-logistics, value-added-processing, markets.
- Bankruptcy terminal state and NAV - likely overlaps CORE_BACKLOG modules: observe, scoring, competitor-arena.
- Ecosystem settlement - likely overlaps CORE_BACKLOG modules: market-system, markets.
- Year-boundary scheduler state - likely overlaps CORE_BACKLOG modules: automation.
- Persistence, replay and catalog binding - no strong CORE_BACKLOG module match; only facade appears (1 item).

## Context notes
- All 15 audits are re-runs of current source; every finding is source-verified (file:line plus caller chain) and none was runtime-probed. Treat all as static-analysis evidence, not reproduced failures.
- Richest audits: failfast-invariant-farmer (11 findings), collateral-lien-sale-guard, canonical-replay-farmer and schema-version-migration-gate (6 each), closed-period-ledger-integrity, id-uniqueness, ledger-cash-reconciliation-farmer, safe-integer-quantity-farmer (5 each).
- Owner decisions needed: LED-01 soft-close vs true seal; L-01/F-02 restore compatibility for a stricter ledger invariant (migrate vs grandfather old snapshots); CL-02 pledge description vs capability; Y-02 multi-year probe configuration.
- Audit consistency: no audit reports a prior finding as resolved; each lists "confirmed good" items that must not be re-reported. CL-01 and CL-03 together show the guard misses the product-lot path while the covenant fires on refused attempts.
- Severity note: the four Highs (LED-01, BF-01, F-01, S-01) are the only findings that both violate a documented guarantee and have a live caller path; the 22 Mediums are mostly missing cross-checks on persisted state.
