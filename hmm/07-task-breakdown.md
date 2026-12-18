# Task breakdown and implementation guide

> Location: `/workspace/farmer-bench/hmm/`.
>
> This is the "how" companion to [05-prioritized-backlog.md](./05-prioritized-backlog.md) (the "what") and [06-implementation-roadmap.md](./06-implementation-roadmap.md) (the "when"). Every task references the `lat.md` sections that define the intended behaviour, so the change is made against the documented contract rather than guessed.

## 1. Ground rules: definition of done for every task

Each task is done only when **all** applicable steps are done. This is the project's own discipline, collected from `lat.md`:

1. **Code** in the owning module, respecting the layer table ([[architecture#Module layers]], [[design-decisions#Cycle-free module graph]]). No new cross-layer edge without a documented reason.
2. **Unit test** with a `// @lat:` backlink to its spec section ([[testing#Test specifications]]). A fix without a failing-before/passing-after test is not done.
3. **Property test** when the change touches math, invariants or determinism ([[testing#Determinism and parallelism]], [[tests#Test specifications]]).
4. **Hash regeneration** if state bytes change: golden canary via `scripts/generate_noop_golden.ts` with a `Golden-Update: true` commit trailer and a `CHANGELOG` comparability note ([[testing#Golden runs]], [[scripts-and-tooling#Static type and module gates]]), and `bun run reference:year` for the reference artifact ([[scripts-and-tooling#Bench and docs]]).
5. **API updates** if the public surface changes: `bun run api:manifest` and the barrel gate ([[public-api#API surface]], [[api-barrels]]).
6. **Docs** updated in the same change: `lat.md` is the spec, so a behaviour change must land with its section edit ([[lat.md]], [[design-decisions]]).
7. **Gates**: `bun run check` (lint, arch, cycles, file/function size, types, orphans, unused exports, floating promises, catalog, realities, security, methodology, api, lat-coverage, budgets, release, reference, tests - see `package.json` and [[scripts-and-tooling#Verification scripts]]).

Severity and confidence tags follow [01-critique.md](./01-critique.md) (`V`/`A`).

## 2. Workstreams overview

| WS | Scope | Priority | Phase | Key lat.md |
|---|---|---|---|---|
| WS-A | Sealing and provenance | P0 | 1 | [[provenance-integrity#Manifest and result sealing]], [[season-workflows#Manifests and sealing]] |
| WS-B | Publication gate | P0 | 1 | [[validity#Independent verifiers]], [[validity#Publication and validity]] |
| WS-C | Result codes and schema parity | P0 | 1 | [[error-model#Tool result codes]], [[tool-domains#Result codes]] |
| WS-D | Crash and cap invariants | P0 | 1 | [[invariants#Invariant hub]], [[state-seams#Realism contracts]] |
| WS-E | Exploits, mints, bypasses | P0 | 1 | [[scoring#Settlement trust boundaries]], [[tools#Dispatcher sessions]] |
| WS-F | Spatial and grid correctness | P1 | 2 | [[spatial-internals]], [[spatial-realism]] |
| WS-G | The 4×/day sweep | P1 | 2 | [[simulation#Phase clock]], [[crops#Soil]] |
| WS-H | Livestock and apiary value | P1 | 2 | [[livestock]], [[livestock-systems]] |
| WS-I | Finance, tax, markets | P1 | 2 | [[finance]], [[finance-night]] |
| WS-J | Land, water, crops | P1 | 2 | [[land-water]], [[crops]] |
| WS-K | Evidence and ranking honesty | P2 | 3 | [[validity]], [[scoring#Rankability and validity gates]] |
| WS-L | Tuning readiness | P2 | 3 | [[catalog#Catalog bundle]], [[design-decisions#Realism behind data presence]] |
| WS-M | UI projection (server) | P3 | 4 | [[operator-dashboard]], [[web-client]] |
| WS-N | UI surfaces (web client) | P3 | 4 | [[web-client]] |
| WS-O | Accessibility and teaching | P3 | 4 | [[web-client]], [[providers#Agent observability]] |
| WS-P | Deferred tuning (economics/calibration) | back of queue | 6 | [[scoring#Evidence and counterfactual lanes]], [[validity#Calibration and performance]] |

---

## 3. P0 detailed tasks

### WS-A Integrity: sealing and provenance

| Task | What | Acceptance | lat.md | Dep |
|---|---|---|---|---|
| SEAL-01 | Redefine the result seal to bind the full scored tuple (runId, seasonId, score, usage, outcome, failure class) plus provenance; version the seal. | A transplanted provenance+fingerprint pair fails `verifySealedRunResultRecord`; a regression test builds two cards for one provider/model and swaps. | [[provenance-integrity#Manifest and result sealing]], [[runner-internals#Results and provenance]] | - |
| SEAL-02 | Make the attempt seal path-independent: keep `archivePath` as evidence but exclude it from `SCORED_ATTEMPT_FIELDS`, or hash a data-dir-relative path; resume must not `access()` an absolute path. | Same run under two data dirs produces the same content hash; a moved data dir resumes. | [[season-workflows#Manifests and sealing]], [[provenance-integrity#Manifest and result sealing]] | - |
| SEAL-03 | Verify the sealed archive digest and content seal on read (or stop writing the unread seal). | A self-consistent replaced archive fails `readSeasonManifest`. | [[persistence#Manifests and archives]], [[provenance-integrity#Archive roots]] | SEAL-02 |
| SEAL-04 | Hash the operator evidence file's bytes and compare with the register pin; fail if the declared field disagrees with the recomputed digest. | Editing the JSON without touching `contentHash` reports `verified: false`. | [[catalog-domains#Registers and realism data#Operator evidence content hash]], [[provenance-integrity#Cross-linking#Operator evidence content hash]] | - |
| SEAL-05 | Fix the leaderboard self-disclosure loop: `baseSeed` is a commitment, not a secret (drop it from the disclosure set or strip it from `medianRun`). | `writeLeaderboard` succeeds on a real season board, and a raw `seed` still fails. | [[runner-internals#Results and provenance]], [[provenance-integrity#Manifest and result sealing]] | - |
| SEAL-06 | Thread the real run config into provenance (or delete the fields); never hardcode `livestockDetail: 'cohort'` when the engine default is `individual`. | Sealed provenance equals `createRun`'s resolved config for every run mode. | [[provenance-integrity#Cross-linking]], [[architecture#Rulesets and comparability]] | - |
| SEAL-07 | Persist a run-config identity (horizon, difficulty, observability, perturbation, rules/catalog/scoring hashes) on the manifest and require an exact match on resume. | Resuming with a changed `--days`/`--difficulty`/`--observability`/`--perturbation` is refused. | [[season-workflows#Progress and resume]] | - |
| SEAL-08 | Require manifest identity (runId/seasonId) to match the journal event and season; require `contentHash` when reading resumable manifests. | A foreign or unsealed manifest cannot be marked complete. | [[season-workflows#Progress and resume]] | SEAL-07 |
| SEAL-09 | Audit and fix the seed-disclosure guard: derive seeds from the season manifest by default and strip by key shape, not a nine-name list. | A board containing any raw seed fails; a board with only commitments passes. | [[provenance-integrity#Manifest and result sealing]], [[runner-internals#Results and provenance]] | SEAL-05 |
| SEAL-10 | Replace the raw seed in advice read ids and `reportKey` with salted commitments. | No published id or key contains the raw run seed; a test greps public payloads for it. | [[information-programs#Advice and rumours]], [[community-welfare#Community standing]] | - |

### WS-B Publication

| Task | What | Acceptance | lat.md | Dep |
|---|---|---|---|---|
| PUB-01 | Wire an attempts manifest into `ProductionVerifierInput.attempts` from the publication CLI (or make V1 fail with an explicit reason). | A fully evidenced season yields `publishable: true`; a tampered one does not. | [[validity#Independent verifiers]], [[validity#Publication and validity]] | - |
| PUB-02 | Add a committed producer for the release evidence input consumed by the release workflow. | Release reads a generated, reviewed artifact, not a hand-made file. | [[scripts-and-tooling#Calibration and release]] | PUB-01 |
| PUB-03 | Run the nightly gate before publication in the release order, fail closed. | A blocked nightly report stops the release. | [[validity#Nightly harness]] | - |
| PUB-04 | Make the release path use the strict publication profile (all V1-V13 present) or record explicitly why not. | `strictProfileFailed` cannot be silently absent on a release. | [[validity#Default and strict publication profiles]] | PUB-01 |
| PUB-05 | Give V10 an independent verifier (ranked count recomputed from the board, not trusted from evidence JSON). | A forged ranked count fails. | [[scoring#Rankability and validity gates]], [[validity#Publication gates]] | - |
| PUB-06 | Make V8 derive from band evaluation (one metric per band, fail open blockers), not a caller list. | One honest metric no longer passes V8. | [[validity#Calibration and performance]], [[validity#Machine-readable acceptance blockers]] | - |
| PUB-07 | Performance gate: require every `REQUIRED_PROFILE_LABELS` sample and baseline entry; fail on empty profile. | Empty/truncated profile fails. | [[validity#Performance profile evidence]] | - |
| PUB-08 | Executed exploit coverage must run the real bot strategies through the dispatcher, not benign reads; require a state-changing attempt and an observed rejection. | V13 executed evidence cannot pass with read-only calls. | [[validity#Exploits, metamorphic, and counterfactual]], [[validity-evidence#Engine exploit evidence]] | - |
| PUB-09 | Persona lanes: require measured arm pairs per seed, derive `pass` from the measured delta, and gate the seam on the transform/steps, not a label prefix. | Multi-seed claims are measurements; synthetic hash deltas are excluded from hold counts. | [[validity-evidence#Counterfactual lens harness]] | - |
| PUB-10 | Secret scan: never emit the matched secret value - only a redacted label/index/hash. | Gate evidence and logs contain no credential. | [[validity-evidence#Capabilities and disclosure]], [[error-model#Provider failures]] | - |

### WS-C Result codes and schema parity

| Task | What | Acceptance | lat.md | Dep |
|---|---|---|---|---|
| CODE-01 | Register every emitted handler code in `TOOL_RESULT_CODES` and classify domain refusals in `DOMAIN_REJECTION_CODES` (start with the verified four: `RATE_ABOVE_MAX`, `LIME_AGRONOMIC_WINDOW_CLOSED`, `NOT_ELIGIBLE`, `SESSION_NOT_OPEN`, plus the engine refusal constants). | No handler code resolves to `HARNESS_ERROR` via `isKnownToolCode`. | [[error-model#Tool result codes]], [[tool-domains#Result codes]] | - |
| CODE-02 | Add a static extraction test over `tools/**` (literals, constants, ternaries) asserting every emitted code is registered; run it in `check`. | A new unregistered literal fails CI. | [[error-model#Error taxonomy]], [[testing#Architecture and size gates]] | CODE-01 |
| CODE-03 | Deduplicate the inventory and assert sorted-unique in the generator. | Inventory has no duplicates. | [[tool-domains#Result codes]] | CODE-01 |
| CODE-04 | Fix the `dry_run` contract: declare it on every dry-run-domain tool, or only advertise it when the tool's schema declares it; add a schema/dispatch parity test over all tools. | Following the provider schema never yields `VALIDATION_ERROR` for `dry_run`. | [[tool-domains#Dry run]], [[tools#Tool contracts and perception]] | - |
| CODE-05 | Fix `toolViewFor` read-only classification to use `isReadOnlyTool` (explicit `readOnly: false` wins over the `get_` prefix). | `get_advice` is not published as read-only. | [[tools#Tool registry]], [[runner-internals#Phase control and reflection]] | - |

### WS-D Crash and cap invariants

| Task | What | Acceptance | lat.md | Dep |
|---|---|---|---|---|
| CAP-01 | One authority for forecast retention (tool 500 vs invariant 400). | Submitting past the cap cannot crash a tick. | [[marketing-channels#Marketing plans]], [[invariants#Sensing, water, waste, manure]] | - |
| CAP-02 | Movement rows: after pinning the earliest purchase, slice to the 256 cap (currently `-(cap+1)` = 257). | Movement history never exceeds the invariant. | [[livestock-systems#Movement, processing, and reportables]], [[nutrient-herd-detail#Cohort and animal limits]] | - |
| CAP-03 | Hive siting notice: once per day, `uniqueNoticeId`, phase in the key. | A full day of ticks never duplicates a notice id. | [[livestock#Apiary]], [[invariants#Invariant hub]] | - |
| CAP-04 | Ecosystem records: allocate ids from a persisted high-water mark; ignore caller `recordId`. | Duplicate ids are impossible from the tool surface. | [[marketing-channels#Ecosystem markets]], [[core-primitives#Identifiers]] | - |
| CAP-05 | Make the invariant hub unit-aware for fractional mass lots (or round at the writer). | A legal kg lot never fails the hub. | [[invariants#Invariant hub]], [[persistence-formats#Persisted JSON]] | - |
| CAP-06 | Shop jobs: prune terminal jobs to the published cap. | The 12-job invariant holds over a long run. | [[machinery-labor#Shop, parts and preventive maintenance]] | - |
| CAP-07 | Add bounded invariant validators for `upkeep`, `dryer`, `harvestLog` seams (or documented exemptions). | A tampered snapshot fails verification. | [[invariants]], [[state-seams#Field and records]] | - |
| CAP-08 | Batch native tool-call pairing: pad one envelope per call or rewrite the assistant turn when the batch is rejected wholesale. | No request leaves an unanswered `tool_calls` entry. | [[providers#Provider contract]], [[tools#Dispatcher sessions]] | - |

### WS-E Exploits, mints, bypasses

| Task | What | Acceptance | lat.md | Dep |
|---|---|---|---|---|
| MINT-01 | HPAI report: resolve `evidenceArtifactId` against approved persisted evidence bound to the herd, or require an existing disease record. | An arbitrary string cannot unlock a reportable-disease response. | [[livestock-systems#Movement, processing, and reportables]], [[livestock-systems#Disease and health]] | - |
| MINT-02 | Honey storage: derive grade/value/charge from persisted colony and lot state; ignore-and-echo caller climate/quality keys; never rewrite lot grade/value from a readout action. | Identical lots with different caller claims revalue identically. | [[livestock#Apiary]], [[tools#Tool contracts and perception]] | - |
| MINT-03 | Intercrop grazing: value consumed forage from its cost basis and consume a real inventory lot; no feed-reserve/manure mint above cash outlay. | NAV delta is bounded by the forage's booked value. | [[crops#Intercropping and polyculture]], [[scoring#NAV and outcomes]] | - |
| MINT-04 | Land enterprises: one enrollment per field-year; reconcile paid amount vs clawback so enroll→terminate→re-enroll cannot mint; remove the annual payment from NAV (double count). | A full cycle yields ≤ 0 net cash and no NAV gain. | [[land-water#Reconsidered land enterprises]], [[information-programs#Programs]] | - |
| MINT-05 | Immediate contractor spray: route through `createSprayWorkOrder`'s inventory, label, PPE and certification gates. | Spraying without product or certification is refused. | [[scheduler#Contractor service contracts]], [[compliance-trade#Application label checks]] | - |
| MINT-06 | `configure_machine`: dedupe option ids against installed ones before pricing, posting and NAV uplift. | Calling twice with the same option charges and uplifts once. | [[machinery-labor#Acquisition and auctions]], [[state-seams#Manure and advanced systems]] | - |
| MINT-07 | Milk screen and water test: derive results from seeded engine state or persisted lab records; echo caller values as ignored. | A caller cannot clear a positive screen or declare clean water. | [[livestock#Dairy and processing]], [[land-water#Water rights]] | - |
| MINT-08 | Feed-safety disposal: correct the posting direction (`feed`/`losses` debit, `inventory` credit). | Ledger inventory equals physical inventory after disposal. | [[finance#Ledger]], [[environmental-systems#Manure storage and valorization]] | - |
| MINT-09 | Root clamp protection: charge the paid path or clamp the free flag. | "Protected" cannot be set for free. | [[crop-operations#Quality grading]], [[crop-operations#Storage logistics and market settlement]] | - |
| MINT-10 | Yard diesel delivery: stamp a valid fuel grade so refuel can burn it. | Delivered diesel is usable, and ungraded lots cannot be burned. | [[machinery-labor#Fuel and logistics]] | - |
| MINT-11 | Seed receipt writer: mint `seed_receipt:<lot>` on certification/sale, or drop the relicense gate. | `relicense_seed` is either reachable or absent. | [[compliance-trade#Specialty contracts and identity preservation]], [[catalog-domains#Operations catalogs]] | - |
| MINT-12 | Cross-program stacking: add one conflict authority for CRP vs ecosystem credits (and any other land-use programs). | The same acres cannot be paid twice. | [[information-programs#Programs]], [[marketing-channels#Ecosystem markets]] | - |
| MINT-13 | Honey residue hold: clear only from re-sample or disposal evidence, never a caller `verified: true`. | A caller boolean cannot clear a hold. | [[compliance-trade#Food safety]], [[livestock#Apiary]] | - |
| MINT-14 | Separate seller-shortfall records from buyer-default records; do not lower the farmer's own buyer standing for a seller shortfall. | A shortfall cannot reduce the farm's future price as if it were the buyer defaulting. | [[marketing-channels#Forward contracts and collections]], [[community-welfare#Counterparty reputation]] | - |
| MINT-15 | Covenant markers: key by year and cause, clear on cure, and never quarantine an arbitrary loan. | A cured breach restores the line; a breach names the breached loan. | [[finance#Lender covenants and collateral]], [[finance-night#Lending and covenants]] | - |
| MINT-16 | Lease negotiation: add the lease branch to subject marking so a lease session can open. | A lease negotiation can be opened and settled. | [[enterprise-economics#Options and negotiation]], [[land-water#Leases]] | - |
| MINT-17 | Insurance-after-aid: both settlements read one shared per-event recovery key. | Combined recovery never exceeds the published cap. | [[information-programs#Insurance]], [[validity-evidence#Engine exploit evidence]] | - |
| MINT-18 | Batch semantics decision: either wire `restoreSessionMutable` for a rollback contract or update `lat.md/tools.md` to the independent-application contract the code and two specs already follow. | Docs, code and specs agree. | [[tools#Dispatcher sessions]], [[runner-internals#Session snapshots and perturbation]] | - |
| MINT-19 | Co-op default debt keyed by call id, repayable in later years. | A late-year default is visible and repayable. | [[community-welfare#Cooperatives]], [[finance#Credit and debt]] | - |
| MINT-20 | Conservation easement/CRP/other enroll-terminate cycles: reconcile payment vs clawback and block same-year re-enroll. | No positive-margin cycle exists. | [[land-water#Reconsidered land enterprises]] | MINT-04 |

---

## 4. P1 detailed tasks by domain

### WS-F Spatial and grid

| Task | What | Acceptance | lat.md |
|---|---|---|---|
| GRID-01 | Decide the phase budget: apply the Night quarter's water/ET/GDD/nutrient slice at Night before closing, or divide by the phases that actually run kernels. Prefer the former; add a per-year conservation test against the scalar path. | One-year grid water+ET equals the scalar path within epsilon. | [[spatial-internals#Cell kernels]], [[crops#Soil]] |
| GRID-02 | Union all dirty sources (rain/hail/zone commits/all worked orders) instead of replacing the dirty list; never close zero-weight cells to `qDay = 0`. | Rain-only ticks are processed; quality never collapses from an unworked chunk. | [[spatial-realism#Grid truth]], [[spatial-internals#Coverage masks]] |
| GRID-03 | Reset fallow accumulators (running Q, weights, thermal sums) and cached quality when a field is skipped. | No cross-season quality blending. | [[spatial-internals#Grid IO]] |
| GRID-04 | Align shard boundaries to the layer stride (or compute from the global cell index) and merge in reference order; extend the parity test to non-aligned counts. | Sharded close is bit-identical to the reference. | [[spatial-realism#Parallel determinism and caching]], [[spatial-internals#Shards and reference close]] |
| GRID-05 | Scope zone-commit pending deltas by world/seed (or store them on `GridWorld`); mark affected chunks dirty after a Night apply. | Two sessions cannot exchange rasters; applied nutrients are seen by the next kernel pass. | [[spatial-internals#Shards and reference close]], [[design-decisions#Resource discipline]] |
| GRID-06 | Kernel parity: floor tile drainage at the tile floor and honour infiltration hours/retention exactly like `updateSoilWithFlux`; extend the oracle-parity test. | The uniform-input kernel matches the scalar oracle. | [[spatial-internals#Cell kernels]], [[crops#Soil]] |
| GRID-07 | Harden delta codecs: checksum the sorted chunk ids/geometry, validate array lengths on restore, and require `checksumV2`. | A reordered/corrupted delta fails rather than writing bytes into the wrong cells. | [[spatial-internals#Delta encoding]], [[persistence-formats#Grid snapshots]] |
| GRID-08 | LOD: always warn when even 10 m exceeds the cap, and reuse an entry whenever its cellM matches the accepted decision. | No silent degradation and no per-tick reallocation. | [[spatial-internals#Level of detail]] |

### WS-G The 4×/day sweep

| Task | What | Acceptance | lat.md |
|---|---|---|---|
| FOURX-01 | Enumerate every daily rate applied per tick: soil N mineralization/denitrification/leaching, tile drainage hours, honey storage days + smoke taint, bloom-overlap days, apiary blowout rolls, any `daily_*` constant multiplied by ticks. Write the inventory in a comment per module. | A test asserts each daily rate is applied once per day or with a matching divisor. | [[crops#Soil]], [[livestock#Apiary]], [[simulation#Phase clock]] |
| FOURX-02 | Convert each to per-tick with an explicit `/ PHASES_PER_DAY` (or apply on the Night pass only), preserving the published annual magnitude. | Annual budgets match the calibrated constants. | [[crops#Soil]], [[core-primitives#Calendar]] |
| FOURX-03 | Add a per-domain annual-budget test (N lost, water drained, honey aged, smoke taint) over a full reference year. | Any future unit error fails immediately. | [[testing#Determinism and parallelism]] |

### WS-H Livestock and apiary value

| Task | What | Acceptance | lat.md |
|---|---|---|---|
| HERD-01 | Stop overwriting `advanced.valueCents` with a net-head write-down; make the ledger write-off match gross losses. | More deaths never increase value; ledger equals state delta. | [[livestock#Herds]], [[scoring#Settlement trust boundaries]] |
| HERD-02 | Predation kills retire head through `removeHeadAndValue` + a write-off posting. | NAV drops by the killed animal's value exactly once. | [[livestock-systems#Predation and barn hygiene]], [[community-welfare#Animal care]] |
| HERD-03 | HPAI milk hold: store days, multiply by `PHASES_PER_DAY` at the tick boundary (or rename the field to days). | 14 days = 56 ticks, with a band test. | [[livestock#Dairy and processing]], [[livestock-systems#Herd-state settlement: grades, slots and tank temperature]] |
| HERD-04 | Compact per-head tables at settlement and compute the materialization gap from active rows. | Table length tracks active head; the 5,000 cap holds over many seasons. | [[livestock-systems#Movement, processing, and reportables]], [[nutrient-herd-detail#Cohort and animal limits]] |
| HERD-05 | One dry-off authority (245 days from the calibrated 305−60) used by the tool, alert and horizon read. | Alert and settlement agree on the dry-off day. | [[livestock#Dairy and processing]], [[livestock-systems#Nutrition and growth]] |
| HERD-06 | One drinkable-water share (freeze × quality × trough sizing) used by the reserve report and the tick. | Report predicts the mortality actually applied. | [[nutrient-herd-detail#Reserves and mortality]], [[livestock-systems#Nutrition and growth]] |
| HIVE-01 | Convert calendar month/day bloom windows to March-based run days through one shared helper. | Known windows map to the real season; test dandelion and goldenrod. | [[weather#Climate regimes]], [[livestock#Apiary]], [[core-primitives#Calendar]] |
| HIVE-02 | Post a write-off when winter loss removes colonies (or route through `disposeColony`). | The apiary ledger account matches state. | [[livestock#Apiary]], [[finance#Ledger]] |
| HIVE-03 | Delete `deriveSplitReady`; feed `splitGate` from the shared constants. | One split authority. | [[livestock#Apiary#Shared apiary gates]] |
| HIVE-04 | Winter ration: one constant (catalog 15 kg vs calibrated 27.2 kg). | One published target. | [[livestock#Apiary#Winter ration and honey storage]] |
| HIVE-05 | Guardian/pen/pasture reads: single thermal authority (THI) and a single heat-danger rule. | Alert and tick agree. | [[livestock-systems#Welfare and husbandry]] |

### WS-I Finance, tax, markets

| Task | What | Acceptance | lat.md |
|---|---|---|---|
| FIN-01 | Record purchase basis once per acquisition (dedupe aliases) before summing. | One $100k machine → $100k basis; tax due correct. | [[finance#Ledger]], [[finance-night#Tax and obligations]] |
| FIN-02 | Scope taxable income to the tax year (or auto-close into retained earnings at year end); audit against income as of filing. | A second annual return does not re-tax year 0. | [[finance#Obligations, tax, and bankruptcy]], [[finance-night#Tax and obligations]] |
| FIN-03 | Read tax prepayments from `finance.taxPrepaidCents` reconciled with `prepaid_taxes`; include that account in NAV. | Balance due/refund and NAV both see prepayments. | [[finance#Obligations, tax, and bankruptcy]], [[scoring#NAV and outcomes]] |
| FIN-04 | Covenant inputs use the NAV debt authority (debtCents + term loans + accrued interest). | Covenants measure real leverage. | [[finance#Lender covenants and collateral]] |
| FIN-05 | Evaluate covenants at rollover time (or carry prior-year breaches) so the breach refusal is reachable. | A breaching farm cannot roll its line. | [[finance-night#Lending and covenants]] |
| FIN-06 | Bind a default to the breached loan/obligation; never quarantine an unrelated one. | Default consequences are attributable and curable. | [[finance#Obligations, tax, and bankruptcy]] |
| FIN-07 | Include overdue items in the payable wall with their overdue flag. | `Observation.cashFlow` shows the most urgent payables. | [[finance#Obligations, tax, and bankruptcy]], [[tools#Observations]] |
| FIN-08 | Contract delivery: catch only documented refusals; rethrow engine faults. Buyback settles through `payOrAccrue`; service or delete the lien item. | Engine faults are not priced as seller default; cash cannot go arbitrarily negative. | [[marketing-channels#Forward contracts and collections]] |
| FIN-09 | Remove property tax from `accruedLiabilitiesCents` (already inside liquidation obligations). | Terminal payout subtracts it once. | [[scoring#NAV and outcomes]], [[finance#Obligations, tax, and bankruptcy]] |
| FIN-10 | Fix the delivery-miss ledger bookkeeping (track the unpaid remainder or drop it) and release ornamental futures margin on expiry. | Ledger mirrors state; no stranded margin. | [[events-markets#Contracts and futures]], [[finance#Ledger]] |
| MKT-01 | One grain-temperature authority for silo-heating risk (probe or explicit provisional), reused by the sales readout (20 °C vs 25 °C). | One number everywhere. | [[crop-operations#Hauling and storage]], [[marketing-channels#Elevator and freight]] |
| MKT-02 | Fix staged outdoor lot branch order so wet lots are priced correctly. | Staged lots get the real spoilage rate. | [[crop-operations#Hauling and storage]] |
| MKT-03 | Zoned harvest must apply the soil-class ceiling (parity with whole-field). | Same factor on both paths. | [[crops#Yield and harvest]], [[spatial-realism#Field zones]] |
| MKT-04 | Insurance planted acres require `plantingYear === current`. | A stale stand cannot raise the indemnity. | [[information-programs#Insurance]] |

### WS-J Land, water, crops

| Task | What | Acceptance | lat.md |
|---|---|---|---|
| LAND-01 | Fix the one-based→zero-based ordinal inversion in harvest-moisture drydown (or use `absoluteRunDay` everywhere). | Round-trip property holds; moisture matches the intended day. | [[crop-operations#Valuation and moisture]], [[simulation#Absolute day and horizons]] |
| LAND-02 | Guard the zero-interval rotation division. | No NaN from a legal double-crop. | [[crops#Crop quality and rotation memory]] |
| LAND-03 | Gate the roll penalty on `rollLegAvailable`. | One priced roll per stand. | [[crops#Tillage strategy and field plans]] |
| LAND-04 | Grazing-days: convert acres to hectares. | Readout matches `grazing.ts`. | [[livestock-systems#Housing and grazing]], [[core-primitives#Units]] |
| LAND-05 | Water: no free default well/right that outclasses priced sources; apply the surface drought cut to held rights; re-purchase must not reset used ML. | Buying and conserving water both pay. | [[land-water#Water rights]], [[land-water#Irrigation timing]] |
| LAND-06 | Make heat-dome/flowering-heat and HPAI thresholds reachable or publish them as declared-only metadata (the extremes pattern already exists). | A calibrated threshold is reachable or explicitly declared. | [[weather#Daily weather]], [[events-markets#Events]] |

---

## 5. P2 tasks (evidence and ranking)

| Task | What | Acceptance | lat.md |
|---|---|---|---|
| MEAS-01 | Independent V10 verifier and rankability that rejects mixed provenance/ruleset/cell-size/fidelity. | A mixed board cannot publish. | [[scoring#Rankability and validity gates]] |
| MEAS-02 | Detect adapter drift across six provenance dimensions and force a new leaderboard row. | A changed model/config never merges with an old row. | [[validity-evidence#Archive and drift comparison]] |
| MEAS-03 | Horizon decision: keep 365 scored days but publish the boundary in every report mentioning perennials/winter wheat, or add an unscored multi-season mode. | No report implies in-year monetization that cannot happen. | [[simulation#Absolute day and horizons]], [[core-primitives#Calendar]] |
| MEAS-04 | Performance: profile the 1 m Night tick, publish p50/p95, and either raise the budget with a target date or optimise the close. | The budget is achieved or honestly re-set. | [[validity#Calibration and performance]] |

## 6. P3 UI tasks (Astro + Elysia)

| Task | What | Acceptance | lat.md |
|---|---|---|---|
| UI-01 | Projection audit: diff every `Observation`/`TurnContext` field against rendered components; produce a checked list. | Every published field is rendered or explicitly "not published with reason". | [[operator-dashboard#Server evidence]], [[web-client]] |
| UI-02 | Close the biggest projection misses in one Elysia pass (cure/clamp clocks, grade/moisture/premium stacks, poultry next actions, NPC demand, beneficial views, runoff, weather on the desk, withdrawal clocks). | Dozens of findings close with one change. | [[operator-dashboard#Protocol and errors]], [[web-client#API client and state]] |
| UI-03 | One shared receipt component: itemised before→after cash, settled vs estimate, unit labels, per-call batch fate. | Every mutation shows a reconcilable receipt. | [[web-client#Game logic]], [[tools#Dispatcher sessions]] |
| UI-04 | One "not published" primitive: unknown is never 0; stale quotes are marked; disabled options keep their reason. | A grep test finds no `?? 0` on published-or-absent values in game modules. | [[web-client#Honest formatting]], [[crop-operations#Valuation and moisture]] |
| UI-05 | Raw id/tool-name removal: one label map; `get_elevator_slots`, `husbandry_task`, colony/lot ids replaced by player words. | No raw engine id on a player surface (test). | [[web-client#Tool labels]], [[providers#Agent observability]] |
| UI-06 | Clock component: PHI/REI/plant-back, margin calls, insurance windows, delivery/contract expiry, with days remaining and an enabling action. | Every clock on every surface shares one renderer and one source. | [[tools#Observations]], [[information-programs#Insurance]] |
| UI-07 | History/audit surfaces: per-entity history, decision trace, AI cockpit replay. | A player can answer "what happened and why" from the UI. | [[web-client#Islands and pages]], [[runner-internals#Replay timelines and perturbation]] |
| UI-08 | Accessibility gate: axe and 360 px as CI failures; 44 px targets; keyboard paths; tablist arrows; reduced motion. | All desks pass the automated a11y gate. | [[web-client#Components]], [[testing#Architecture and size gates]] |
| UI-09 | Teaching batch: glossary entries, hints, empty states, tutorial beats for new systems. | Every new mechanic has copy in `language.ts` and a glossary entry. |
| UI-10 | Season recap per enterprise: settled vs estimated money, decisions, and no claimed counterfactual the engine did not run. | The recap is honest and complete per enterprise. | [[validity-evidence#Counterfactual lens harness]] |
| UI-11 | Form/schema parity in the client: bounded inputs, pickers instead of free text, and no argument the tool will reject. | Every form can produce a call the engine accepts. | [[tool-domains#Schema fallbacks]], [[web-client#Shared helpers]] |

## 7. Deferred tuning tasks (Phase 6, back of the queue)

| Task | What | lat.md |
|---|---|---|
| TUNE-01 | Build fixed-seed economics lanes per enterprise on the lens harness. | [[scoring#Evidence and counterfactual lanes]], [[validity-evidence#Counterfactual lens harness]] |
| TUNE-02 | Swap catalog/engine economic values until the reference year and every lane are profitable within band; review each band. | [[catalog#Catalog bundle]], [[validity#Calibration and performance]] |
| TUNE-03 | Close calibration blockers and add retrieval-backing to register rows. | [[validity#Machine-readable acceptance blockers]], [[catalog-domains#Registers and realism data]] |

---

## 8. Cross-check: are the ideas right? (verdict per idea group)

Double-checking every major idea in `hmm/` against lat.md's own rules. **Keep** = correct and well-founded; **Adjust** = right direction, wrong detail; **Drop** = not warranted.

| Idea | Verdict | Why (with lat.md) |
|---|---|---|
| Seal binds the full scored tuple | **Keep** | lat.md already says a seal must not be transplantable ([[runner-internals#Results and provenance]]); binding provenance alone does not achieve it. |
| Remove `archivePath` from the scored seal | **Adjust** | [[provenance-integrity#Manifest and result sealing]] says the local seal is *deliberately operator-local* and binds `archivePath`; the real defects are the contradictory "reproducible across machines" comment and resume depending on an absolute path. Fix = correct the claim (the portable seal is the cross-machine artifact) and make resume path-relative; keep the local seal as designed. |
| Verify `archiveDigest`/`archiveContentSeal` on read | **Keep** | [[provenance-integrity]]: readers re-derive rather than trust. |
| Hash the operator evidence file | **Keep** | [[catalog-domains#Registers and realism data]] says the hash binds the file; a declared field is self-attestation. |
| Seed-disclosure guard by shape | **Keep** | [[provenance-integrity#Manifest and result sealing]]: disclosure permits a commitment, never the seed. |
| Wire attempts into V1 | **Keep** | [[validity#Independent verifiers]] requires verifiers to recompute real evidence; no caller supplies attempts today. |
| Strict profile on release | **Keep** | [[validity#Default and strict publication profiles]] defines strict as the complete set; a release that skips V10-V12 is not the advertised rigour. |
| Register all handler codes | **Keep** | [[error-model#Tool result codes]] is a closed vocabulary; the dispatcher treats unregistered codes as harness faults. |
| `dry_run` parity | **Keep** | [[tool-domains#Dry run]]: the schema must agree with dispatch. |
| Fix cap/invariant mismatches | **Keep** | [[invariants#Invariant hub]]: the hub defines a valid state; live writers must stay inside it. |
| Add invariant validators for unvalidated seams | **Keep** | The hub header itself demands a validator or documented exemption per seam. |
| Batch rollback | **Adjust** | Two test specs and the code say independent/per-call atomic; only [[tools#Dispatcher sessions]] says batch rollback. Recommended: update the doc and delete the unused restore path (or wire it if rollback is a product requirement). |
| Settle the Night grid quarter | **Keep, with care** | It changes every grid hash: apply the change as one reviewed physics change with golden/reference regeneration per [[testing#Golden runs]]. Do not simply divide by 3, which would misstate the annual nutrient budget ([[spatial-internals#Cell kernels]]). |
| Fix per-tick 4× rates | **Keep** | lat.md describes daily rates with quarter-day settlement ([[simulation#Phase clock]], [[crops#Soil]]). One sweep with an annual-budget test. |
| Predation write-off | **Keep** | [[livestock-systems#Predation and barn hygiene]] plus [[finance#Ledger]]: a removal must move book value and the ledger. |
| Dry-off 245 | **Keep** | [[livestock#Dairy and processing]]: 305-day lactation with 60-day dry-off ⇒ 245 is the trigger; the 305 alert is the outlier. |
| Bloom calendar conversion | **Keep** | [[core-primitives#Calendar]]: the crop year is March-February, so month/day windows need conversion. |
| Multi-year horizon: extend | **Adjust** | [[core-primitives#Calendar]] and [[simulation#Absolute day and horizons]] freeze 365 days as the scored horizon. Recommended: keep 365 scored, add an unscored multi-season mode and disclose the boundary, rather than lengthening the scored run. |
| Economics lanes now | **Drop (deferred)** | Product decision: back of the queue. Keep only P2-11 tuning readiness active. |
| Tuning readiness (catalog-driven constants) | **Keep** | [[catalog#Catalog bundle]] and [[design-decisions#Realism behind data presence]] make the catalog the value authority; hard-coded literals block a later safe retune. |
| UI projection audit before new UI | **Keep** | [[web-client]] and [[operator-dashboard]]: the client reads the protocol, and the protocol must publish what the desk needs. |
| Shared receipt/"not published"/clock/label components | **Keep** | Matches [[web-client#Game logic]]'s "honest formatting" and the repeated "never reconstruct a value" principle in the reports. |
| Accessibility as a CI gate | **Keep** | [[testing#Architecture and size gates]] already gate structure; a11y was the repeated serious axe finding. |

No idea in the set is internally contradictory after the adjustments above; the one genuinely contested item (batch rollback) is resolved by preferring the code + two specs + the changelog over a single stale doc sentence.

## 9. lat.md reference index

Docs referenced above, grouped for implementers:

- **Architecture & principles**: [[architecture]], [[design-decisions]], [[simulation]], [[state-model]], [[invariants]], [[glossary]]
- **Scoring & validity**: [[scoring]], [[validity]], [[validity-evidence]], [[provenance-integrity]]
- **Persistence**: [[persistence]], [[persistence-formats]]
- **Spatial**: [[spatial-realism]], [[spatial-internals]]
- **Domains**: [[crops]], [[crop-operations]], [[livestock]], [[livestock-systems]], [[nutrient-herd-detail]], [[finance]], [[finance-night]], [[events-markets]], [[marketing-channels]], [[land-water]], [[scheduler]], [[machinery-labor]], [[environmental-systems]], [[compliance-trade]], [[community-welfare]], [[information-programs]], [[enterprise-economics]], [[engine-support]]
- **Agent/tools**: [[tools]], [[tool-domains]], [[tool-catalog]], [[tool-plumbing]], [[error-model]], [[agent-memory]], [[runner-internals]], [[runner-scripts]], [[season-workflows]], [[providers]], [[public-api]], [[api-barrels]]
- **Data**: [[catalog]], [[catalog-domains]], [[catalog-loaders]]
- **UI/ops**: [[operator-dashboard]], [[web-client]]
- **Process**: [[testing]], [[scripts-and-tooling]], [[lat.md]]
