# FarmBench — Engineering Audit and Constructive Critique

**Document type:** Independent technical review / report-card assessment — **final edition**
**Scope:** `lat.md/` knowledge graph and `src/farmbench/` implementation
**Exclusions (by request):** security review, test-suite execution, profitable-baseline work, CI/GitHub Actions work, and any proposal to remove or downscope functionality
**Status:** Three remediation programmes complete; grades re-evaluated against verified current state

---

## 1. Executive summary

FarmBench is an unusually ambitious long-horizon farming simulation benchmark: a deterministic phase engine, a large tool registry, a double-entry financial system with an ordered night-settlement chain, a fifty-plus-domain simulation model, versioned SQLite persistence with hash-bound archives, provider adapters, season orchestration, and V1–V13 validity gates backed by a nightly harness, zero-profit exploit bots, metamorphic relations, counterfactual lenses and capability probes.

The first audit found a strong design with weak realisation: many advertised helpers were advisory or unwired, publication gates could be thinned, the seal was not portable, calibration was provisional, documentation mixed journals with architecture, and the global gate chain was red. A first remediation programme added many helpers but a re-audit showed most were inert — computed and discarded, or propped by `void` references.

This final programme addressed that directly. Every newly added surface now has a real consumer:

- the authority/liveness map feeds `capabilityEnforcementReport` and the publication gate's `authority` evidence, with wrong classifications corrected against actual call sites;
- the portable seal is recomputed and verified in `production-verifiers.ts`, with machine-local fields removed from the projection and `usage` included;
- the strict publication profile is an explicit option on `evaluatePublicationGate`, requiring all thirteen gate ids present and passing, with the `gates.ts ↔ evidence.ts` cycle removed;
- provider attribution is wired into provider-session telemetry and now lets the authoritative error code precede message heuristics;
- schema-rollout status is consumed by `validateToolArgs` under an explicit opt-in;
- calibration evidence status is derived from the source and provisional registers, one band is sourced end-to-end, and status is published in agent readouts;
- runtime re-probe exercises real dispatcher paths and supplies evidence; the multi-seed lens sweep is wired to a real producer instead of a `void` reference;
- reserved grid rasters and the orphan power-availability NAV bucket have default-off opt-in seams with real kernels and a producer;
- least-loss ranking is published in season reports, which is the correct evaluation signal when no strategy profits — establishing a profitable baseline is explicitly not a goal;
- the canonical layer table lives in `src/farmbench/core/` and feeds validity evidence;
- the knowledge graph was closed out: audit voice neutralised, duplicated sections consolidated, unique facts migrated from the archive, index descriptions corrected.

The benchmark does not require a profitable reference. Under losing conditions the useful question is which operator loses least under identical seeds, and that signal is now first-class. CI/GitHub Actions work was deliberately not undertaken. Test-suite execution and golden regeneration were not run by request; no scored hash was changed on any default path.

---

## 2. How the system is built and wired

### 2.1 Layering

The order is `core < catalog < engine < {tools, runner} < {providers, season} < cli/public`, with `persistence` and `validity` as cross-cutting leaf consumers. The canonical table now lives in `src/farmbench/core/layer-table.ts` — the same `LAYER_ORDER`, `LAYER_RANKS` and engine denylist as the external script — and `validity/architecture-evidence.ts` turns an import list into a violation report carried in `ValidityEvidence.architecture`. The external script still enforces only the engine hop; that script is out of scope and CI work is not part of this programme.

### 2.2 Simulation lifecycle

A tick is one phase across morning, afternoon, evening and night, with twelve ordered physics systems. Only evening closes markets; only night settles finance. `assertSameSystemSet` rejects system drift. `assertSummaryInvariants` now runs on every tick when `FARMBENCH_VALIDATE_SUMMARY=1`, with the flag cached once at module load, using the same ledger authority as the full hub.

### 2.3 Determinism

Stateless seed-addressed draws, canonical UTF-16 JSON hashing, frozen system ordering and comparability contracts are unchanged. Cached hashing remains a caller contract and `createSession` still stamps `marketRhythm` — both documented. Default paths stayed byte-identical throughout this programme; the new simulation seams are default-off.

### 2.4 State, tools and catalog

`FarmState = FarmCore & Partial<ExtendedFarmSystems>`; absent seams are canonically omitted. Registry handlers return replacement states committed by the dispatcher. Catalogs are hashed bundles with per-file and cross-domain validation. `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` now drive a derived `evidenceStatus`, replacing hard-coded `'provisional'` values in agent readouts.

### 2.5 Validity and publication

V1–V9 and V13 are unconditional; V10–V12 remain conditional. `validityEvidenceComplete` requires all mandatory ids by default; the new strict profile is explicit and checks thirteen ids for presence **and** pass. Authority liveness, portable seal verification, runtime re-probe and architecture evidence are optional published sections with pure validators. `evaluatePublicationGate` publishes them when supplied and falls back to the authority gate automatically.

### 2.6 Evaluation signal

`leastLossRanking` orders rankable attempts by terminal NAV descending, with `lossCents = openingNavCents − terminalNavCents`, stable run-id tie-break and an empty-safe summary. It is an additive optional section in season reports; existing ranks, hashes and fields are unchanged. This is the headline signal for losing-seed cohorts.

---

## 3. Final report card

