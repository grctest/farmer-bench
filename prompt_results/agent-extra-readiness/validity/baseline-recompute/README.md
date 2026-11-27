# Baseline-recompute farmer — readiness audit index

Scope: one narrow systems lens — **are baselines re-run from committed seeds, or trusted as supplied evidence?** The audit runs a fixed `--seed 1` season through the public tool surface and the validity CLI, recomputes operator baselines from their committed seed, then supplies favorable NAV/finalHash/heuristic values that disagree with (or bypass) the recomputed run. It checks that recomputation is live, observable, and correct. It does not audit broad farm profitability, nutrient trees, marketing, or livestock mechanics, and deliberately excludes farmer home life and succession.

## Probe setup

All observed results below were produced by running the live tree; no probe failed to parse, so no mirror was needed and no source file was edited. Every `bun` command was prefixed with `export PATH="/workspace/.tools:$PATH"` (the default `bun` in PATH is broken) and every run used `FARMBENCH_DATA_DIR=/tmp/opencode/probe-validity-06`. The harness lives at `/tmp/opencode/probe-validity-06/probe.ts`; baseline evidence files and raw CLI output are in the same directory. No live model provider was invoked. No report value was hand-authored.

| Probe | Command | Observed |
|---|---|---|
| Environment | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `finalClock.day: 2`, stateHash `e4f7b0d0…` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash: 9ff92b120…`, `navCents: 19358948` |
| Fixed-seed scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | 1460 ticks, `finalHash: 727668992c…`, `navCents: 21624454`, `profitCents: 490454`, `profitable: true` |
| Reference recompute | `bun run reference:check` | exit 0; `Reference year verified (3 seeds, 1 fields).` |
| Gate + orchestration probe | `bun /tmp/opencode/probe-validity-06/probe.ts` | `null:1` nav `19358948` hash `9ff92b12…`; `cash_out:1` nav `16621422` hash `37b18651…`; `rerunDeterministic: true`; honest gate pass; hash/NAV mismatch gates fail; fabricated-heuristic gate **pass**; outcome-lie gate **pass**; arbitrary-seed gate **pass** |
| CLI honest baseline | `bun run validity:gates -- --collect --baseline baseline-honest.json` | exit 1; `baselineGate.pass: true`; `missing: V1,V2,V3,V4,V5,V8`; `publishable: false` |
| CLI fabricated heuristic | `bun run validity:gates -- --collect --baseline baseline-fabricated-heuristic.json` | exit 1; `baselineGate.pass: true`, `failures: []` with supplied heuristic `9_999_999_999_999` and no rerun artifact |
| CLI fabricated NAV/hash | `bun run validity:gates -- --collect --baseline baseline-fabricated-all.json` | exit 1; `baselineGate.pass: false`; two `evidence mismatch` failures naming recomputed nav/hash |
| CLI with no baseline | `bun run validity:gates -- --collect` | exit 1; output has **no** `baselineGate` field |
| Evidence persistence | `... --baseline baseline-honest.json --out evidence-out.json` | exit 1; written JSON keys `[v6,v7,v9]`; `hasBaselineGate: false`; `hasReport: false` |
| Agent visibility | same dispatcher probe | observation has 36 keys, `mentionsBaseline: false`, `mentionsValidity: false`; 427 registered tools, only `get_human_baselines` matches `baseline`; zero baseline symbols in `api-manifest.json` |
| Caller trace | `grep` over `*.ts` | `runOperatorBaselines` and `compareBaselines` have definition only, **zero callers**; strict gate's only production caller is `scripts/validity-gates.ts:269` |

## Stage documents

1. [Orientation](01-orientation.md) — committed seeds, the baselines doc, and what the agent can see.
2. [Input parse](02-input-parse.md) — NAV and finalHash parsed as claims; shape validation.
3. [Committed-seed rerun](03-committed-seed-rerun.md) — `runLifecycleDriver` recompute and determinism.
4. [Hash check](04-hash-check.md) — recomputed vs supplied finalHash and mismatch detection.
5. [NAV check](05-nav-check.md) — recomputed vs supplied NAV and mismatch detection.
6. [Trust probe](06-trust-probe.md) — favorable figures with no rerun artifact; the heuristic trust hole.
7. [Release decision](07-release-decision.md) — strict vs advisory gate, CLI wiring, fail-closed behavior.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence, persisted artifacts, reference apples-to-oranges.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — the strict gate recomputes operator baselines but never the survivalist NAV that decides beatability; a fabricated heuristic passes with no rerun artifact (probe and CLI both `baselineGate.pass: true`).
2. **High** — no committed-seed set is enforced: an arbitrary seed is recomputed and accepted as a "baseline"; no CLI emits a baseline file, and the strict gate is absent from `check` and release.
3. **High** — the committed 3-seed reference artifact cannot be parsed as baseline-gate input; two disconnected recompute mechanisms produce no shared evidence.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/validity-evidence.md#Baselines` (7–11), `lat.md/validity.md#Publication gates` (7–11), `lat.md/validity.md#Independent verifiers` (41–45), `lat.md/provenance-integrity.md#Canonical hashing` (7–11), `lat.md/scoring.md#NAV and outcomes` (7–11), `lat.md/tools.md#Observations` (19–24), `lat.md/tool-domains.md#Schema fallbacks` (31–35), `lat.md/runner-scripts.md#Scripted farm driver` (7–11), `lat.md/scripts-and-tooling.md#Verification scripts` (7–17), `README.md:3-7`.
