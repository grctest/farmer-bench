# Core plan 14 - Integrity, state and persistence

> **Bundle:** digest C27 - 15 integrity audits (invariants, ledger, id uniqueness, integer quantities, bankruptcy freeze, closed periods, migrations, replay, snapshots, year-boundary carryover, collateral sale guard).
> **Evidence:** 82 findings - C0 H4 M22 L49. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/01-settlement-and-credit.md`, plans 06 (finance), 13 (validity), 15 (operations clock).
> **CORE_BACKLOG modules in scope:** finance, scoring, observe, leases, insurance, machinery, storage-logistics, value-added-processing, markets, automation, facade.

## 1. Why this bundle

The integrity audits test the guarantees that everything else assumes: the
ledger balances and reconciles, a closed period stays closed, a bankrupt session
cannot mutate, ids are unique, inventory quantities are safe integers, and a
snapshot restores what it claims. Four Highs violate a documented guarantee with a
live caller path - these are the first fixes. The rest are missing cross-checks on
persisted state, which is exactly what the invariant hub exists to provide.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| Integrity | 15 | H4 M22 L49 | failfast-invariant (11), collateral-lien-sale-guard / canonical-replay / schema-version-migration-gate (6 each) |

## 3. Shared root causes

1. **The invariant hub trusts shape** and never cross-checks derived aggregates (accounts vs journal, finance vs ledger, uniqueness, bounds).
2. **Guards sit at the wrong boundary** - phase/Night instead of commit, product id instead of lot id, live heap instead of persisted sequence.
3. **Duplicated authorities** for canonical hash, NAV basis, settlement pricing and notice ids.
4. **Legacy or restored data accepted without verification.**
5. **Integer discipline enforced at the hub but not at the write boundary.**
6. **Tool- and migration-level test gaps** let regressions survive a green suite.

## 4. Work packages

### WP-Q01 Closed-period seal with a watermark (P0)
- **Problem:** `close_period` persists `{...ledger, closed: false}` after `closePeriod` returns a sealed ledger, so the closed flag never survives; only the `period_closed` marker prevents a second close, and the balance-sheet readout derives `closed` from the cleared boolean.
- **Evidence:** `integrity/closed-period-ledger-integrity#LED-01`, `#LED-02`, `#LED-05`.
- **Files:** `finance-tax.ts#close_period`, `#get_balance_sheet`, `engine/ledger.ts#closePeriod`, `#postLedgerEntry`.
- **Change:** Keep a `closedAtTick` watermark and have `postLedgerEntry` reject at/below it; stop clearing `closed`; report close from marker/watermark; add a dispatcher-level post-close test.
- **Acceptance:** a posting at the closed tick is rejected (or lands in a new period above the watermark) while a later-tick posting succeeds; Night settlement continues; ledger unit/property tests stay green.

### WP-Q02 Bankruptcy terminal gate by resolved readOnly, with a reason (P0)
- **Problem:** `isTerminatedCallBlocked` is name-prefix based (`get_` allowed) instead of using the resolved tool's `readOnly`, so a paid `get_advice` mutates cash after bankruptcy; `availableTools` returns `[]` after bankruptcy so the only reason-publishing view cannot be called.
- **Evidence:** `integrity/bankruptcy-terminal-freeze#BF-01`, `#BF-03`, `#BF-04`, `#BF-05`.
- **Files:** `runner/invoke-guards.ts#isTerminatedCallBlocked`, `runner/dispatcher.ts#availableTools`, `#invokeToolCore`, `tools/registry/info-advice.ts#get_advice`, `tools/registry/finance.ts#get_insolvency_status`, `#get_credit_status`, `#get_lender_status`.
- **Change:** Pass the resolved `ToolDefinition` into the predicate and use `isReadOnlyTool`; return permitted terminal tools instead of `[]`; test `isBankrupt` explicitly; add `bankruptcyReason`/`insolvent` to observation and credit/lender payloads; fix the documented precedence.
- **Acceptance:** a bankrupt `get_advice` returns `BANKRUPT` with state unchanged, and `get_insolvency_status` is callable and reports the reason; solvent paid advice still posts.

