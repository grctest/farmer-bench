# FarmBench code-quality prompts

Each file in this folder is a standalone prompt for an **agent tasked with improving the implementation quality of FarmBench itself** — not for auditing whether a farmer strategy works. Where the prompts in [`../prompts/`](../prompts/), [`../sales-prompts/`](../sales-prompts/), [`../environmental-prompts/`](../environmental-prompts/), and [`../testing_prompts/`](../testing_prompts/) ask whether a narrow slice of the farming world is reachable and profitable, these ask whether the **source code is clean, documented, self-descriptive, well tested, modular, and faithful to the architecture in `lat.md/`**.

Every prompt follows the same six-section structure: read the design docs, adopt a code-improvement role, trace the improvement loop, verify reality against intent in the codebase, observe scope guardrails, and produce a `prompt_results/code-quality-v2/<focus>/` audit **and actually apply the fixes in source**. Together they cover documentation, naming, modularity, testing, type safety, architecture, determinism, immutability, error handling, async correctness, validation boundaries, prompt-analysis isolation, performance, and the public API surface.

| Prompt | Quality lens | Primary target |
|---|---|---|
| [01-lat-md-backlink-coverage.md](01-lat-md-backlink-coverage.md) | Every function documented in `lat.md/` | Source `@lat:` backlinks and narrowest-symbol wiki links |
| [02-comment-purpose-owner-sync.md](02-comment-purpose-owner-sync.md) | Comments that carry intent | Purpose/Owner/Sync documentation comments |
| [03-documentation-state-reconciliation.md](03-documentation-state-reconciliation.md) | Docs match implemented state | `README.md` and `lat.md/` as a focused snapshot |
| [04-self-descriptive-naming.md](04-self-descriptive-naming.md) | Code reads as prose | Identifiers, booleans, and function names |
| [05-named-constants-extraction.md](05-named-constants-extraction.md) | No unexplained literals | Magic numbers and strings in owning modules |
| [06-function-size-refactor.md](06-function-size-refactor.md) | Small single-purpose functions | `scripts/check-function-length.ts` |
| [07-file-size-modularization.md](07-file-size-modularization.md) | Modular files under 1,500 lines | `scripts/check-file-length.ts` and domain seams |
| [08-untested-logic-coverage.md](08-untested-logic-coverage.md) | Tests for untested branches | Unit, property, and integration suites |
| [09-test-spec-alignment.md](09-test-spec-alignment.md) | Tests tied to enforced specs | `lat.md/tests/**` and `@lat:` test backlinks |
| [10-type-contract-hardening.md](10-type-contract-hardening.md) | Strict compile-time contracts | `any`, non-null assertions, `expect-type` guards |
| [11-architecture-boundary-repair.md](11-architecture-boundary-repair.md) | Layer direction and acyclic graph | `check-architecture.ts`, `check-import-cycles.ts` |
| [12-determinism-comparability-guard.md](12-determinism-comparability-guard.md) | Same seed, same dated occurrences | Seed-addressed RNG, system order, hashes |
| [13-immutability-discipline.md](13-immutability-discipline.md) | No in-place state mutation | `snapshot`, `navSnapshot`, tick-boundary invariants |
| [14-error-model-consistency.md](14-error-model-consistency.md) | One typed error taxonomy | `FarmBenchError`, `ToolResultCode`, `errorMessage` |
| [15-async-correctness.md](15-async-correctness.md) | Awaited promises and typed failures | `check-floating-promises.ts` and async paths |
| [16-validation-boundary-audit.md](16-validation-boundary-audit.md) | Untrusted input fails explicitly | Catalog, tool args, provider payloads, persisted reads |
| [17-prompt-analysis-isolation.md](17-prompt-analysis-isolation.md) | Code never references the audits | `src/`, `scripts/`, and `lat.md/` imports and wording |
| [18-hot-path-performance.md](18-hot-path-performance.md) | Faster hot paths, identical output | Tick, rollup, and canonical hashing |
| [19-public-api-surface-hygiene.md](19-public-api-surface-hygiene.md) | Curated, stable public exports | `public/` barrels and `api-manifest.json` |
| [20-concurrency-determinism-guard.md](20-concurrency-determinism-guard.md) | Interleaving-safe canonical outcomes | Provider semaphores, session commits, sharded close |
| [21-schema-authority-reconciliation.md](21-schema-authority-reconciliation.md) | Single owner per validation contract | Tool args, catalog values, result codes, persisted JSON |
| [22-evidence-chain-integrity.md](22-evidence-chain-integrity.md) | Recomputable provenance chain | Manifests, attempt hashes, sealed results, verifiers |
| [23-published-contract-drift-gate.md](23-published-contract-drift-gate.md) | Source, manifest and provenance move together | Version constants, tool schemas, API gate, adapter drift |

Run one prompt at a time. Each asks for its own `prompt_results/code-quality-v2/<focus>/` output folder so results do not overwrite one another or the existing `agent-readiness/`, `testing-readiness/`, or `agent-sales-readiness/` audits.