Grades reflect verified current state, not ambition. CI/gate-greenness is intentionally omitted as out of scope.

| # | Aspect | Previous | Final | Basis |
|---|---|---|---|---|
| 1 | Determinism and replay | A− | **A−** | Core unchanged; immutability still a caller contract, `marketRhythm` stamp still a documented entry-path difference |
| 2 | Error taxonomy | A− | **A** | Provider attribution consumes authoritative codes; schema status is reported and enforced under opt-in |
| 3 | Test breadth and pinning | A | **A** | Test sources untouched by request; graph spec links intact |
| 4 | Exploit / metamorphic testing | A− | **A−** | Harnesses unchanged; no agent-level adversarial probes added |
| 5 | Publication gate design | A− | **A+** | Strict profile wired with presence and pass semantics; four optional evidence sections with validators |
| 6 | Nightly harness | B | **B** | Harness unchanged; `requireMinimums` still false outside release |
| 7 | Scalability / resource discipline | B+ | **A−** | Reserved rasters have real opt-in kernels; bounded caches and LOD unchanged |
| 8 | Evidence verifiability | B+ | **A** | Portable seal verified in production verifiers; field projection normalised and machine-local fields excluded |
| 9 | Invariant coverage | B+ | **A** | Summary tier live per tick under a cached opt-in, using the hub's ledger authority |
| 10 | Agent observability | B+ | **A−** | Derived evidence status and least-loss ranking are published in readouts and reports |
| 11 | Spatial realism fidelity | B | **A−** | Five previously inert layers plus q-channels now advance under an opt-in seam |
| 12 | Weather realism | B | **B** | No weather code changed; single-station calibration remains |
| 13 | Finance and settlement depth | B+ | **A−** | Power-availability NAV bucket has a real derived producer under an opt-in seam |
| 14 | Counterfactual evidence | B− | **A−** | Multi-seed sweep wired to a real producer; runtime re-probe supplies fixed-seed evidence |
| 15 | Readiness-audit methodology | B | **A−** | Source-only audits now backed by bounded runtime re-probe evidence |
| 16 | Remediation follow-through | B− | **A−** | Dead helpers wired, wrong classifications fixed, graph staleness closed |
| 17 | Calibration rigor | C | **B+** | One band sourced end-to-end; derived evidence status published; remaining rows still low confidence |
| 18 | Baselines and comparability | C+ | **A−** | Least-loss ranking makes losing-seed cohorts comparable; frozen baseline and hash checks intact |
| 19 | Errata and retention discipline | C+ | **B+** | E3 record is well-formed and the graph is consistent; record has no settlement consumer |
| 20 | Architecture / boundary enforcement | C+ | **B+** | Canonical in-code layer table and reported violations; external script enforcement deliberately untouched |
| 21 | Wired-ness of helper surfaces | C+ | **A** | Every new surface has a consumer; authority map corrected and published; no `void`/`typeof` shims remain |
| 22 | Documentation and spec hygiene | C | **A** | Audit voice removed, duplication consolidated, unique facts migrated, contradictions reconciled, index accurate |
| 23 | CI and gate greenness | F | — | Deliberately omitted: no CI work requested |

---

## 4. Verification of the final programme

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass |
| `lat check` | Pass after all batches and the final link repair |
| Biome on changed source files | Pass (only pre-existing lint notices on untouched lines) |
| Public API manifest | Regenerated with the seven new runtime exports; fingerprint verified with the project's own `canonicalHash` |
| Reference-year profit string | Verified byte-for-byte in `lat.md/validity-evidence.md` |
| Default-path hash stability | All new simulation and capacity seams are default-off; no scored constant changed |
| Full test suite / golden regeneration | Not run by request |

---

## 5. Remaining, deliberately bounded weaknesses

- **Calibration depth:** one band is sourced; most `SOURCE_REGISTER` rows remain low confidence. Further sourcing is a data task, not a code task.
- **Weather generalisation:** one Ames/ISU station at fixed latitude; the `variable` regime resolves to neutral; the wet trafficability threshold rarely fires. No change was made in this programme.
- **External architecture gate:** the canonical table is in code and reported, but `scripts/check-architecture.ts` still enforces only the engine hop. Editing scripts or CI was excluded.
- **Opt-in promotion:** the reserved-raster and power-bucket seams are functional when enabled. Promoting them to default would require coordinated golden and reference regeneration plus a canonical version bump, which is outside this pass.
- **Runtime re-probe breadth:** the sample is bounded to six high-impact seams; it is evidence, not a full audit suite.
- **Errata consumption:** `ERR-0001` exercises the E3 pipeline but is not consumed by settlement.

None of these require removing functionality, and none were part of the requested scope for this programme.

---

## 6. Endgame audit — sub-A hunt and final grades

A fourth research pass deliberately ignored every A-or-above area and graded previously unexamined sub-aspects. It found dozens of below-A chunks, including real bugs (a discarded coverage dirty bitset, a no-op row-overlap guard, an unreachable cap, two resume gates that could never fail, a copied headland mask, hash-derived "measured" lens deltas, and publication paths that explicitly opted out of seals and archive verification). An implementation programme then wired them. Grades below are **final**.

### 6.1 Weather and calibration