### WP-Q03 Org-hierarchy invariant checks the raw seam (P0)
- **Problem:** `managerFor` rewrites absent, self-referential or non-supervising `managerId` to `W-owner` before `assertOrgHierarchy` checks, so unknown managers, non-foremen, self-management and raw over-span are never rejected.
- **Evidence:** `integrity/failfast-invariant-farmer#F-01`.
- **Files:** `engine/delegation.ts#managerFor`, `#orgChart`, `#assertOrgHierarchy`, `engine/state/invariants-extra.ts#assertDelegationState`.
- **Change:** Add a raw-seam pass over `workerSeams[].managerId` before healing (exists among employed workers or owner, foreman unless owner, not self, raw span), keeping the healed chart for display.
- **Acceptance:** `W-999` manager, self-managed foreman, hand under a non-foreman and six raw reports each throw; a flat owner crew and a valid foreman with five reports pass.

### WP-Q04 Integer discipline at the storage boundary (P0)
- **Problem:** kg-to-lot-unit conversions and rate×acres products are stored unrounded while the hub requires a safe-integer `inventory.quantity`; the shared consumer checks finite-positive only, and `lotQuantityKg` accepts fractional kg - a legal, exposed tool cannot commit.
- **Evidence:** `integrity/safe-integer-quantity-farmer#S-01`..`#S-05`.
- **Files:** `engine/postharvest.ts#kgToLotUnit`, `#lotQuantityKg`, `#processHarvestLot`, `engine/crop-operations.ts#consumeFertilizerInventory`, `engine/storage-logistics.ts#consumeInventoryQuantity`, `core/money.ts#assertNonNegativeInteger`.
- **Change:** Round once at the storage boundary (`toScaledInteger`) and recompute kg from rounded units; assert non-negative safe integer on every inventory write; use the same rounded number for reservation, consumption and compliance views.
- **Acceptance:** every unit and non-multiple quantity processes with integer graded/raw lots summing to the input; whole-number applications and existing settlement paths are unchanged.

### WP-Q05 Ledger invariant equals the ledger writer (P1)
- **Problem:** `assertLedgerBalanced` checks only global and per-posting debit/credit sums; it does not re-apply entry rules, recompute account rows from postings or reject duplicate `onceKey`s; the once-key short-circuit hides the closed check and `closePeriod` can seal an unbalanced ledger.
- **Evidence:** `integrity/failfast-invariant-farmer#F-02`, `ledger-cash-reconciliation-farmer#L-01`, `closed-period-ledger-integrity#LED-03`, `#LED-04`.
- **Files:** `engine/ledger.ts#assertLedgerBalanced`, `#validateEntries`, `#postLedgerEntry`, `#closePeriod`, `engine/state/invariants.ts#assertLedger`.
- **Change:** Export `validateEntries` and run it per posting; recompute per-account totals from postings; require unique non-empty `onceKey`s; move the closed check before the once-key check; assert balance at `closePeriod` entry.
- **Acceptance:** forged account row, repeated/unknown account, negative amount, duplicate onceKey and unbalanced close each throw; writer-produced open and closed ledgers pass.
- **Coordination:** restore compatibility for old snapshots needs a migrate-vs-grandfather decision (owner).

### WP-Q06 Finance aggregates reconciled to the ledger (P1)
- **Problem:** Only `term_loan` is compared with `finance.termLoans`; `operatingLineCents` is never compared with the `operating_loan` account and `debtCents` with nothing, while tax and micro-interest fields are unvalidated.
- **Evidence:** `integrity/failfast-invariant-farmer#F-03`, `ledger-cash-reconciliation-farmer#L-02`.
- **Files:** `engine/state/invariants.ts#assertFinance`, `#assertLedger`, `engine/state/finance-state.ts#FinanceState`.
- **Change:** Require `operating_loan` balance === `operatingLineCents` and `debtCents` === operating line + Σ term loans; bound optional tax/micro-interest fields as safe integers within the current day.
- **Acceptance:** an operating-line/account mismatch, a debt mismatch and a future `microInterestChargedThroughDay` each throw; opening and post-borrow state pass.

