# FarmBench — Engineering Audit and Constructive Critique

**Document type:** Independent technical review / report-card assessment
**Scope:** `lat.md/` knowledge graph and `src/farmbench/` implementation
**Exclusions (by request):** security review, test-suite execution, and any proposal to remove or downscope existing functionality
**Status:** Baseline audit completed; improvement batches implemented in phases (see `implementation-plan.md`)

---

## 1. Executive summary

FarmBench is an unusually ambitious and unusually well-documented long-horizon farming simulation benchmark. Its implementation spans a deterministic phase engine, an eight-hundred-plus tool registry, a full double-entry financial system with an ordered night-settlement chain, a fifty-plus-domain simulation model (soil, crops, livestock, weather, machinery, pests, manure, markets, insurance, compliance, community, and information), a versioned SQLite persistence layer with hash-bound archives, provider adapters, season orchestration, and an extensive validity and adversarial-testing apparatus (V1–V13 publication gates, a 20,000-example nightly harness, zero-profit exploit bots, metamorphic relations, counterfactual lenses, and capability probes).

The engineering quality is, on the whole, high. Determinism is treated as a first-class property with stateless seed-addressed randomness, canonical UTF-16 hashing, frozen system ordering, and explicit comparability contracts. The project's self-documentation is candid to a rare degree: nearly every weakness is named in the knowledge graph, with the responsible symbol linked. This audit leans heavily on those admissions rather than on speculation.

The central finding is that **the benchmark's design is considerably stronger than its current realized state**. The dominant weaknesses are not missing features but *unrealized wiring, weak external calibration, and process gates that are computed but not enforced*. In particular:

1. No published 365-day reference seed is profitable, so the benchmark cannot yet demonstrate that skilled management improves profit.
2. A large fraction of advertised helpers are explicitly advisory, report/test-only, or intentionally unwired, and the public API makes them reachable — so API surface overstates live capability.
3. Publication gates V10–V12 can be silently omitted, and evidence completeness historically required only nine results while ten gates are mandatory.
4. The provenance seal is admittedly not recomputable on another machine, contradicting a sibling claim of cross-machine reproducibility.
5. Calibration is largely provisional, single-station, and sometimes source-less; several 365-day-infeasible rules are shortened rather than carried.
6. Import-cycle, architecture-layer, file-size, and other gates are ratchets or advisory checks, leaving the global `check` red at baseline.
7. Documentation contains internal contradictions and generated-spec placeholders that undercut an otherwise excellent machine-checked documentation contract.

None of these require deleting capability to fix. The accompanying `implementation-plan.md` proposes additive remedies and records their implementation status.

---

## 2. How the system is built and wired

### 2.1 Layering and enforcement

The architectural order is `core < catalog < engine < {tools, runner} < {providers, season} < cli/public`, with `persistence` and `validity` as cross-cutting leaf consumers. The engine has an explicit denylist of upward segments (`tools`, `providers`, `runner`, `observe`, `persistence`, `season`, `validity`, `cli`). `scripts/check-architecture.ts` encodes this in `LAYER_ORDER` and `LAYER_RANKS`, but only the engine hop is enforced; higher-layer rules are computed for tests only. `check-import-cycles.ts` still reports engine strongly connected components, and `design-decisions.md` explicitly labels acyclicity "deferred rather than enforced."

*Assessment:* clear and well-reasoned layering, under-enforced. Grade **C+**.

### 2.2 Simulation lifecycle

A tick is one phase. `PHASE_WINDOWS` defines morning (06–12, five rounds), afternoon (12–17, four), evening (17–21, four), and night (21–06, non-interactive), plus three reflection rounds for a 16-round daily ceiling. `runTick` advances the clock first, passes the pre-advance clock as `completedClock` to the just-closed phase, runs twelve physics systems in `CANONICAL_SYSTEM_ORDER`, and checks invariants. Only evening closes markets; only night settles finance (`createFinanceSystem`, more than twenty ordered passes whose order is part of run identity).

`assertSameSystemSet` rejects any missing or extra system before state changes. `mixedRulesetRejection` is documented as a no-op defensive guard — a single ruleset means there is no alternate set to reject, so the practical comparability guarantee rests on the leaderboard and the canonical system order.