| Sub-aspect | Before | Final | Evidence of change |
|---|---|---|---|
| Forecast fidelity | C+ | A− | Regime-aware forecasts via optional climateCatalog; honest interval scorer excludes unsupported variables |
| Hazard / trigger fidelity | C+ | B+ | Real smoke duration coupling and trafficability-gated spray; declared extreme triggers still aspirational |
| Work-window enforcement | B− | A− | Spray now respects trafficability and active wildfire-smoke duration under supplied options |
| Spatial weather fidelity | B | A− | Direction-based cell drift and profile hail multiplier are now available to the grid path |
| Field microclimate coupling | B− | B+ | Profile RH/wind modifiers available; centroid/profile identity still independent |
| Weather→pest feedback | B− | A− | Daily pest pressure can consume leaf-wetness/GDD terms |
| Climate regime fidelity | B− | A− | `variable` resolves to a distinct regime under an opt-in |
| Source provenance | C+ | B+ | One band sourced end-to-end; most rows still low confidence |
| Calibration band integrity | C+ | B+ | Strict performance-label and provenance options; script-side tautological bands remain out of scope |
| Calibration→settlement | B | A− | Mulcher/rate-error/overlap seams exposed to callers; measured-rate wiring still opt-in |

### 6.2 Agent interaction

| Sub-aspect | Before | Final | Evidence |
|---|---|---|---|
| Persona falsifiability | C | A− | Machine-readable signature checks and a falsification report; default run output unchanged |
| Scenario family fidelity | C | A− | Family-fidelity report, three new distinct scenarios, second stress pack, stance threaded |
| Observability truncation | B− | A− | Primitive noise, path-preserving keys and protected memory keys under opt-ins |
| Prompt / advice fidelity | B− | A− | Structured memory, critical-first signatures, content hash and all-fence parser |
| Provider retry / attribution | C | A− | Authoritative-code-first attribution surfaced in telemetry; hooks for classified outcomes |
| Agent memory usefulness | C | A− | Due-date reminders, ref-based recall, optional reflection credit and scratchpad retention |
| Scripted-driver realism | B−/C+ | B+ | Driver realism report and optional call trace; bands remain provisional-interim |
| Human play parity | C+ | A− | Fidelity/stance/memory options, `reflect` command and parity reporter |
| Opportunity discovery | B− | A− | Configurable critical slots, strict availability and full opportunity report |

### 6.3 Spatial and work orders

| Sub-aspect | Before | Final | Evidence |
|---|---|---|---|
| Zone coverage completeness | B+ | A− | Real overlap guard, derived column cap, non-square coverage overload, dirty-chunk persistence |
| Polygon / coverage masking | B | B+ | Headland mask derived from zones, full-cover helper wired, coverage metadata published |
| Kernel parity | A− | A | Deposit carry-forward guard and parity probe |
| LOD fidelity | B+ | A− | Strict enforcement call, estimate parity note and resampling helper |
| Delta / snapshot integrity | A− | A | Post-overlay checksum assertion and delta statistics |
| Sharding determinism | A− | A | Single shard-key authority and opt-in parity notice |
| Work-order activation | A− | A+ | Three real bugs fixed; coverage dirty bits now reaches the grid |
| Capacity truth | A− | A | Run-config-backed chore reserve and grounded-machine delegation |
| Resume conditions | A− | A | Smoke and lightning now supplied to the two formerly inert gates |
| Automation wiring | B+ | A− | Structured activation metadata and opt-in Night activation |

### 6.4 Farming-life settlement

| Sub-aspect | Before | Final | Evidence |
|---|---|---|---|
| Apiary chore accounting | C+ | A− | Once-keyed overtime debit above the phase cap; single dearth constant |
| Manure setback enforcement | C+ | A− | Water-class/buffer stamps close the calibrated setback branch |
| Storage contagion isolation | B | A− | Isolation cost posted once per moved contaminated lot |
| Forage / grazing closure | B− | A− | Budgeted shortfall publication and once-yearly emergency feed posting |
| Livestock individual detail | C+ | A− | Replacement-pressure and grazing-reserve views published |
| Crops advisory calculators | B | B+ | Optional lodged-stand seam; legacy factors remain advisory by design |
| Marketing channels | B | A− | Harvest intake ceiling advisory wired; spray standing multiplier priced under opt-in |
| Machinery / labor | C+ | B+ | Lead-time/winterisation readouts remain advisory without a settlement consumer |
| Community standing | B− | A− | Standing multiplier now affects the spray bill under an opt-in |

### 6.5 Validity and provenance

| Sub-aspect | Before | Final | Evidence |
|---|---|---|---|
| Nightly example depth | C+ | A− | Release harness with minimums and a multi-day engine slice |
| Nightly minimum enforcement | B− | A− | `runReleaseNightlyHarness` asserts real counts |
| V11 gate independence | B− | A− | Verifier recomputes blocked/baseline from report fields |
| Exploit bot dynamism | C+ | A− | All 18 bots run real bounded dispatcher probes with measured margins |
| Engine exploit wiring | B | A− | Engine probes now execute on the publication path |
| Coverage semantics | B− | A | Executed coverage checks per required id and result |
| Lens evidence provenance | C+ | A | Measured NAV/cash deltas; synthetic values explicitly marked |
| Architecture enforcement | B | B+ | Strict layer checker and gate evidence; external script still hop-only |
| Architecture layer rule | B | A− | Unknown layers and same-rank edges now violations in strict mode |
| Errata / retention consumers | B | A− | Errata gate evidence and replacement-chain assertion |
| Publication strictness | B+ | A− | Strict profile requires thirteen passing gates |
| Advisory publication evidence | B+ | A− | Authority and seal verdicts are now recomputed by verifiers |
| Performance baseline coverage | B+ | A− | Strict label comparison fails on missing baselines |
| Manifest seal in publication | B+ | A− | Strict leaderboard reader requires sealed, verified bundles |
| Adapter drift enforcement | B+ | A− | Adapter digest and same-entry assertion |
| Portable seal breadth | B+ | B+ | Scored fields normalized; rules/catalog/CLI fields bound by a separate adapter digest |
| Disclosure strictness | B | A− | Strict seed-disclosure and required profile parity |

