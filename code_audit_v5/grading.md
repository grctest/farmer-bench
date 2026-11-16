# Grading Rubric

A school-style assessment across the dimensions that matter for a benchmark harness: correctness, honesty, maintainability, performance, and operability. Grades reflect the code as it exists today, not the project's potential.

**Scale:** A+ (exceptional) · A (excellent) · A− · B+ · B (good) · B− · C+ · C (adequate) · C− · D (poor) · F (failing). Numeric estimate is a rough GPA-style mapping for comparison only.

> **Implementation note:** the grades below describe the pre-implementation baseline. A first implementation pass has landed concurrency, watermark, typed-persistence, failure-attribution, measurement-isolation, and gate-restoration changes; see `implementation_status.md` for the delta and remaining work.

---

## Overall

| | Grade | Numeric |
|---|---|---|
| **Overall** | **B+** | **≈ 87 / 100** |

**One-sentence verdict:** an unusually rigorous simulation core and documentation set, undermined by unbounded long-run state, contaminated measurement, self-attested validity evidence, and a handful of oversized modules/functions that keep the project's own quality gates red.

---

## Category grades

| # | Topic | Grade | Rationale (evidence) | What raises it |
|---|-------|:-----:|----------------------|----------------|
| 1 | Architecture & modularity | **B−** | Clean engine/tools/runner/provider/season seams and a narrow engine dependency gate (`scripts/check-architecture.ts`), but five 1.3k–1.5k-line modules and a 1.15k-line function. | Split by seam with barrels; widen the arch gate to a layer matrix; ≤600-line modules. |
| 2 | Determinism & reproducibility | **A** | Seed-addressed RNG streams (`core/rng.ts`), canonical JSON/hash (`core/canonical.ts`), code-unit ordering, system-set assertions (`engine/tick.ts`). | Enforce immutability in dev; add a mutation sentinel; assert catalog hash ordering. |
| 3 | Benchmark validity & fairness | **B** | Dual-basis scoring, forced-liquidation haircuts, rankability policy, V1–V9 gates, exploit bots. But gates trust self-reported evidence (`validity/gates.ts`). | Recompute roots/commitments inside gates; bind evidence to archives/manifests; add negative controls. |
| 4 | Measurement & performance methodology | **C+** | `performance.now()` is used correctly, but scopes are contaminated (shared store, warm caches), stats omit drift/peak heap, budgets are machine-specific. | Fresh store per sample, cold/warm split, tick-index curves, min/stdev/peak heap, machine-relative baselines. |
| 5 | State design & invariants | **A−** | FarmCore + optional ExtendedFarmSystems with canonical omission; ~20 focused invariant modules; hash-stable standard runs. | Bound hot logs; verify invariants on persisted reads (opt-in); enforce immutability. |
| 6 | Persistence & integrity | **A−** | WAL + `synchronous=FULL`, hash-chained snapshots, tamper checks, migrations, archive roots, bundles. | Wrap remaining raw JSON parses; clarify sequence-vs-content IDs; prune inference requests. |
| 7 | Error handling & robustness | **B−** | Thoughtful taxonomy (`core/errors.ts`) and stable tool codes; uneven at persistence/season boundaries, some generic `Error`. | Typed persistence errors, invariant verification, context-overflow class, unified classifier. |
| 8 | Testing & verification | **B+** | ~314 test files, golden no-op hashes, parallel determinism, RNG isolation, property tests in core/engine. | Coverage thresholds, scheduler/coverage property tests, snapshot round-trip fuzz, mutation testing, green gates. |
| 9 | Tooling & developer experience | **B** | Many local scripts (arch, orphans, size, catalog, realities, methodology, release), strict TS, Biome. | Make `check` complete (security/methodology/API), restore green, reduce exceptions. |
| 10 | Documentation & knowledge management | **A+** | `lat.md` covers all 453 source files with 280+ sections and validated links; navigation guide and glossary. | Keep sync claims machine-checked; refresh on every behavioral change. |
| 11 | Security & secret handling | **A−** | Redaction, secret-pattern scan, dependency pin audit, seed disclosure, public-artifact seed scan. | Include security in `check`; document threat model; test redaction edge cases. |
| 12 | Type safety & code quality | **A** | Full strict TS, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, no `any`, `erasableSyntaxOnly`. | Enable `noImplicitReturns`/`noPropertyAccessFromIndexSignature`; keep dispatch refactors typed. |
| 13 | Observability & diagnostics | **B+** | Transcripts, provider-turn evidence, operator telemetry, provenance, methodology checks. | Surface swallowed telemetry/observer errors; add per-attempt latency percentiles; structured fault arrays. |
| 14 | Extensibility & openness | **B−** | Strong registry and domain modules, but adding a system/tool requires edits in several fixed lists; public barrels are curated. | Action tables, generated order from stable keys, documented extension recipe with checks. |
| 15 | Performance & resource efficiency | **C+** | Good caches in places, but per-call state hashing/NAV, copy-on-append logs, repeated stringify, linear scheduler scans. | Lazy envelopes, batched appends, prepared-statement cache, index maps, bounded caches. |
| 16 | Long-horizon scalability | **C** | The core product promise (long horizons) is the weakest scaling dimension: postings/events/notices grow and are copied/hashed whole. | Retention window + archived digest; per-tick latency reporting; multi-year benchmark case. |
| 17 | Concurrency & async correctness | **C+** | Timeouts and abort propagation are solid (`providers/transport.ts`), but the season semaphore is hand-rolled and abort-prone; retries lack jitter. | Tested `ProviderSemaphore`; jittered backoff; per-attempt limits. |
| 18 | Data & catalog engineering | **A−** | 31 validated catalogs, TypeBox + Ajv, provisional/source registers, realism catalogs, deterministic bundle hash. | Memoize bundle with mtime invalidation; assert hash input order; fuzz schema validation. |
| 19 | Build / release / operability | **B** | Release workflow, manifests, API manifest, archive tools, CLI verification, human play. | Aggregate release checks; restore size gate; document runtime contract. |
| 20 | Product completeness & clarity | **C+** | README is candid that the benchmark is incomplete; code breadth exceeds verified release scope. | Declare an RC scope, freeze new domains behind flags, ship verified season path. |
| 21 | Portability | **C** | Bun-first by design (`bun:sqlite`, `Bun.Glob`, `Bun.JSONC`, Bun test); undocumented to consumers. | Document runtime requirement; isolate Bun calls behind adapters. |
| 22 | Review ergonomics / maintainability | **C+** | Giant files/functions and load-bearing exceptions make review expensive; excellent comments compensate. | Seam splits, dispatch tables, lower function cap, remove exceptions. |
| 23 | Domain modeling depth | **A−** | Deep, coherent agronomy/livestock/finance/markets models with calibration registries and source citations. | Finish calibration bands and wire them to gates; document model assumptions per subsystem. |
| 24 | Anti-gaming / red-team posture | **A−** | Exploit bots, dominance checks, metamorphic relations, dual-basis scoring, terminal-liquidation proof. | Independently verify evidence; add adaptive/adversarial strategy search. |

