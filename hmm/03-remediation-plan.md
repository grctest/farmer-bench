# FarmBench remediation plan: from current grades to A+

> Location: `/workspace/farmer-bench/hmm/` inside the repository, as requested.

> Sequencing note: this document is the detailed per-finding fix plan. The phased order of work lives in [06-implementation-roadmap.md](./06-implementation-roadmap.md); economic-viability and calibration work is deliberately deferred by product decision (Phase 6 there), so nothing here should be read as prioritizing profitability over functional correctness.

Finding ids (A1, B4, …) refer to [01-critique.md](./01-critique.md); grades refer to [02-report-card.md](./02-report-card.md). Scope: all findings and delivered code changes concern `src/` only (tests and repo scripts are mentioned as verification means, not as targets).

Priority legend:

- **P0** - blocks a trustworthy published score today (integrity or gate dead-end). Fix before the next release.
- **P1** - wrong physics or wrong money on a reachable path. Fix within the next milestone.
- **P2** - hardening, drift prevention, contract cleanup.
- **P3** - hygiene and scale work.

Effort: **S** ≤ half a day, **M** 1-3 days, **L** > 3 days.

---

## Workstream 0 - Establish a truthful baseline (do first, ~1 day)

The single biggest meta-problem is that the docs, the code and the checks disagree, so any fix can regress unnoticed (G6). Before fixing anything:

1. Run the full `check` aggregate once (when tests are allowed) and record which gates are red. Expect the release gate to be red because of A2.
2. Add a *doc-code assertion* test family for every claim the docs make about constants and defaults: seed-mode default (`settings.ts` vs `public-api.md`), notice-cap policy, rollback semantics, seal non-transplantability, cache invalidation on Night ticks. Each assertion should import the real constant and compare it to the documented value - the cheapest way to stop drift.
3. Mark every `lat.md` sentence that is aspirational rather than enforced with an explicit `Intent:` / `Enforced by:` split.

Grade effect: moves Documentation from B+ toward A- and prevents regressions in everything below.

---

## Workstream 1 (P0) - Make the seal actually seal

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| A1 | Redefine the seal as `provenanceFingerprint = canonicalHash({ provenance, runId, seasonId, score, usage, outcome, failureClass })` and verify the whole tuple in `verifySealedRunResultRecord`; additionally check `provenance.seasonCommitment` against `seasonId`. Version the seal format (e.g. a `sealVersion` in provenance) so old cards fail closed instead of silently reinterpreting. | A seal can no longer be moved between runs; the documented guarantee becomes true. | M |
| A4 | Remove `archivePath` from `SCORED_ATTEMPT_FIELDS` (the content is already covered by `archiveDigest`) or hash a data-dir-relative path. Keep the path on the manifest as evidence only. | Seal becomes reproducible across machines; resume stops depending on an absolute path. | S |
| A5 | In `readSeasonManifest`, compare the rebuilt archive root to `attempt.archiveDigest`, and verify `archiveContentSeal` (or stop writing it). | Replaced archives are detected at publication read. | S |
| A3 | Decide the policy: `baseSeed` is a *commitment*, not a secret. Either (a) drop it from `committedPublicationSeeds`, or (b) strip `medianRun.baseSeed` before writing. Add a regression test that `writeLeaderboard` succeeds on a realistic board. | The leaderboard can be written again. | S |
| A7/A8 | Persist a run-config identity (horizon days, difficulty, observability, perturbation, rules/catalog/scoring hashes) on the manifest and require an exact match on resume; assert manifest `runId`/`seasonId` equal the journal event and always require `contentHash`. | Resume can no longer mix different tasks or foreign manifests. | M |
| A9 | Thread the real `RunConfigState` values into `buildResultProvenance` (or delete the fields); add a test that the sealed provenance matches `createRun`'s config. | Sealed provenance stops lying about livestock fidelity. | S |

**Grade effect:** Result-record sealing C → A-; Manifest sealing C+ → A-; Season orchestration B- → B+.

---