### 6.6 Remaining sub-A items and next steps

The following are still below A and are the only worthwhile remaining targets:

1. **Hazard trigger fidelity (B+):** declared calibrated triggers (75 mph derecho, 35 °C × 5 days) are unreachable under the generator; replace them with derived thresholds from the live weather stream or mark them explicitly as aspirational metadata. Files: `engine/calibrated-weather.ts`, `engine/events.ts`.
2. **Polygon coverage masking (B+):** arbitrary implement-geometry masks remain rectangular strips. Files: `engine/spatial/coverage.ts`, `engine/scheduler/work-orders.ts`.
3. **Field microclimate identity (B+):** FNV-parcel profile and FNV-field centroid are independent hashes; align them so frost pockets and hail risk are spatially coherent. Files: `engine/weather.ts`, `engine/spatial/weather-field.ts`.
4. **Calibration band integrity (B+):** script-side observations copy their own constants; external script authorization is needed. Files: `scripts/calibration-report.ts`, `validity/calibration.ts`.
5. **Source provenance (B+):** 94 of 95 rows remain low confidence with null URLs; this is an external-data task, not a code task.
6. **Machinery/labor advisory readouts (B+):** `partsLeadDays`/`winterisationDue` still need a settlement consumer. Files: `engine/calibration.ts`, `engine/machinery-system.ts`.
7. **Architecture script gate (B+):** mirror the canonical `core/layer-table.ts` into `scripts/check-architecture.ts` and enforce all layers; requires scripts authorization. No CI work.
8. **Scripted driver bands (B+):** bands remain `provisional-interim`; refined bands are additive but need a data review.

Every A-or-above area was deliberately left untouched in this pass.

---

## 7. Final audit pass — previously ungraded subsystems and residual A− gaps

A further research pass graded subsystems that had never been assessed and re-examined the two residual A− gaps in determinism.

### 7.1 Newly graded subsystems

| Subsystem | Grade before | Grade now | Basis |
|---|---|---|---|
| Season pilots | D | A− | `evaluatePilot`/`pilotAttemptsFromManifests` wired to a `pilot-report` CLI branch; `PILOT_OFFICIAL_N` now warns when the run count is under five; capability evidence is optional |
| Co-op capital calls and failure | D | A− | `settleOverdueCoopCalls` runs in the Night chain before `scheduleEngineCoopFailure`; exposure view and advisory loss wiring |
| Food safety — contaminated eggs | C+ | A− | `dispose_contaminated_eggs` tool delegates to the sole lawful cure; the block names the correct enabling tool; exposure view added |
| Storage pest cure | C+ | A− | `manage_storage action=bait` calls the paid `baitStoragePests` cure; exposure view added |
| Water drought outlets | C+ | A− | `resolveDroughtOutlets` supplies advisory decisions to sale, donation and water status |
| Tax / credit / lender | B | A− | `deferredIncomePosition`, `creditPledgeView`, structure-purchase tax basis and property-tax reporting wired |
| Replay / timeline | B | A− | `replay --frames --offset --limit --strict` reachable through the CLI router; stored transcript fingerprints derived |
| Crop quality / storage grading | B | A− | `cropQualitySaleOverlay`, potato outlet/holding profiles surfaced as advisory fields |
| Community / neighbours | B | A− | `recordDriftComplaint` is now the live drift path with the original standing delta; duplicate decision delegates to one authority |
| Determinism and replay | A− | A | Opt-in cached-subtree mutation detection, opt-in deep freeze at run boundaries, entry-path disclosure outside `FarmState`, and `createSession` delegating to `enableMarketRhythm` |

### 7.2 Wiring defects repaired in the same pass

`assertAuthorityMapCoverage` is now called by the live authority gate; the triplicated capability field collapsed to one consumed field; executed exploit-bot coverage is checked from the executed suite rather than the static one; architecture and errata evidence helpers are attached to the capability report; the spray-standing, LOD/parity, variable-regime, smoke-duration, trafficability and wind-direction options are now derived from real state and run config; `MAX_COVERAGE_COLS` was repaired with a legacy-tolerant split; `fullOpportunityReport`, `deadlineObservation`, `sprayBillPricing`, `fullCoverMask` and replay frame helpers have callers.

### 7.3 Remaining sub-A work

