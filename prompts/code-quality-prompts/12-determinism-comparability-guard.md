# Code-quality prompt: The determinism and comparability guard

You are improving FarmBench's reproducibility contract: a given seed must produce the same occurrences on the same dates — the same weather on a given day, the same buyers and bids, the same events, pests, yields, and shocks — so two runs with that seed are comparable throughout the whole 365-day season. The purpose is to protect the benchmark's core promise that score differences come from agent decisions, not from hidden randomness or unordered iteration.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/simulation.md#Determinism` — seed-addressed draws by seed, stream, day, phase, and index; canonical JSON and hashing.
- `lat.md/design-decisions.md#Determinism first`, `#Comparability contracts`, `#Hash order`, `#Realism behind data presence` — RNG streams, canonical system order, frozen hash order, and standard-runs-stay-legacy-identical.
- `lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md` — the dated occurrences (weather, buyers, bids, events) that must replay identically.
- `lat.md/validity.md`, `lat.md/testing.md` — the comparability and determinism gates that enforce this.

From these documents first, understand the intended model: every stochastic domain draws from its own named stream addressed by seed, stream, day, phase, and index, so changing one domain never perturbs another and the same seed reconstructs the same world on the same dates.

## 2. Adopt the role

Adopt the perspective of a benchmark engineer auditing and repairing reproducibility, not a farmer. A run at a fixed seed (for example `--seed 1`) must recreate identical dated occurrences and an identical canonical hash when repeated; any code that reaches state or a hash must use a named RNG stream and a fixed order, never wall-clock time, `Math.random`, locale-dependent sorting, or iteration over an unordered collection. Do not invoke a live model provider without explicit operator authorization — use the deterministic drivers (`noop_loop`, `scripted_farm_year`) and fixed seeds.

## 3. Trace the determinism loop

Walk the seeded world from stream definition to dated occurrence to final hash:

1. **Stream inventory** — verify every stochastic path draws from a named stream in `RNG_STREAMS` and that no new randomness bypasses it.
2. **Draw addressing** — confirm each draw is keyed by seed, stream, day, phase, and index, so weather on day *d* is stable even if another domain adds or removes a draw.
3. **Dated occurrences** — run the same seed twice and compare day-by-day ground truth: weather records, market participants and buyer bids, events, pest pressure, and yield noise must land on the same dates with the same values.
4. **Order stability** — check `CANONICAL_SYSTEM_ORDER` and `assertSameSystemSet` still fix the system set and order, and that Night finance order, evidence sorting, and canonical serialization use `compareCodeUnits`-style fixed ordering.
5. **Ruleset isolation** — verify a `standard` run remains bit-identical with or without realism code present, and that realism draws use their own gated streams.
6. **Validation** — run repeated fixed-seed runs, `bun run reference:check`, golden tests, determinism/parallel-parity tests, and `bun run check`.

## 4. Verify reality against intent in the codebase

Check the actual draw sites and ordering contracts, not just the docs:

- `src/farmbench/core/rng.ts#RNG_STREAMS`, `#uniform` — named streams, seed/stream/day/phase/index addressing, and bounded prefix cache.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`, `src/farmbench/engine/systems.ts#standardSystemNames` — the single fixed system set.
- `src/farmbench/core/canonical.ts#canonicalHash`, `#compareCodeUnits` — order-independent JSON and locale-free sorting.
- `src/farmbench/engine/weather.ts`, `src/farmbench/engine/market*.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/spatial/parallel/*` — dated occurrence producers that must replay from the seed.
- `src/farmbench/engine/run-config.ts#parseRulesetId`, `#STANDARD_SPATIAL`, `#REALISM_SPATIAL` — ruleset gating that keeps standard hashes stable.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and never change a calibrated value or a system's draw order merely to make a comparison pass. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not update `tests/golden/**` fixtures or the reference-year baseline without the project's golden-update trailer and comparability note.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/determinism-comparability-guard/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including a dated-occurrence comparison table showing the same seed produces the same weather, buyers, and events on the same days across two runs), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed fixes in `findings-and-fixes.md` only (do NOT apply to source) and attach repeated-seed run diffs, `bun run reference:check`, golden-test, and determinism-test output as evidence.