---

## Grade trajectory (what moves the needle)

| Topic | Now | After Phase 1 (2–3 weeks) | After Phase 2 (6–8 weeks) | Target |
|-------|:---:|:--------------------------:|:--------------------------:|:------:|
| Architecture | B− | B | A− | A |
| Measurement | C+ | B+ | A− | A |
| Long-horizon scalability | C | B− | A− | A |
| Concurrency | C+ | B+ | A− | A |
| Error handling | B− | B+ | A− | A |
| Testing | B+ | A− | A | A+ |
| Review ergonomics | C+ | B | A− | A |
| Benchmark validity | B | B+ | A− | A+ |
| Product completeness | C+ | B | B+ | A− |
| **Overall** | **B+** | **A−** | **A** | **A+** |

---

## What an A+ would require (explicit criteria)

1. **Bounded, published state policy** for long runs, with flat per-tick latency across a multi-year profile.
2. **Independently verified validity**: gates recompute archive roots, seed commitments, and score seals; negative controls are mandatory.
3. **No red or exempt quality gates**: `check` is green, includes security/methodology/API, and has no line/function exceptions.
4. **No module over ~600 lines and no function over ~200**, with action tables replacing switches.
5. **Measurement you can defend**: isolated samples, cold/warm split, distributions over tick index, machine-relative tolerances.
6. **One tested concurrency primitive** and attempt-level limits with attributed outcomes.
7. **Typed error origins everywhere**, including persistence reads and invariant failures.
8. **A declared release-candidate scope** where every claim links to a gate or test, with breadth explicitly optional.
9. **Runtime contract documented** and Bun-specific calls isolated.
10. **Documentation that stays true**: sync claims machine-checked, lat graph current after every behavior change.

None of these requires deleting functionality. All are compatible with the current architecture.