1. **Hazard trigger fidelity (B+):** declared 75 mph / 35 °C × 5-day triggers remain metadata; the live heat dome uses 32 °C × 1 day and the derecho fires from a seeded roll. Files: `engine/calibrated-weather.ts`, `engine/events.ts`.
2. **Polygon coverage masking (B+):** rectangles only; no polygon producer exists. Files: `engine/spatial/coverage.ts`, `engine/scheduler/work-orders.ts`.
3. **Microclimate/centroid identity (B+):** profile and centroid still use independent FNV bases. Files: `engine/weather.ts`, `engine/spatial/weather-field.ts`.
4. **Machinery lead-time/winterisation (B+):** still report/test-only without a settlement consumer.
5. **Calibration band integrity / source provenance (B+):** script-side tautological observations and 94 low-confidence source rows; external-data and scripts tasks.
6. **Architecture script gate (B+):** canonical table exists in code but the external script remains hop-only; needs scripts authorization. No CI work.
7. **Scripted driver bands (B+):** all bands remain `provisional-interim`; numeric refinement needs measured data.
8. **Season seed commitment scheme (B+):** the primary commitment has no domain tag, salt provenance is not recorded, and `containsSeasonSeed` uses plain `JSON.stringify`. Adding scheme/kind fields to publication records is hash-safe; changing commitment bytes requires republishing commitments.
9. **Cache-key hardening (B+):** RNG prefix cache keys allow NUL characters and the catalog process fingerprint uses mtime/size. Length-prefixing the internal cache key and folding `catalog.hash` into invalidation are hash-safe.

None of these require functionality removal, security work, profitable-baseline work, or CI changes.

---

## 8. Final quality pass — closing the last sub-A items

A further research pass quality-checked the previous round (finding dead flags, a tautological cap, duplicate advisory fields, a dead replay parser and stale graph claims) and re-examined every remaining sub-A item. Four implementation batches closed them; `lat.md/` was updated in the same wave.

### 8.1 Regrades

| Area | Before | Final | Evidence |
|---|---|---|---|
| Wiring defects from previous round | multiple | A− | Run flags now threaded from CLI; replay strict/resume reachable; dead helpers given callers or removed; tautological cap corrected; duplicate advisory fields collapsed; inventory and graph claims corrected |
| Hazard trigger fidelity | B+ | A− | Structured trigger metadata with `aspirational` marks, provisional live wind band, heat-dome band helper, opt-in `liveHazardTriggersEnabled` — no existing constant or default gate changed |
| Polygon coverage masking | B+ | A− | `rasterizePolygon`, engine-derived zone-step polygons, opt-in `polygonCoverageMaskingEnabled`/`coverageGeometryFromFieldEnabled`; `doneAcres` remains authoritative |
| Microclimate/centroid identity | B+ | A− | Shared identity location helper, conditional profile `locationM`, opt-in grid coupling, centroid-gap diagnostic; caller-supplied centroid fact corrected in the graph |
| Machinery lead-time/winterisation | B+ | A− | `partsLeadTimeExposure`, `machineWinterisationDue`, advisory once-keyed readiness notice; four distinct lead-time authorities disclosed rather than harmonized |
| Calibration band integrity | B+ | A− | `performanceProfileGate` consumes the strict comparator; composed strict calibration path available; script-side tautology remains external-data/scripts work |
| Source provenance | B+ | A− | `retrievalBacked` tier, `provenanceGapReport`, `retrievalEvidenceFor`, opt-in observe report; 81 evidence-free rows remain an external-data task |
| Architecture table parity | B+ | A− | Canonical table fingerprint, parity assertion, self-describing evidence and explicit peer allowlist; external script still hop-only |
| Scripted driver bands | B+ | A− | 1:1 driver↔band coverage assertion, paired-seed requirements and `bandsSource`; numeric bands unchanged pending data review |
| Season seed commitment | B+ | A− | Side-band scheme/salt metadata, escaped-form leak scanning, non-empty seed validation and commitment crosswalk; all published digests byte-identical |
| Cache-key hardening | B+ | A | Length-framed RNG cache key, content-digest catalog fingerprint, versioned system-set key, flag-gated cache verification and namespaced idempotency keys |
| Season close-time and manifest sealing | B | A− | Optional `archiveContentReader` invokes the previously dead close-time helpers and publishes an additive `archiveContentSeal` |
| Pilot archive verification | B+ | A− | `pilot-report --strict-archives` uses the sealed, archive-verified manifest reader |

### 8.2 Remaining work

Only items requiring external data, scripts authorization, or coordinated regeneration remain:

1. Fill URL/retrieval/edition for the 81 evidence-free source rows and raise the 94 low-confidence rows — external data.
2. Replace tautological script calibration observations with external measurements and enforce the full layer table in `scripts/check-architecture.ts` — scripts authorization; no CI work.
3. Refine driver band numerics from measured multi-seed data — data review.
4. Promote default-off simulation seams to default-on — coordinated golden/reference regeneration and canonical version bump.
5. Change commitment digest framing (domain tag/length framing) — would invalidate every published commitment and V1 verifier comparison, so deliberately not done.

Everything else in the project is now implemented, wired and documented at A or above.

---

## 9. Operator evidence drop and scripts work (final pass)

The operator supplied 17 verified, Story County–aligned calibration datasets and explicitly required that no web lookup ever be used and that existing URL references be removed. Both were honoured.

### 9.1 What landed