Default invariant validation runs at night only: "the default season scans every subsystem once per day rather than on all 1,460 ticks." This motivated Batch 1's cheap opt-in summary tier.

### 2.3 Determinism

Randomness uses roughly eighty named streams in `core/rng.ts`; each draw is keyed by `(seed, stream, day, phase, index)` with a BLAKE2b domain tag, so one draw cannot consume another's sequence. `canonicalHash` in `core/canonical.ts` hashes a domain-prefixed, UTF-16-key-sorted JSON representation and rejects non-finite or unsafe numbers, cycles, symbols, accessors, and non-plain prototypes. `compareCodeUnits` deliberately avoids locale-sensitive `localeCompare`. `createRun`/`endPhase`/`snapshot` in `engine/facade.ts` anchor the lifecycle; `invokeTool` in `runner/dispatcher.ts` anchors tool invocation.

Immutability remains a caller contract: cached hashing "relies on the engine never mutating a shared subtree in place — an in-place edit of a cached object would leave a stale digest, a caller contract rather than a hash-level guarantee." `createSession` adds a `marketRhythm` stamp so session-backed states hash differently from raw `createRun` states — a documented entry-path inconsistency.

*Assessment:* excellent in design, with two acknowledged caveats. Grade **A−**.

### 2.4 State model and invariants

`FarmState = FarmCore & Partial<ExtendedFarmSystems>` with `schemaVersion === 1`. Extended seams are canonically omitted when absent, so realism data does not shift standard hashes. `assertStateInvariants` is a single fail-fast composition root that validates shape, bounds, uniqueness, date ordering, and cross-field arithmetic but never repairs state, failing with subsystem-specific `TypeError`s. Optional seams "return early when absent," which keeps standard openings valid but leaves absent seams unvalidated by construction.

*Assessment:* comprehensive and disciplined. Grade **B+**.

### 2.5 Tools, catalog, and public API

`TOOL_REGISTRY` is the immutable superset, `availableToolsForState` narrows by phase and state, and `invokeTool` decides admission at call time. Handlers never write live state directly: they return a replacement `FarmState` that the dispatcher commits after validation and idempotency checks. `invokeBatch` caps twelve calls per round and rolls back state and transcript together on the first failure. Dry runs deep-clone state via `structuredClone` and return a preview digest.

Catalogs are hashed bundles: per-file TypeBox/Ajv shape validation plus whole-bundle cross-reference checks at assembly. `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` tag uncalibrated values, though source URLs are "null until a real retrieval is recorded."

The public API is static re-export facet lists pinned by a generated manifest. `api-barrels.md` claims fourteen root facets; `public-api.md` claims eleven. The barrel gate checks the aggregate ops surface against root, not each individual facet, and deep imports bypass the contract.

*Assessment:* strong mechanics, overstated liveness. Grade **C+** for wired-ness, **A−** for error taxonomy.

### 2.6 Persistence and provenance

`RunStore` is versioned SQLite (WAL, `synchronous = FULL`, migrations v1→v10) with per-row hashes; `commitPhase` writes day log, snapshot, transcript, and grid rows in one transaction. `buildRunArchive` folds WAL back into the database, excludes volatile files, and hashes sorted `(path, size, hash)` triples into a root hash. `parsePersistedState` checks load-bearing fields only; tamper detection relies on the stored `state_hash`.

Two hash families coexist: domain-prefixed canonical JSON for scored state, and byte/stream hashes for archives. The provenance contradiction is documented in `provenance-integrity.md` ("a seed's seal reproduces across machines") versus `code-quality-improvements.md` (the projection binds `archivePath`, diagnostics, warnings, operator telemetry, and seed, "so a seal is not yet recomputable on another `dataDir` or machine").

*Assessment:* strong chains, portability gap. Grade **B+**; Batch 1 adds a portable companion digest.

### 2.7 Validity and evaluation

`evaluateValidityGates` emits V1–V9 and V13 unconditionally and V10–V12 only when evidence is supplied. V1 recomputes seed-set hashes and fairness knobs; V2/V3 require archive checksums, required records, report/score agreement, and a non-empty verifier root; V4 scoring, V5 horizon, V6 exploits, V7 dominance (minimum four strategies × four seeds), V8 calibration with waivers, V9 tool-boundary security, V13 coverage. `validityEvidenceComplete` historically required "at least nine gate results," while ten are described as mandatory. `MIN_RANKED_ATTEMPTS = 5`; V10 is conditional.