### WP-Q07 Monotonic id allocators (P1)
- **Problem:** `nextMachineId`/`nextFieldId` use highest live id + 1 and many mints use `array.length + 1`; a sale or settlement frees the highest suffix so the id is re-minted while terminal records still reference the old one; the hub sweep is per-list only and misses global namespaces.
- **Evidence:** `integrity/id-uniqueness#I-01`..`#I-04`.
- **Files:** `tools/registry/machinery.ts#nextMachineId`, `#findEquipmentLoan`, `tools/registry/land-auctions.ts#nextFieldId`, `tools/registry/leases.ts#nextFieldId`, `tools/registry/markets.ts`, `core/ids.ts#ID_PREFIXES`, `engine/state/invariants.ts#assertUniqueIds`.
- **Change:** Persist per-prefix high-water sequences and allocate with `nextSequenceAfter`; resolve/clear stale references on sale; store the exact loan id on the machine; add a cross-collection uniqueness pass (excluding field-scoped zone ids).
- **Acceptance:** after selling the highest machine and re-buying, `cancel_order` cannot reverse the old loan and a terminal order's machine id does not resolve to a new machine; normal acquisition ordering is unchanged.

### WP-Q08 Hub validators: finite-aware, bounded and complete (P1)
- **Problem:** Comparison-only range checks are false for `NaN`; work-order and coverage validators do not resolve references or bound fields; the money/quantity sweep is a hand-maintained allowlist.
- **Evidence:** `integrity/failfast-invariant-farmer#F-04`, `#F-05`, `#F-11`, `safe-integer-quantity-farmer#S-04`.
- **Files:** `engine/state/invariants-livestock.ts#assertPredationState`, `#assertPoultryState`, `engine/state/invariants-extra.ts`, `engine/state/invariants.ts#assertWorkOrders`, `#assertNonNegative`, `engine/scheduler/work-orders.ts#assertCoverageInvariants`.
- **Change:** Finite-aware predicates everywhere; resolve field/machine/operator ids and enforce the status-binding table; bound ticks, days, distances, `cellM` and zone keys; derive the money sweep from a registry.
- **Acceptance:** NaN, dangling refs, `remaining > total` and a doneAcres mismatch each throw; opening state and valid orders pass.

### WP-Q09 Commit path runs the catalog-reference guard (P1)
- **Problem:** The per-call commit path runs only `assertStateInvariants`, so catalog-aliased handler state commits until the next phase; `applyFieldZones` returns a mutated run with no guard; the fingerprint backstop only detects ≥3-key string-id rows.
- **Evidence:** `integrity/catalog-reference-ban-farmer#CAT-02`..`#CAT-04`, `failfast-invariant-farmer#F-09`, `#F-10`.
- **Files:** `runner/dispatcher.ts#invokeToolCore` (1538-1554), `engine/facade.ts#applyFieldZones`, `engine/state/catalog-reference.ts#rowFingerprint`, `#isCatalogObject`.
- **Change:** Call `assertNoCatalogReferences` (or `detachCatalogReferences`) beside the invariant check at commit; guard `applyFieldZones`; index catalog rows by canonical content hash as well as shape.
- **Acceptance:** a stub handler returning a catalog leaf is rejected and nothing commits; structurally cloned values and ordinary tool calls succeed.

### WP-Q10 Replay/resume checks the run's catalog hash (P1)
- **Problem:** `createSession` never reads `run.catalogHash` while `restoreRun` does; replay bypasses `restoreRun`, so a catalog edit silently changes id resolution for a stored run.
- **Evidence:** `integrity/catalog-reference-ban-farmer#CAT-01`.
- **Files:** `runner/dispatcher.ts#createSession`, `cli/commands/replay.ts#runReplayResume`, `engine/facade.ts#restoreRun`.
- **Change:** Compare `run.catalogHash` with the loaded bundle in `createSession` and throw a catalog-hash error; add a replay-resume regression.
- **Acceptance:** resume refuses after a catalog edit; an unchanged catalog replays to the same state hash.