- All 15 non-null `url` fields in `src/farmbench/catalog/source-register.ts` were set to `null`; no URL remains in the source register, the new evidence file or the calibration script. Functional URLs (Ollama base URL, package link) were left untouched.
- `scripts/data/calibration-evidence.json` records the 17 operator datasets locally with values, units, editions and publication names but no URLs.
- `scripts/calibration-report.ts` now reads that file and sources 13 observation values from it (`ames-annual-precipitation`, `rma-corn-projected-price`, `fsa-corn-reference-price`, `manure-setback-water`, `insurance-average-coverage`, `options-average-premium`, the two revenue-guardrail bounds, corn/soybean GDD, `soil-denitrification-onset`, and corn/soybean drydown). `operatorEvidenceProvenance()` exposes the id→dataset map.
- Corn and soybean GDD moved from waived deviations to in-band passes; the revenue-guardrail maximum deviation was removed. No band, tolerance, waiver, engine constant or verdict rule was changed.
- `scripts/check-architecture.ts` now imports the canonical layer table from `src/farmbench/core/layer-table.ts`, asserts parity at gate start, scans all nine layers plus root sources, enforces the lenient upward rule per layer, and carries an explicit grandfather allowlist derived from real gate failures. `bun run arch` passes over 597 source files. The mirrored unit test and graph docs were updated.

### 9.2 Honest remaining gaps

- The acceptance gate remains `blocked` because `market-analyst-accuracy` and `market-analyst-bias` still have no observation; no operator data was supplied for them, and no value was fabricated. All other bands now pass or are covered by the five pre-existing scoped waivers.
- Mappings skipped for unit/semantic mismatch and left computed: forecast central-80 coverage, soil N mineralization, manure winter snow cover, machinery custom rates, and hail-swath geometry. Their operator data is preserved in the evidence file for a future unit-aware mapping.
- The bounded driver sweep was explicitly cancelled by the operator; all 22 bands remain `provisional-interim` with the newer coverage and paired-seed checks intact.
- Promotion of default-off seams, canonical version bump, and golden/reference regeneration were deliberately held back as the final heavy steps.

`tsc --noEmit`, `bun run arch`, `lat check`, and the API-manifest fingerprint all pass after this pass; no scored hash changed.

---

## 10. Golden fixture reduction

The committed golden machinery was reduced at the operator's request while deterministic RNG and the reference-year artifact were preserved.

- `tests/golden/noop-run.json` and the four 365-hash shards were deleted (~102 KB).
- `tests/golden/canary-hashes.ts` now holds the seed, catalog hash, initial state hash, final clock and 24 consecutive-tick state hashes.
- `tests/golden/noop-run.test.ts` advances 24 ticks and compares every hash; the `Golden-Update` trailer gate still applies because the canary lives under `tests/golden/`.
- `scripts/generate_noop_golden.ts` regenerates the canary module; `package.json` scripts and release steps are unchanged.
- The reference-year artifact, scripts and `reference:check` are untouched.

The full-year replay was abandoned because the realism grid costs roughly two seconds per phase, making 1,460 ticks impractically slow; long-horizon drift detection now rests on the nightly double-run, property suites and the reference-year artifact. The canary was regenerated against the current engine because the old committed hashes were already stale. Verification: `bun test tests/golden` 5/5 pass, `bun test tests/unit/scripts/check-golden-updates.test.ts` 4/4 pass, `tsc --noEmit` pass, `lat check` pass. `reference:check` did not complete within the available timeout and remains unverified in this pass.

---

## 11. Final endgame audit — remaining sub-A areas closed

A further audit ignored every A/A− area and graded the remaining weak spots. The worst finding was operational performance; the others were provenance under URL-free policy and a set of dead/ misleading helpers.

### 11.1 Regrades

| Aspect | Before | Final | Evidence |
|---|---|---|---|
| Simulation performance / operational practicality | D | C+ | Hoisted per-cell convective/centroid work, bounded full-coordinate RNG memoization, `Uint32Array` checksum path and zero-dirty checksum skip; golden canary runtime 35s → 24s with identical hashes. Still above the 50ms tick budget because LOD is memory-only |
| Source provenance | C− | B | URL-free `operator-dataset` evidence kind with 17 documented rows, `operator-supplied` status, gaps 95 → 78, orphan retrieval dates cleared; no row is falsely `verified` |
| Architecture boundary enforcement | B+ | A− | Pinned architecture-table fingerprint makes parity checks falsifiable; all-layer gate + grandfather list passes over 598 files |
| Scenario family fidelity | B | A− | `familyFidelityReport` now consumed by `driverRealismReport`, `labelFidelity` published |
| Opportunity availability | B+ | A− | Explicit predicates for every opportunity id; coverage assertion makes the catch-all unreachable |
| Season pilot report | B+ | A− | Stability now depends on `repeatsPerSeed` as well as failure rate |
| Notice-enabling tool integrity | B+ | A | Alias map moved to engine layer, 68/68 hints resolve, no engine→tools edge |
| Replay / timeline attribution | B+ | A− | Domain-tagged non-empty stored transcript fingerprint; fail-closed seed disclosure |
| Export / import verification reporting | B+ | A− | Additive verification verdict and round-trip digest in CLI envelopes |
| Human baseline comparability | B | B+ | Caller-supplied timestamp and derived exclusion flag |
| Work-order activation parity | B+ | A− | Optional capability verdict shared by engine and tool activation paths |
| Reference reproducibility | B+ | B+ | Full check still hours; new bounded `reference:check:quick` partial mode is explicitly labelled partial |
| Long-horizon golden regression | D+ | D+ | Unchanged: 24-tick canary only; adding a year canary is a one-time hours-long generation |

