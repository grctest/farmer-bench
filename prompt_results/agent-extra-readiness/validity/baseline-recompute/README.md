# Baseline-recompute farmer — readiness audit index

Scope: one narrow systems lens — **are baselines re-run from committed seeds, or trusted as supplied evidence?** Persona: an agent running a fixed `--seed 1` season through the public tool surface. Verdict: **PARTIAL — recomputation itself is live and correct, but the committed sentinel is stale and the release path cannot complete.**

Evidence legend used throughout: **[S]** = source-verified (exact file/symbol + live-caller chain); **[R]** = runtime-probed (observed in this audit). No live model provider was invoked and no source file was edited. Probe artifacts: `/tmp/opencode/fb023/{selfcheck.json,selfcheck-nobase.json,collect.json,nightly.json,probe.out}`. Bun used from `/workspace/.bun/bin/bun`; `FARMBENCH_DATA_DIR=/tmp/opencode/fb023/data`.

## Probe results (all runtime-probed)

| Probe | Command / call | Observed |
|---|---|---|
| Environment | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, finalHash `e4f7b0d0…` |
| Strict gate, committed | `bun run validity:gates -- --self-check --baseline committed` | exit **1**; `baselineGate.pass:false` with 5 failures (2 NAV/hash mismatches, heuristic mismatch, 2 missing heuristics) |
| Strict gate, absent baseline | `bun run validity:gates -- --self-check` | exit **1**; `release.publishable:false`, missing V1,V2,V3,V4,V5,V8 |
| Collect with committed | `bun run validity:gates -- --collect --baseline committed` | exit **1**; `baselineGate.pass:false`; `missing: V1,V2,V3,V4,V5,V8` |
| Direct recompute | `runLifecycleDriver('null','1',365)` | nav `12083605`, hash `26d5020f…`, outcome `completed` |
| Committed sentinel | `COMMITTED_BASELINE_GATE_INPUT` | null:1 nav `19358948`/hash `f7cc8a0e…`; cash_out:1 nav `15653920`/hash `ea7b2eb6…`; heuristic `21840453` — all disagree with live recompute |
| Tamper probe | `evaluateRecomputedBaselineReleaseGate` with nav=1/hash=`made-up` | `pass:false`, `evidence mismatch` naming measured values |
| Heuristic probe | supplied `9_999_999_999_999` | `pass:false`, `heuristic mismatch ... recomputed nav=15075711c` |
| Visibility | `grep` over `observe.ts`, `input-schema-fallbacks.ts`, tool registry | zero baseline/validity fields; only `get_human_baselines` (human cohorts, false positive) |

## Stage documents

1. [Orientation](01-orientation.md) — committed seeds, baselines doc, agent visibility.
2. [Input parse](02-input-parse.md) — NAV/finalHash parsed as claims.
3. [Committed-seed rerun](03-committed-seed-rerun.md) — `runLifecycleDriver` recompute and determinism.
4. [Hash check](04-hash-check.md) — recomputed vs supplied finalHash.
5. [NAV check](05-nav-check.md) — recomputed vs supplied NAV and heuristic.
6. [Trust probe](06-trust-probe.md) — favorable figures with no rerun artifact.
7. [Release decision](07-release-decision.md) — strict gate, CLI wiring, fail-closed behavior.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observable evidence, persisted artifacts.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical [R]** — the committed baseline sentinel is stale: every supplied row mismatches the live engine, so `--baseline committed` fails and the release step can never pass.
2. **Critical [R]** — `runSelfCheck` cannot supply V1–V5/V8 evidence, so `validity:gates --self-check` exits 1 even with no baseline; `RELEASE_COMMANDS` uses exactly that step.
3. **High [S]** — `runOperatorBaselines`/`compareBaselines` have zero callers and no public-API export; no tool or observation exposes baselines to the agent.

## Documentation grounding

Non-test `lat.md/*.md` plus root `README.md` read. Anchors: `lat.md/validity-evidence.md#Baselines:7-11`, `lat.md/validity.md#Publication gates:7-11`, `lat.md/validity.md#Independent verifiers:43-47`, `lat.md/provenance-integrity.md#Canonical hashing:9-15`, `lat.md/scoring.md#NAV and outcomes:9-13`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/scripts-and-tooling.md#Calibration and release:31-39`.