### WP-Q11 One NAV fold for snapshot, scoring and replay (P1)
- **Problem:** Snapshot/status NAV uses the holding basis and omits the NPC capacity adjustment scoring applies; replay diff always uses holding NAV for bankrupt terminal frames and carries no basis label; tool calls at a shared tick appear in two adjacent intervals.
- **Evidence:** `integrity/bankruptcy-terminal-freeze#BF-02`, `canonical-replay-farmer#CR-01`, `#CR-06`.
- **Files:** `engine/facade.ts#computeNavSnapshot`, `engine/scoring.ts#scoreFarmRun`, `#npcCapacityNavAdjustmentCents`, `runner/replay-cursor.ts#diffFrames`, `#diffFramesWithToolCalls`.
- **Change:** One NAV fold for snapshot/scoring/replay (forced basis when bankrupt), add `navBasis` to `FrameDiff`, attribute tool calls to the interval ending at their tick.
- **Acceptance:** snapshot NAV equals score terminal NAV and a bankrupt frame reports a forced-basis delta; solvent frames keep current holding deltas bit-for-bit.

### WP-Q12 One settlement marker, quote and notice id (P1)
- **Problem:** Explicit settlement writes only the note while Night paths write typed fields; the guard accepts either; enterprise status still values settled records; two Night passes price from different sources with different notice ids.
- **Evidence:** `integrity/at-most-once-settlement#E-01`..`#E-03`.
- **Files:** `tools/registry/advanced-systems.ts#settle_ecosystem_credits`, `engine/ecosystem-markets.ts#ecosystemCreditsSettled`, `#ecosystemNavCents`, `engine/financial-lifecycle.ts`.
- **Change:** Stamp both marker forms (or one documented marker), add a ledger `onceKey` `ecosystem:<recordId>`, filter settled records in status NAV, use one settlement owner with one pricing helper and one notice id.
- **Acceptance:** explicit settle then both Night passes yields exactly one posting and one marker; a normal settle path is unchanged.

### WP-Q13 Collateral/pledge wiring to outlets and covenants (P1)
- **Problem:** `sell_product` checks the lien against the product id instead of the lot id; pledgeable collateral is narrower than the description and the borrowing base; the collateral-sale covenant is armed by a refused attempt; `LIEN_LOCK_MODE` understates the mechanism; the capex covenant sees only machinery; covenant pricing starts at day 306.
- **Evidence:** `integrity/collateral-lien-sale-guard#CL-01`, `#CL-02`, `#CL-03`, `#CL-05`.
- **Files:** `tools/registry/markets.ts#sell_product`, `engine/lender.ts#lienSaleGuard`, `#resolveCollateralValueCents`, `#checkLenderCovenants`, `tools/registry/finance-credit.ts#pledge_collateral`, `engine/transaction-friction.ts#LIEN_LOCK_MODE`, `engine/credit.ts#withCovenantCapex`.
- **Change:** Resolve consumed lots before settling and guard each lot id; make pledge scope and description agree; arm the covenant on completed unconsented sales; feed capex from all capital paths; run the check in the review window or publish `nextPricedCheckDay`; update the lien-lock readout.
- **Acceptance:** a pledged honey lot is refused, then sellable after payoff + release, and a structure purchase breaches the cap; unpledged sales and machine pledges behave as today.
- **Coordination:** merges with plan 06 WP-F01/F08 and plan 05 WP-L05 - one owner for `lienSaleGuard`.