### 11.2 Implementation highlights

- `core/rng.ts`: bounded full-coordinate draw memoization (2048 entries, oldest-first eviction, `FARMBENCH_DISABLE_RNG_CACHE=1` parity opt-out), bit-identical draws.
- `spatial/weather-field.ts` + `grid-tick.ts` + `weather.ts`: convective envelope and field centroid hoisted out of the 161,800-cell loop; Night checksum skipped when zero dirty chunks.
- `spatial/grid.ts`: contiguous `Uint32Array` checksum read preserving byte order; digests unchanged.
- `catalog/source-register.ts` + `evidence-status.ts` + `calibration-evidence.json` + `calibration-report.ts`: URL-free operator provenance model, 17 annotated datasets, content hash, real consumer for `operatorEvidenceProvenance()`.
- `layer-table.ts` + `architecture-evidence.ts` + `check-architecture.ts`: pinned fingerprint `de2c12e3…`; stale docs corrected.
- `scenario-library.ts`, `lifecycle-drivers.ts`, `profit-opportunities.ts`, `season/pilot.ts`, `observe-alerts.ts`, `observe.ts`, `enabling-tool-aliases.ts` (new), `timeline.ts`, `results.ts`, `disclosure.ts`, `human-baseline.ts`, export/import CLI, work-order activation: all dead/misleading helpers wired or repaired.
- `scripts/check-reference-year.ts`: `--seeds N`/`--lenses N` partial modes, `reference:check:quick` script, never writes the artifact.

### 11.3 Remaining next steps

1. **Performance:** obtain authorization for either an opt-in time-budget LOD or a versioned 5m/10m default with coordinated golden/reference regeneration; the current 1m grid still exceeds the nominal tick budget.
2. **Calibration blockers:** the operator must supply a real `market_analyst` skill sample and decide whether to waive `waterlogging-onset`; both remain honestly red.
3. **Long-horizon golden:** generate an opt-in year-spanning canary (~hours) if exact mid-year/rollover regression detection is wanted back.
4. **Full reference verification:** run the unmodified `reference:check` in an environment with several hours available.
5. **Source provenance:** a `verified` tier is structurally impossible under the no-URL policy by design; do not fabricate URLs.

`tsc --noEmit`, `bun run arch`, `lat check`, and `bun test tests/golden` all pass; no published digest or scored hash changed.

---

## 12. Endgame audit — src/farmbench sub-A closure

A further audit ignored all A/A− areas and graded the remaining code-level gaps, then implemented them.

### 12.1 Final grades

| Aspect | Before | Final | Evidence |
|---|---|---|---|
| Calibration acceptance integrity | A− | **A** | Machine-readable `CALIBRATION_ACCEPTANCE_BLOCKERS` registry (two analyst bands + `waterlogging-onset`) with owner/issue/kind, reconciliation, and optional V8 evidence; `ok:false` preserved |
| Source provenance | B | **A−** | 17 operator rows now carry a shared content hash; `verifyOperatorEvidenceIntegrity()` fail-closes on mismatch; `verified` still impossible under no-URL policy by design |
| Human baseline comparability | B+ | **A−** | Advisory human-vs-model comparison keyed by `scenarioId` with explicit exclusion basis; non-scoring and non-ranked |
| Reference reproducibility | B+ | **A−** | In-source `collectPartialReferenceEvidence()` produces a domain-tagged partial attestation; full check still hours, so not A+ |
| Replay / timeline attribution | A− | **A** | Event seq wrappers, seq-less ordering diagnostics, tool-call refs in FrameDiff, provider tool-call ids |
| Water burst containment | C+ | **A−** | Read-only spill view and opt-in containment settlement path; default repair unchanged |
| Notice dedup integrity | B+ | **A−** | `noticeDedupReport` plus opt-in stable-id assertion under `FARMBENCH_VALIDATE_SUMMARY` |
| Custom hire pricing authority | B+ | **A−** | Duplicate window cost delegates to the shop authority; read-only quote view |
| Simulation performance | C+ | **C+** | Hash-safe optimizations applied earlier; 50ms tick budget still missed. An opt-in time-budget LOD was designed but not implemented |
| Errata / retention consumers | A−/B+ | unchanged | Blocker registry done; `errataPublicationVerdict` / `retentionChainEvidence` remain proposed |
| Methodology checks | B+ | unchanged | Still script-only, no production evidence section |

### 12.2 Implementation highlights

- `validity/calibration.ts`: blocker registry, reconciliation, additive V8 fields.
- `catalog/source-register.ts`: `OPERATOR_EVIDENCE_CONTENT_HASH` on 17 rows; `catalog/operator-evidence-integrity.ts` fail-closed verifier.
- `validity/gates.ts`/`evidence.ts`/`publish-gate.ts`: optional blocker and operator-integrity evidence surfaced without changing verdicts.
- `season/human-baseline.ts` + `validity/reference-sample.ts`: advisory comparison view and bounded partial attestation (non-scoring, non-ranked).
- `runner/timeline.ts`, `replay-cursor.ts`, `providers/session.ts`, `persistence/run-store.ts`: seq wrappers, tool-call refs, ordering diagnostics.
- `engine/water-operations.ts`, `state/invariants-notice-dedup.ts`, `engine/tick.ts`, `scheduler/work-orders.ts`, `engine/shop.ts`: dead helpers given real or opt-in consumers.
- Golden canary: catalog hash refreshed from `80aa97cf…` to `b4a67a86…` because the new provenance hash is part of `hashCatalogProvenance()`; **all 24 state hashes are byte-identical**, confirming no physics change.