The nightly harness runs 20,000 seeded examples across four probe families, with a `requireMinimums` flag that "defaults false so fast development runs stay usable while the release gate passes true." Exploit bots enforce a zero-profit margin rule; twelve metamorphic relations cover monotonicity and friction properties; 120 counterfactual lenses price advisory seams through nearest live proxies.

*Assessment:* best-in-class design, conditional enforcement. Grade **A−** for design, **B** for nightly.

### 2.8 How a run executes

`farmbench run` defaults to a no-op 365-day advance through the dispatcher. The scripted driver (`--driver scripted_farm_year`) drives public tools: it repairs grounded machinery, borrows an operating reserve (throwing on failure so a hidden bailout cannot mask losses), plants and tends crops, dries wet grain via `manage_storage dry_batch`, and sells via `sell_spot` with haul scheduled — "without drying and delivery the elevator rejects every lot and crop revenue stays at zero." Each phase commit binds state hash, transcript slice, and grid delta atomically. `ScriptedRunResult` reports `finalHash`, NAV, score, and harvest/sale accounting.

An AI run adds provider preflight, a common committed seed set, prompt construction from `buildObservation` plus phase-visible tool schemas, bounded context sizing, fenced or native tool calls dispatched through `invokeBatch`, failure classification, attempt journaling, archive sealing, and leaderboard filtering through `isRankable`. Provider adapters "never touch farm state."

---

## 3. Report card

Grades describe the current implemented state, not the design ambition. "Uplift" points to the concrete lever in the implementation plan.

| # | Aspect | Grade | Basis | Uplift lever |
|---|---|---|---|---|
| 1 | Determinism and replay | A− | Seed-addressed stateless draws; canonical hashing; stream-isolation proof | Checked immutability in dev builds |
| 2 | Error taxonomy | A− | Closed 39-code vocabulary, typed origins, redaction | Schema rollout report |
| 3 | Test breadth and pinning | A | Thousands of cases; 1,460-phase golden; worker parity | Align parity with the live night-close path |
| 4 | Exploit / metamorphic testing | A− | Zero-profit bots, 12 relations, fail-closed coverage | Agent-level adversarial probes |
| 5 | Publication gate design | A− | Ten always-on gates, mandatory verifiers | Strict profile requiring V10–V13 |
| 6 | Nightly harness | B | 20,000 seeded examples, four families | Minimums in release profile |
| 7 | Scalability / resource discipline | B+ | Bounded caches, LOD ladder, memory ceilings | Consume reserved grid layers |
| 8 | Evidence verifiability | B+ | Recomputed roots, seals, canonical hashing | Portable seal |
| 9 | Invariant coverage | B+ | Fail-fast hub with subsystem attribution | Cheap per-tick summary tier |
| 10 | Agent observability under truncation | B+ | Critical alerts, enabling tools, 4,000-char floor | Wider opportunity slice; persistent events |
| 11 | Spatial realism fidelity | B | 1 m grid, zones, kernels, sharded parity | Only five of eighteen rasters live |
| 12 | Weather realism | B | Ames anchor, Markov regimes, field effects | Second station; live wet gate |
| 13 | Finance and settlement depth | B+ | Double-entry ledger, ordered night chain, covenants | Wire orphan NAV buckets |
| 14 | Counterfactual evidence | B− | 120 paired lenses, 24 proxy lanes | Multi-seed sweep; execute proxy steps |
| 15 | Readiness-audit methodology | B | Hundreds of source-first severity-ranked audits | Runtime re-probe a severity sample |
| 16 | Remediation follow-through | B− | Critical mint/crash defects closed across waves | Track residuals with named symbols |
| 17 | Calibration rigor | C | 50 % tolerance bands, single station, no source URLs | Source values; publish evidence status |
| 18 | Baselines and comparability | C+ | Recomputed bidirectional profitability flags | Separate profitable stress reference |
| 19 | Errata and retention discipline | C+ | E1–E4 policy; replacement-only retention | Record a real erratum |
| 20 | Architecture / boundary enforcement | C+ | Layer table, engine-hop gate, cycle detector | Enforce full table; repair cycles |
| 21 | Wired-ness of helper surfaces | C+ | Advisory-only, unwired, report-only helpers | Authority/liveness map |
| 22 | Documentation and spec hygiene | C | Bidirectional links, generated specs | Reconcile contradictions; clean placeholders |
| 23 | CI and gate greenness | F | Cycles, stale baselines, fixture/import failures | Tracked remediation section |