### WP-Q14 Migrations and legacy data verification (P1)
- **Problem:** `MIGRATIONS` has no version-contiguity assertion and the version comes from fields; legacy backfills hash shape-accepted state without invariants; v10 adds `row_hash` without backfill so NULL rows stay unverified; migration tests skip v3 and v5-9; the raw `db` handle bypasses the gate; WAL pragmas run before the future-version check.
- **Evidence:** `integrity/schema-version-migration-gate#SVM-01`..`#SVM-03`, `postcommit-immutability-farmer#P-02`.
- **Files:** `persistence/migrations.ts#MIGRATIONS`, `persistence/run-store.ts#migrate`, `#backfillStateHashes`, `#backfillOpeningStates`, `#openRunStore`, `#RunStore.db`, `persistence/snapshot-storage.ts#parseHashedRow`.
- **Change:** Assert versions `1..N` at load and `index + 1` in migrate; validate backfilled rows and abort on failure; add a v11 `row_hash` backfill then treat NULL as mismatch; parameterize legacy tests; keep `db` internal; precheck the version before pragmas.
- **Acceptance:** a v9 store migrates and every ledger/event row verifies on read; a tampered v4 store fails migration and leaves `user_version` at 4.

### WP-Q15 Day-phase tick validation (P2)
- **Problem:** Only the Night-close tick runs the full hub; `assertSummaryInvariants` is behind `FARMBENCH_VALIDATE_SUMMARY`, so dawn/morning/afternoon/evening mutations (and the notice stable-id reemission check) are unchecked until Night.
- **Evidence:** `integrity/failfast-invariant-farmer#F-06`, `ledger-cash-reconciliation-farmer#L-03`, `id-uniqueness#I-05`.
- **Files:** `engine/tick.ts#runTick`, `FARMBENCH_VALIDATE_SUMMARY`, `engine/facade.ts#endPhase`, `engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission`.
- **Change:** Call `assertSummaryInvariants` unconditionally on every tick, keep the full hub at Night close and `validateAlways`; document `validate: false` as benchmark-only.
- **Acceptance:** a day tick corrupting cash/ledger equality is rejected immediately; normal ticks and the tick-bench path pass.

### WP-Q16 One canonical hash authority and reproducible manifests (P2)
- **Problem:** `canonicalHashCached` has no production caller despite a doc claim; `envelopeStateHash` re-implements the canonical formula; manifest `createdAt` breaks byte reproducibility; the domain-validity branch is not isolated by a test; the canonical envelope codec has no boundary caller.
- **Evidence:** `integrity/canonical-replay-farmer#CR-02`..`#CR-04`, `failfast-invariant-farmer#F-07`.
- **Files:** `core/canonical.ts#canonicalHashCached`, `runner/dispatcher.ts#envelopeStateHash`, `persistence/run-manifest.ts#writeRunManifest`, `#RunManifest`.
- **Change:** One hash entry point (wire or delete the cached helper), derive `createdAt` from the run clock, add an invariant-reason test, annotate or wire the envelope codec.
- **Acceptance:** writing the manifest twice yields identical bytes and `envelopeStateHash === canonicalHash`; existing manifests with wall-clock `createdAt` still verify.

### WP-Q17 Snapshot rollback and persistence cursor contracts (P2)
- **Problem:** The session snapshot stores `run` by reference (immutability precondition undocumented) and restores the transcript by length (padding after a mid-batch trim); `harnessErrors` retention is undocumented and cache telemetry is not restored; the semaphore is misnamed as the ordering authority; watermarks are unobservable, the count cursor does not verify its prefix, and transcript append is not idempotent on a crash-retry.
- **Evidence:** `integrity/concurrent-rollback-snapshot-farmer#CR-01`, `#CR-02`, `snapshot-watermark-farmer#W-01`, `#W-03`.
- **Files:** `runner/session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable`, `runner/session-commit.ts#commitSessionPhase`, `persistence/snapshot-storage.ts#readWatermarks`, `#persistLedgerAndEvents`, `persistence/run-store.ts#appendTranscriptEntriesImpl`.
- **Change:** Document or freeze the immutability precondition; snapshot transcript entries or clamp; document retained seams; restore cache counters; persist a transcript watermark and last-row hash with the append watermark.
- **Acceptance:** committing the same slice twice yields one set of entries and a changed prefix row is caught at commit; normal rollback and commit are unchanged.