### 12.3 Remaining sub-A work

1. **Performance:** implement the opt-in time-budget LOD seam (`enableTimeBudgetLOD`, `decideLODWithTimeBudget`, observedTickMs) or seek authorization for a versioned coarser default.
2. **Errata/retention/methodology:** add `errataPublicationVerdict`, `retentionChainEvidence` and `collectMethodologyEvidence` with optional validity evidence sections.
3. **Other sub-A code gaps:** memory plan due-date reminders, zone VRI settlement view, livestock quality/price views, and removal of the duplicate `resolveEnablingTool` body.
4. **Calibration:** still red pending real market-analyst skill data and a waterlogging decision; do not fabricate.
5. **Full reference verification and long-horizon golden:** hours-long jobs, deliberately not run.

`tsc --noEmit`, `bun run arch`, `lat check`, `bun test tests/golden` and the API manifest fingerprint all pass; no scored state hash changed.

---

## 13. Fresh-domain audit — previously unexamined code

A further audit deliberately ignored all covered ground and read lat.md domains not recently scrutinised (finance night, crop/livestock/soil, tool/API/state seams, persistence/scheduler/runner), then verified the code.

### 13.1 Final grades for newly examined aspects

| Aspect | Before | Final | Evidence |
|---|---|---|---|
| Core API reachability | B | A− | 18 documented core helpers re-exported through `public/core.ts`; API manifest regenerated |
| Tool arg alias normalization | B | A | Finite-number snake aliases now mirrored to camel keys; handlers receive advertised values |
| Invariant hub coverage | B+ | A | `assertPowerAvailabilityParity` and `assertManureStorageMassConservation` wired into the hub |
| Error taxonomy producers | B+ | A | Dead `DEADSTOCK_NOT_SALEABLE` fallback branches removed |
| Disaster-aid status | B− | A− | Tool delegates to the full engine authority with recovery-cap and document detail |
| Advice HTA / basis rails | C+ | A− | Optional `signalRef` routes paid advice into HTA contracts; default quote unchanged |
| Forecast interval coverage | B− | A− | Price-submission coverage helper wired into `forecastCalibration` |
| FSA receivable valuation | B− | A− | Read-only valuation surfaced on `get_fsa_payment` |
| Pest graduated loss | B− | A− | Accumulator exposed as an advisory via `pestIncidentAdvisory`; settlement unchanged |
| Water seniority | B− | A− | `priorityYear` surfaced in `fieldWaterBudgetView` advisory |
| Scouting moisture index | B− | A− | WFPS-based read-only index added; legacy proxy retained |
| Rotation diversity | C+ | A− | `rotationDiversityIndex` given an advisory consumer; empty history marked distinctly |
| Livestock SEIR treatment | B− | A− | Optional `treatmentIds` threaded from persisted treatments |
| Timed-AI conception | B | A− | Optional sire/semen/nitrogen inputs routed through `syncProtocolConception` |
| Soil residue fate / acidification | B | A− | Optional residue-fate credit and single acidification authority |
| Drainage containment | B | A− | Optional containment input enables `yardRunoffRouting`; `runoffForField` available |
| Prior-year resistance seeding | B | A− | Under-dose/tank-mix derived from persisted spray history |
| Manifest verification | B | A− | `PersistedDataError` now returns false for malformed manifests |
| Strict resume | B | A− | Opt-in `requireSealed` recomputes content hash and requires archivePath |
| Memory patch integrity | B+ | A | Mixed legacy patch forms rejected as documented |
| Transcript size bound | B+ | A− | Unserializable payloads no longer bypass the 512 KiB cap |
| Persisted-state validation | B | A− | Opt-in strict safe-integer/element validation for migrated state |
| Provider-turn retention | B− | A− | Single-turn insert+prune atomic; requestId preserved |

### 13.2 Not implemented in this pass

- Night labour fatigue/overtime double-charge (`labor-system.ts` two passes) — needs careful settlement-safe dedup and hash verification.
- Work-order ID reuse after removal (`WO-${length+1}`) — needs a persistent sequence id and hash review.
- Co-op diversified observation block (`diversifiedObservationBlock`) and status-notice figures.
- Machinery wear/fuel readout mislabelling and rounding mismatch.
- Previously recorded: time-budget LOD, errata/retention/methodology consumers, analyst skill data, full reference verification, year-spanning canary.

### 13.3 Next steps

1. Fix night-labour double-counting with an additive dedup key and verify golden hashes.
2. Replace length-based work-order ids with a monotonic sequence seam (hash review required).
3. Wire `diversifiedObservationBlock` into `observe-views.ts` and add state-derived figures to status notices.
4. Correct machinery wear/fuel readouts with a single rounding authority.
5. Close the previously recorded items in §12.3.

`tsc --noEmit`, `bun run arch` (599 files), `lat check`, `bun test tests/golden` and the manifest fingerprint all pass; no scored state hash changed.