---

## 4. Detailed critiques and proposed fixes

### 4.1 No profitable operating point — critical

All three published seeds are deeply unprofitable (−23,045,970, −27,508,202, −16,597,981 cents). The `PUBLISHED_PROFITABILITY_FLOOR_CENTS` is 1, and the counterfactual harness admits it "grades lenses on a losing seed rather than refusing to." No calibrated yield or fixed-cost basis exists, and several calibration bands carry `tolerancePct: 50` with low confidence.

**Consequence:** a benchmark that only ranks degrees of loss cannot show that a capable agent is distinguishable from an incapable one in the dimension that matters — profitable stewardship.

**Proposed fix (additive):** publish a separately labelled *stress-reference* artifact with a profitable seed derived from documented, source-backed yield and cost bands, kept out of the frozen reference file. Add a machine-readable `evidenceStatus` field to advisories so an agent can tell provisional from calibrated values. Version-tag historical manifests so the land-enterprise NAV change does not silently break comparability.

### 4.2 Advisory, unwired, and reserved surfaces — high

The graph repeatedly uses the phrases "advisory only: it has no production caller," "@intentional-unwired," "report/test-only," "memo_only," "a recorded WONT-WIRE non-decision," and "reserved storage until a kernel consumes them." Eighteen grid rasters are allocated, seeded, hashed, and snapshotted while only N/P/K, moisture, and compaction are advanced; `sprayDepositCell`, `waterStressFactor`, `lodgingLossFactor`, `projectWeedSeedbank`, `standardCellWeatherFor`, `zoneCropValues`, `toCanonical`, `commitSeasonSeed`, and `roadClosureDecision` are among the named non-live helpers. Public API facets make all of them reachable.

**Consequence:** the public API overstates implemented behavior; remediation waves repeatedly re-discover the same seams.

**Proposed fix (additive):** a machine-readable authority/liveness registry classifying each helper as `settlement`, `advisory-with-caller`, `advisory-no-caller`, or `unwired`, surfaced through the validity capability report and documentation generator. Implemented in Batch 1 (see plan).

### 4.3 Conditional gates and evidence completeness — high

"A missing gate section is rendered as a failing gate, not skipped," yet V10–V12 are emitted only when their sections are supplied and `buildValidityEvidence` "simply omits absent sections." `validityEvidenceComplete` requires only "at least nine gate results." Nightly `requireMinimums` defaults false. `sealSeasonArchives` hashes real bytes only when a reader is supplied; otherwise it hashes the path.

**Consequence:** local green checks are weaker than release checks, and a submission can be structurally complete while missing three gates.

**Proposed fix (additive):** a named *strict release profile* requiring all thirteen gate ids and minimum nightly samples, while leaving conditional gates available for development. Implemented in Batch 1.

### 4.4 Seal portability contradiction — high

One document asserts cross-machine seal reproducibility; another concedes that operator-local `archivePath`, diagnostics, warnings, telemetry, and seed remain in the scored projection, so the seal is "not yet recomputable on another `dataDir` or machine." Excluding them needs a canonical-version bump and golden regeneration.

**Proposed fix (additive without a version bump):** compute a *portable companion digest* over an explicit allowlist of stable scored fields and publish it alongside the local seal, leaving every existing digest byte-identical. Implemented in Batch 1. A future canonical-version bump can then promote the portable digest to the primary seal.

### 4.5 Weak external calibration — high

Provisional values are pervasive: `nutrientCalibrationHooks`, specialty-crop bands, strawberry/perennial estimates, `SOIL_TEST_ERROR_MODEL` with "no source URLs," beneficial and wildlife bands, genetics EPD placeholders, competitor economics placeholders, the single Ames/ISU weather anchor at fixed 42°N, a `variable` regime that "deliberately resolves to neutral," and a wet-trafficability threshold "rarely reached." A past P/K trigger pair "was unreachable on a normally calibrated field."