### WP-Q18 Year-boundary aging uses explicit years (P2)
- **Problem:** `pausedDays` falls back to `currentDay - pausedDay` when `pausedYearIndex` is absent, clamping negative to 0 across day 365; the yesterday-pause alert uses the same fallback; a one-year attempt can barely cross the boundary.
- **Evidence:** `integrity/year-boundary-carryover#Y-01`..`#Y-03`.
- **Files:** `engine/scheduler/carry-over.ts#pausedDays`, `engine/observe-alerts.ts` (394-399), `runner/dispatcher.ts#clampSleepToHorizon`.
- **Change:** Migrate or reject paused orders without `pausedYearIndex` on restore, require `currentYearIndex` in aging helpers, reuse `pausedDays` in the alert, run boundary probes in a multi-year or horizon-free session.
- **Acceptance:** a day-363 pause in year 1 reports at least 2 paused days and is not "yesterday" on day 10 of year 2; same-year pauses are unchanged.

### WP-Q19 Typed fault attribution at the persistence boundary (P2)
- **Problem:** A post-commit change throws an untyped `Error` without the run id; corrupt handler state is reported as agent `VALIDATION_ERROR` with no harness fault; row hashes are unkeyed and stored beside the data; replay convergence is documented without the identical-replay qualifier.
- **Evidence:** `integrity/postcommit-immutability-farmer#P-01`, `#P-03`, `failfast-invariant-farmer#F-08`.
- **Files:** `persistence/snapshot-storage.ts#persistLedgerAndEvents`, `persistence/run-store.ts#truncateRunAfter`, `runner/dispatcher.ts` (1538-1554), `tools/tool-codes.ts#classifyToolError`.
- **Change:** Throw a typed `HarnessError`/`PersistedDataError` with run and entity ids; record `harnessFaultFrom` on post-handler invariant failures; document identical replay and externally anchor the archive root.
- **Acceptance:** corrupt handler state yields one harness fault and commits nothing; malformed arguments still yield `VALIDATION_ERROR` with no harness fault.

### WP-Q20 Cash only from the ledger; phase docs match code (P2)
- **Problem:** Three call sites update cash arithmetically and are safe only because they pass no `onceKey`; deferred-pay settlement runs in the evening while docs describe Night.
- **Evidence:** `integrity/ledger-cash-reconciliation-farmer#L-04`, `#L-05`.
- **Files:** `engine/markets.ts` (1049-1050, 1067-1108), `engine/crop-operations.ts` (1291), `engine/water-rights.ts` (2032), `engine/marketing-contracts.ts` (840-841, 853-894).
- **Change:** Read `accountBalanceCents(ledger, 'cash')` after every posting and reserve arithmetic updates for non-cash fields; move the pass into the Night composer or document the evening phase.
- **Acceptance:** posting with a pre-existing onceKey leaves `cashCents` unchanged; the normal sale path is unchanged.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Documented guarantees | WP-Q01, WP-Q02, WP-Q03, WP-Q04 | The four live-caller Highs; P0 first |
| B - Ledger & finance truth | WP-Q05, WP-Q06, WP-Q11, WP-Q20 | `ledger.ts`/invariants/NAV |
| C - Identity & settlement | WP-Q07, WP-Q12, WP-Q13 | Ids, markers, liens |
| D - Hub & commit guards | WP-Q08, WP-Q09, WP-Q15 | Invariant hub |
| E - Persistence & replay | WP-Q10, WP-Q14, WP-Q16, WP-Q17, WP-Q18, WP-Q19 | Migration/snapshot/replay |

## 6. Coordination and deferral notes

- Shared files with plans 05/06 (`lender.ts`, `credit.ts`, ledger) and 11 (`canonical`, replay). Check `LEDGER.json`/`CORE_BACKLOG.json` for in-progress claims and `git status`; defer contended WPs (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/01` frames the settlement/credit backlog; link it.
- Owner decisions: closed-period soft close vs true seal; restore compatibility for the stricter ledger invariant (migrate vs grandfather); pledge description vs capability; multi-year probe configuration.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