## Workstream 2 (P0) - Make the publication gate satisfiable *and* strict

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| A2 | Add an `--attempts <manifest>` input to the publication CLI and bundle it into `ProductionVerifierInput.attempts` so `fairnessRecomputationFromAttempts` receives the real attempt set. Alternatively, make V1 fail with an explicit "attempts manifest not supplied" reason instead of a silent mismatch. Add a test that a fully-evidenced season yields `publishable: true`. | V1 stops being permanently red; the release workflow becomes meaningful. | M |
| A2b | Flip `evaluatePublicationGate`'s default profile to `strict` for release runs (or make the release script pass `strict` explicitly) so V10-V12 being absent is a failure rather than a skip. | The gate matches its advertised rigour. | S |
| A10 | Keep advisory sections advisory, but surface them in the release report with a one-line "advisory" tag so readers cannot mistake them for gates. | No false confidence either way. | S |

**Grade effect:** Publication gate D → A- once V1 is fed and strict is the release profile. (A+ additionally needs every conditional gate's evidence generated in CI, not by hand.)

---

## Workstream 3 (P0) - Repair the result-code boundary

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| D1 | Register all ~29 emitted literals in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` (domain refusals), then add a *static* test that extracts every `code:` literal, code constant and ternary from `tools/**` and asserts `isKnownToolCode`. Make that test part of `check`. | Domain refusals stop being scored as harness faults; future drift fails CI. | M |
| D9 | De-duplicate the inventory and sort it deterministically; assert sorted-unique in the generator. | The inventory becomes authoritative again. | S |

**Grade effect:** Result-code taxonomy C- → A; Error model B+ → A-; Tool schema agreement C → C+ (with D5).

---

## Workstream 4 (P1) - Fix the simulation math

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| B1 | Decide the day budget: either settle the Night quarter (run `updateDirtyChunks` with the fourth slice at Night before closing) or divide by `3 * 365` on the day phases. The first is more faithful; add a conservation test that a year of grid water+ET equals the scalar path within epsilon. | Removes a systematic 25 % bias in grid water, GDD and nutrient demand - grid quality feeds settlement. | M |
| B2 | Use `yearIndex = Math.floor((ordinal - 1) / 365)`, `day = ((ordinal - 1) % 365) + 1` (or switch both ordinals to zero-based `absoluteRunDay`). Add a round-trip property test: `absoluteOrdinal(invert(o)) === o`. | Harvest moisture/grade/discount use the right weather day. | S |
| B3 | Guard `requiredIntervalYears <= 0` → penalty 0 (and clamp the ratio). Add a test planting cover twice in one year. | Removes a NaN → crash path. | S |
| B4 | Stop overwriting `advanced.valueCents`. Compute gross losses from the mortality/write-down seam (or trust `advanced.valueCents` and derive the ledger write-off from the *original minus settled* difference, which can be negative-safe). Add a property test: more deaths never increase value. | Herd value and ledger write-off become monotone in losses. | M |
| B5 | Route predation kills through `removeHeadAndValue` + `livestockWriteOffEntries` (same as fox raid), or move predation into the livestock tick before write-down. | Killed animals stop carrying phantom NAV forever. | S |
| B8 | Store days and multiply by `PHASES_PER_DAY` at the tick boundary (or rename the field `milkHoldUntilDay`). Add a band test asserting 14 days = 56 ticks. | The food-safety hold is 14 days again. | S |
| B6 | Add one shared `calendarMonthDayToRunDay(month, day)` helper (March origin, real month lengths) and use it in `apiaryBloomActive` and the observation copy. Test known windows. | Honey production and contract risk align with the real season. | S |
| B7 | Emit the siting notice at most once per day (guard on an existing id) and allocate through `uniqueNoticeId`; add an invariant test that a full day of ticks never duplicates notice ids. | Removes a real crash path and unbounded notice growth. | S |
| B9 | Floor tile drainage at the scalar path's tile floor inside `waterCellTick`; extend the kernel-oracle parity test to high-tile cells. | Kernel honours its "port of the oracle" contract. | S |
| B10 | Align shard boundaries to multiples of the layer stride (or index from the global cell index), then assert bit-identity in the parity test for non-aligned shard counts. | Sharded close is actually bit-identical; the parity check becomes meaningful. | M |
| B11 | On a fallow Night, zero `runningDayQ`, `tickWeight`, `tickWeightThermal`, thermal sums and clear the cached quality entry. | No cross-season quality blending. | S |
| B12 | Gate the wet-roll penalty and crust accumulator on `rollLegAvailable`. | One stand gets one priced roll. | S |
| ~~B13~~ | Withdrawn after the quadruple check - the perpendicular offset is a sign flip on a symmetric draw, not a -2× displacement, so no fix is required (only a comment clarification). See [01-critique.md](./01-critique.md). | - | - |
| B14 | Compact sold/culled/disposed rows at settlement and compute the materialisation gap from active rows only; add an invariant test that table length tracks active head. | Per-head detail stays correct and bounded over many seasons. | M |
| B15 | Advance storage age and smoke taint by 0.25 per tick (or only on Night) and treat persisted fields as real days. | Storage decay matches the documented rates. | S |
| B16 | Convert acres → hectares in grazing-days. | Readout matches reality. | S |
| B17 | Extract one `drinkableWaterShare(state, herd)` (freeze × quality × sizing) and use it in the report and the tick. | Observation cannot disagree with mortality. | S |
| B18 | Key the disposal-compounding guard by (movement, charged ordinal) so each Night compounds while re-runs stay idempotent. | Compounding works as documented. | M |
| B19 | Post the removed colonies' book value as a loss in the winter settlement (or route removal through `disposeColony`). | Ledger and state stop diverging. | S |
| B20 | Refuse a new drying batch when the queue is full of live batches; make progress set-to-value for an existing batch id. | Persisted queue stays truthful. | S |

**Grade effect:** Determinism-in-practice B- → A-; Spatial grid B- → A-; Livestock B- → A-; Apiary C+ → A-; Crop/soil B → A-; Weather B+ → A.

---

## Workstream 5 (P1) - Finance and settlement

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| C1 | Deduplicate the basis keys: record once per real acquisition (machine id), and make `recordedPurchaseBasisCents` count unique postings (or keep a per-purchase map). Test: one $100k machine → basis $100k. | Tax deductions stop being inflated by a second key. | M |
| C3 | Read prepayments from `finance.taxPrepaidCents` reconciled against `prepaid_taxes`, and add `prepaid_taxes` to the NAV prepaid bucket (or move postings to `prepaid_expenses` consistently). | The return and NAV see the same prepayments. | S |
| C2 | Scope taxable-income measurement to the current tax year (or auto-close the ledger into retained earnings at year end), and audit against income as of filing day. | Multi-year returns stop double-taxing and stop false-positive audits. | L |
| C4 | Use one debt authority (`debtCents + termLoanDebt`, matching NAV) for covenants, including accrued interest. | Covenants measure real leverage. | S |
| C5 | Evaluate covenants at rollover time (or carry unresolved prior-year breaches), so the refusal is reachable. | A breaching farm cannot roll its line. | S |
| C6 | Bind a default to the actually-breached loan/obligation, or record a covenant default without quarantining an unrelated loan. | Default consequences become attributable. | S |
| C7 | Include overdue items (ordinal < start) with an `overdue` flag instead of dropping them. | The payable wall shows the most urgent items. | S |
| C8 | Catch only the documented refusal classes; rethrow unexpected errors as harness faults. | Engine faults stop being priced as seller default. | S |
| C9 | Settle the buyback through `payOrAccrue` (or a cash check), and either service or delete the lien scheduled item. | Cash cannot go arbitrarily negative; the scheduled list stops growing. | S |
| C10 | Key co-op default debt by call id and let `pay_coop_call` settle every outstanding default. | Late-year defaults stay repayable and visible. | S |
| C11 | Remove property tax from `accruedLiabilitiesCents` (it is a stock obligation already inside `liquidation.total`). Keep only truly unposted flows. | Terminal payout stops double-subtracting. | S |
| C12/C13/C14 | Track the unpaid miss remainder instead of self-cancelling; release or settle ornamental margin before removing the position; add the `plantingYear` filter to indemnity acres. | Three small correctness restorations. | S each |

**Grade effect:** Tax C+ → A-; Credit & covenants C+ → A-; Terminal settlement B- → A-; Markets B → B+/A-.

---

## Workstream 6 (P1) - Tool boundary leaks

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| D2 | Derive storage quality from persisted lot/colony state; ignore-and-echo `moisturePct`, `floralPurityPct`, `tempC`, `humidityPct`, `days`; compute `storageBookedLb`/`weeksCarried` from inventory. Add a test that identical lots with different caller claims revalue identically. | Removes a NAV-minting path and unifies the harvest/storage books. | M |
| D3 | Build the activation legal context through `sprayLegalContextWithBuffer(input, state, field, productId)` and pass `context.seed` (never `input.seed`). | Callers can no longer choose a favourable wind seed or claim elapsed intervals. | S |
| D4 | When the zone exists, use persisted acreage and echo a differing explicit value (or reject). | Zone work prices off real geometry. | S |
| D5 | Either declare `dry_run` on every tool in a dry-run domain or only advertise it when the tool's schema declares it; add a schema/dispatch parity test over all tools. | The provider-facing contract stops lying. | M |
| D6/D7/D8/D10/D11/D12 | Small fixes: echo or schema-split ignored args; `readOnly: isReadOnlyTool(tool)`; drop the stale price-arg entry; wire or delete `implementCleaningGate`; unify the population floor; return `VALIDATION_ERROR` for unknown services. | Removes a cluster of small trust leaks. | S each |

**Grade effect:** Caller-authority discipline B → A-; Schema agreement C → B+ (A- after D1 lands).

---

## Workstream 7 (P2) - Persistence hardening

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| E1 | Enforce entry and total byte counters while streaming entries out of the tar (or inspect headers first) instead of after `tar.files()`. | Gzip bombs cannot exhaust memory. | M |
| E2 | Pass the store's schema version into `parseSnapshotRow` and reject NULL hashes on v5+ stores. | Tampering with the hash column is detected. |
| E3 | Reclaim stale locks atomically: rename the lock to a unique claim path, verify its token, then delete; create with `wx` and re-check. | Two writers cannot both own a run. | M |
| E4 | Add bounded structural validators for `dryer`, `harvestLog`, `upkeep` (and any other `FarmState` seam without one) or record explicit exemptions in the hub. | The fail-fast gate actually covers persisted state. | M |
| E5 | Freeze a legacy validator per schema version for migrations (never the current hub), and cross-check v10 row hashes against the snapshot before writing. | Migrations stop being able to brick or bless data. | L |
| E6 | Hold the run lock (or open fds) across verify → bundle, or verify the produced bundle before linking it into place. | No TOCTOU in export. | S |
| E7/E8 | Keep the lock until the store closes; fix the January/February year stamp. | Small correctness. | S |

**Grade effect:** Persistence pillar B → A-.

---

## Workstream 8 (P2) - Validity/calibration hardening

| Finding | Fix | Effect | Effort |
|---|---|---|---|
| A6 | Actually hash the file bytes (raw or canonicalized parsed content) and compare to the register pin; also fail when the declared field disagrees with the recomputed digest. | The check becomes an integrity check instead of self-attestation. | S |
| F1 | Require every `REQUIRED_PROFILE_LABELS` (or baseline key) exactly once before comparing; fail on empty samples. | Truncated profiles fail closed. | S |
| F2 | Require measured arm pairs per seed, derive `pass` from the measured delta, and make the seam gate inspect the transform/steps instead of a prefix. | Multi-seed claims become real measurements. | M |
| F3 | Derive `REQUIRED_SOURCE_CONSTANT_IDS` from the register minus explicit exemptions, and assert the subset relation at load. | Coverage cannot silently miss rows. | S |
| F4 | Conditionally spread optional tables in `hashCatalogBundle`, mirroring `buildCatalogBundle`. | Legacy bundles hash again. | S |
| F5 | In canonical array encoding, iterate indices with `Object.hasOwn`; reject holes and accessor elements (or encode holes as `null`). | Canonical hashes become injective. | S |
| F6/F7/F8 | Fix the tagged count, use `compareCodeUnits`, compare subscription sets element-wise. | Small correctness. | S each |

**Grade effect:** Calibration C+ → B+ (A- only when URL-backed retrieval exists), Validity evidence B+ → A-.

---

## Workstream 9 (P3) - Structure, scale, hygiene

1. **Decompose the observation trio** (G1): split `observe-views.ts` (6k lines) by domain (fields, herds, finance, markets, infrastructure) with a barrel; enforce a per-domain line cap in the size gate. Same for `observe.ts` and `observe-alerts.ts`.
2. **Shrink the grandfather list** (G1, G4): make `file-size-baseline.json` shrink-only in CI (it is a ratchet, but nothing forces shrinking). Set a quarterly target.
3. **Consolidate duplicated authorities** (G3): housing caps into a leaf module both layers import; delete `deriveSplitReady` and feed `splitGate` from shared constants; unify the water-quality share (B17); collapse `MANAGE_LIVESTOCK_ACTIONS` onto the table that actually dispatches.
4. **Remove vestigial surfaces** (G4): delete `restoreSessionMutable` (or use it for the batch rollback the docs promise), drop the discarded `phaseCapacity` call, remove unused `catalogSystemOptions` parameters, delete `shocksEnabled` and the no-op `mixedRulesetRejection`, decide the fate of the canonical-envelope helpers (wire or delete).
5. **Flip correctness flags in CI** (G5): run one nightly job with `FARMBENCH_VERIFY_CACHE=1`, `FARMBENCH_VALIDATE=always`, `FARMBENCH_STRICT_SCHEMAS=1`, strict LOD and shard parity. Fast local runs stay permissive; CI proves the strict path.
6. **Performance** (G8): profile the 1 m Night tick, publish the p50/p95, and either raise the budget to the measured value with a target date or optimise (dirty chunk work is already there; the close is the hot path).

**Grade effect:** File organisation C+ → B+; Dead code C+ → A-; Architecture A- stays; Performance C → B+.

---

## How each weak pillar reaches A+

**Publication gate: D → A+.** D→A- is Workstream 2 (feed attempts, default strict). A-→A+ requires: (a) every conditional gate (V10-V12) generated automatically in CI from a real season rather than passed by hand; (b) an end-to-end test that a full season yields a publishable report and a tampered one does not; (c) the advisory sections either promoted to gates or clearly out of the verdict in the UI and docs.

**Sealing/provenance: C → A+.** A1-A5 plus tests that a transplanted seal, a replaced archive and a moved data dir all fail verification. A+ additionally: sign the manifest with an operator key so root hashes are authenticated, not only self-consistent.

**Result-code/tools: C- → A+.** D1 plus the static extraction test, D5 plus schema parity, D2-D4 removing the remaining caller authorities. A+ additionally: make `FARMBENCH_STRICT_SCHEMAS` the only mode in CI and delete the permissive fallback vocabulary once migration completes.

**Spatial/livestock physics: B- → A+.** Workstream 4. A+ additionally: a conservation test per domain (water, nutrients, herd value, honey mass) run over a full reference year, so any future unit error fails immediately.

**Calibration: C+ → A+.** Requires real retrieval-backed sources with URLs and dates for the register, resolution of the three blockers with operator data, and re-verification of the 17 operator rows - the one item here that is an evidence-collection project rather than a code fix.

---

## Second-wave additions (H findings)

These came from the second round of deep audits (`_elysia`, `_astro`, CLI/public, tools/livestock+machinery, spatial/scheduler, validity/providers). Each slots into an existing workstream:

| H id | Priority | Fix | Slot |
|---|---|---|---|
| H1 | P0 | Decode `~`-prefixed directory names before building a run identity (or compare against the real `runDirectoryPath` result) so `/api/runs` and crash recovery work. | 1 |
| H2 | P0 | Resolve `evidenceArtifactId` against a persisted approved record bound to the herd, or require an existing disease record before an HPAI report. | 6 |
| H3 | P0 | Filter factory option ids to not-yet-installed ones before pricing/posting/uplift in `configure_machine`. | 6 |
| H4 | P0 | Replace the read-tool exploit proxy with real strategy execution through the dispatcher; require a state-changing attempt and an observed rejection for `marginHeld`. | 8 |
| H5 | P1 | Fix the reversed feed-disposal posting (`feed`/`losses` debit, `inventory` credit). | 5 |
| H6 | P1 | Route immediate contractor spraying through the shared inventory/label/PPE/certification gates. | 6 |
| H7 | P1 | Derive milk-screen and water-test results from seeded engine state or persisted lab records; echo caller values as ignored. | 6 |
| H8 | P1 | Union all dirty sources (rain/hail/zone commits/all worked orders) instead of replacing them; keep `qDay` unchanged for zero-weight cells. | 4 |
| H9 | P1 | Complete zoned orders when all zones are 100 % (headland is not workable) or base completion on covered acres. | 4 |
| H10 | P1 | Apportion daily parlor hours per phase window instead of charging the full day every phase. | 4 |
| H11 | P1 | Share the fertilizer inventory-reservation helper with lime and spray; refuse at settlement when the booked amount cannot be covered. | 6 |
| H12 | P1 | Add a persisted herd-id high-water mark (like machines/colonies). | 6 |
| H13 | P1 | Refuse a winter-grade swap on a full tank or drain and post the discarded load. | 5 |
| H14 | P1 | Clear plan/staged/form state on session change in Guided and Play workspaces. | 9 |
| H15 | P1 | Move Cmd/Ctrl+Enter into the dialog and gate on preview + `ready` checks. | 9 |
| H16 | P1 | Strip the token fragment only after a successful exchange; keep it for retry. | 9 |
| H17 | P2 | Omit the `matches` verdict when either amount is unknown. | 9 |
| H18 | P2 | Set a `timedOut` flag before aborting so the timeout rejection stays retryable. | 5 |
| H19 | P2 | Feed V8 from `evaluateCalibrationBands`/`calibrationAcceptanceGate`; fail metrics whose band is open. | 8 |
| H20 | P2 | Never emit the matched secret value - only a redacted label/index/hash. | 8 |
| H21 | P2 | Treat non-positive listed context windows as absent; error when a required window is unknown. | 5 |
| H22 | P2 | Default `requiredRecordsPresent` to false (or verify records) in V3 evidence. | 8 |
| H23 | P2 | One CLI exit-code policy (1 = run/validity failure, 2 = bad args), strict flag allowlists, help generated from spec tables. | 2/3 |
| H24 | P2 | Byte-budgeted SSE, capped pump line buffer, bounded job retention, atomically reserved session slots, `try/finally` cleanup on session create. | 7 |
| H25 | P3 | Consume the exchange token (`jti`) and enforce a minimum `--token` length. | 7 |

## Suggested execution order

1. **Week 1 (P0):** Workstreams 1, 2, 3 + Workstream 0 doc assertions, plus the new P0 items H1-H4. This alone should lift the overall grade from ~B to ~A-.
2. **Weeks 2-4 (P1):** Workstreams 4, 5, 6 in parallel by domain (each is independent), including H5-H16.
3. **Weeks 5-6 (P2):** Workstreams 7, 8, and the H17-H24 items.
4. **Ongoing (P3):** Workstream 9 and H25, with the strict-flags CI job turned on immediately (it costs nothing but runtime and will catch regressions in everything above).

Every fix should land with a regression test that fails on the pre-fix code - that is the only way the "verified twice, then documented" culture stays honest.