**Proposed fix (additive):** add a second regional weather anchor, make the `variable` regime genuinely variable, calibrate the wet gate, and publish `evidenceStatus` in agent-facing readouts. Source one calibration band end-to-end as a template for the rest. This is a multi-day data task; the plan records it as a follow-on wave rather than pretending it is done.

### 4.6 Architecture, cycles, and red gates — medium-high

The architecture gate enforces one hop of a nine-layer table; `check-import-cycles.ts` fails on engine SCCs; file length is a grandfathered ratchet; the full suite has a pre-existing exploit-probe fixture failure; and external `v6-*` files have broken relative imports. Multiple documents claim "current implemented state" while disagreeing on suite status.

**Proposed fix (additive):** a tracked `CI-health` section in the graph naming each red gate with owner symbol and acceptance criterion, without weakening assertions. Extending enforcement itself lives in `scripts/`, which is outside this pass's authorized scope; only the tracking is done here.

### 4.7 Capacity and settlement bypasses — medium

Feeding, watering, and herd-work tools mutate herd state directly, bypassing capacity accounting. Foreman span of control is "an open design item, not shipped behavior." Chore hours are displayed but not deducted from schedulable capacity. Deferred-upkeep debt is cosmetic in the standard path. Forced-liquidation windows publish a deadline without posting a haircut; scoring is deliberately lien-agnostic (LC-16).

**Proposed fix (additive):** opt-in chore-capacity accounting and a forced-window posting seam, both default-off so hashes stay stable. The chore-capacity helper is implemented in Batch 2.

### 4.8 Horizon-infeasible rules — medium

The three-year organic transition cannot pay inside 365 days, so a bespoke zero-year transitional definition exists. Lime staleness uses a within-horizon window with `paybackBeyondHorizon`; ecosystem contracts are shortened to one year "so settlement is reachable in a season"; multi-decade forestry is excluded.

**Proposed fix (additive):** multi-year carry-over supports via a documented seam, and explicit `paybackBeyondHorizon` disclosure wherever a rule is shortened.

### 4.9 Source-only audits — medium

Four remediation documents say no live provider, dispatcher probe, or full suite was re-run, and "a source-only audit never claims runtime success." Prompt/folder count mismatches (59/55, 69/58, 106/102) are stated without explanation.

**Proposed fix (additive):** runtime re-probe a severity sample of high-impact fixes with fixed-seed dispatcher replay, and publish a prompt-to-folder mapping index marking authored-but-not-audited prompts explicitly.

### 4.10 Documentation contradictions and hygiene — medium

Facet counts disagree (eleven vs fourteen); observability has three levels in scenario rules and four in provider code; `assertScenarioRulesImmutable` is described both as the authoritative guard and as having no internal caller; seed-set policy has two descriptions; generated specs contain unresolved `${...}` placeholders, empty `()` headings, and a missing `unit.md` frontmatter.

**Proposed fix (additive):** one authoritative statement per disputed fact with cross-links, plus a lint for placeholder text. Batch 3 handles documentation reconciliation.

---

## 5. Cross-cutting root causes

1. **Opt-in seams without a completion registry.** Dozens of helpers are unwired, advisory, or provisional with no single classification, so reachability is mistaken for liveness. *Addressed in Batch 1.*
2. **Process gates are ratchets, not blockers.** Cycle, file-size, unused-export, and calibration gates are computed but relaxed to baselines or warnings; stale baselines keep the global gate red. *Tracked in the plan; enforcement is outside this pass's file scope.*
3. **Comparability is versioned in prose, not in one profile.** Seed-set policy, seal strength, gate minimums, and catalog authority each have two described modes. *Strict release profile added in Batch 1.*

---

## 6. What was deliberately not criticized

Per the brief, the following were excluded: security hardening of a locally run trusted script, test-suite execution or coverage expansion (except where a large new feature would warrant a test), and any suggestion to delete or downscope functionality. Several apparent "overengineering" observations were therefore converted into *wiring and calibration* improvements rather than removals — for example, the eighteen reserved grid rasters are proposed for consumption by new kernels, not deletion.
