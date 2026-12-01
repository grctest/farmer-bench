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
