# Standard-flag-neutrality farmer — readiness audit index

Scope: one narrow systems lens — **do explicit standard flags leave `stateHash` untouched and keep realism-only physics off?** The audit runs the same `--seed 1` farm with implicit defaults and with explicit `standard` spatial flags, compares opening and 365-day terminal hashes, NAV, system sets and raster allocation, then traces each documented helper to a live caller. It does not audit realism-v1 feature depth, calibration, profitability, home life or succession.

## Probe setup

Every number below came from an executed command/probe; none was hand-authored. Environment: `export PATH="/workspace/.tools:$PATH"` (default `bun` is broken; working Bun is 1.4.4), `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-07`. `bun run farmbench smoke --seed 1` passes (1460-tick plumbing, hash `e4f7b0d0…`).

**Transient external edit / mirror note.** While this audit ran, another process was mid-refactor in `src/` and the live tree stopped parsing: `observe.ts` declares `NAMED_DEADLINE_HORIZON_DAYS` locally *and* imports it; `observe-alerts.ts` has an unterminated JSDoc that swallows `obligationDeadline`; `registry/clock.ts` still imports wake helpers from `observe.ts`. Per the operator instruction I did **not** edit `src/`. Instead I mirrored the tree to `/tmp/opencode/probe-spatial-07-mirror` with `git archive HEAD …` (stable committed snapshot) and ran every probe there with the repaired bun. Lens-critical `facade.ts` is byte-identical between `HEAD` and the live tree (`git diff HEAD -- src/farmbench/engine/facade.ts` is empty); `run-config.ts`, `tick.ts`, `systems.ts`, `grid-tick.ts` and the CLI/driver symbols were cross-checked in both trees and are semantically identical. Findings cite live-tree line numbers; probe outputs come from the mirror.

Probes actually executed (all fixed `--seed 1`, no live model provider):

| Probe | Command | Observed |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | exit 0; `phasesAdvanced: 4`, hash `e4f7b0d0…` |
| Implicit year | `bun run farmbench run --seed 1` | exit 0; `steps: 1460`, `finalHash: 718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3`, `navCents: 21175513` |
| Explicit ruleset | `bun run farmbench run --seed 1 --ruleset standard` | `finalHash: 1d73c3fa0f60d33b47bcb25e503415a24a4bd3276b0fed27987977829c29fd5b`, `navCents: 21175513` |
| Explicit spatial | `… --ruleset standard --cellM 10` | same `1d73c3fa…` / `21175513` |
| Explicit full standard | `… --ruleset standard --cellM 10 --livestock-detail herd` | same `1d73c3fa…` / `21175513` |
| cellM only | `… --cellM 10` | same `1d73c3fa…` / `21175513` |
| Unknown ruleset | `… --ruleset bogus` | exit 2; `--ruleset must be either "standard" or "realism_v1".` |
| Parser probe (in mirror) | `probe.ts`: `parseRulesetId`/`parseSpatialCellM`/`parseLivestockDetail` | `bogus`, `cellM=7`, `detail=bogus` each throw the documented `RangeError`; valid values resolve |
| Resolution probe | `probe.ts`: `resolveSpatialConfig` / `resolveRunConfig` | default == explicit `STANDARD_SPATIAL` == `{cellM:10}`; `realism_v1` == `REALISM_SPATIAL`; resolved run configs deep-equal |
| Opening hash probe | `probe.ts`: `createRun` implicit vs explicit vs realism | implicit `a103cd89…` / explicit `b1305710…` / realism `245d60cc…`; NAV all `26586000` |
| Hash attribution | `probe.ts`: add/strip `runConfig` and `competitors` | explicit minus both == implicit `a103cd89…`; adding `runConfig` alone to implicit == explicit minus competitors `5d256165…` |
| System probe | `probe.ts`: `standardSystemNames`, session systems, `assertSameSystemSet` | implicit == explicit (12 names); realism adds `supplyShocks` (13); extra `supplyShocks` on standard throws `extra [supplyShocks]` |
| Physics probe | `probe.ts`: `gridTickEnabled`, field `gridRef`/`zones` after 1460 ticks | standard both false / 0 / 0; realism opening has 1 `gridRef` + 1 zone, `gridTickEnabled: true` |
| 365-day persona probe | `probe.ts`: `createSession` → `invokeTool('end_phase'/'end_day')` ×1460 → `snapshot` | implicit `718082a3…`, explicit `1d73c3fa…`; **NAV equal** `21175513`, hashes unequal |
| Score probe | `probe.ts`: `scoreFarmRun(opening, terminal)` both runs | both `{nav: 21175513, profit: -5410487, outcome: 'completed'}` |
| Edge probe | `probe2.ts`: standard + `{cellM:1, zonesEnabled:true, gridEnabled:true}`, `livestockDetail:'individual'` | zones/grid forced off, 0 rasters; hashes drift to `6268d7cd…` / `3f85b622…`, NAV unchanged |
| Tool-surface probe | `probe2.ts`: `listTools()`, `invokeTool('get_run_config')` | 403 tools; `get_run_config` + `get_observation` present, no `set_run_config`; implicit tool returns `runConfig: null`, explicit returns full config |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees and how flags enter the public surface.
2. [Ruleset parsing](02-ruleset-parsing.md) — `parseRulesetId`, `resolveRunConfig`, unknown-value rejection.
3. [Spatial resolution](03-spatial-resolution.md) — `STANDARD_SPATIAL`, `resolveSpatialConfig`, equivalence to the default.
4. [Hash neutrality](04-hash-neutrality.md) — the broken contract: where the drift is written and its magnitude.
5. [Physics gating](05-physics-gating.md) — rasters, zones and grid tick stay off under explicit standard flags.
6. [System order](06-system-order.md) — canonical order, expected-set assertion, no realism system in a standard tick.
7. [NAV comparability](07-nav-comparability.md) — equal-NAV/hash-drift blind spot in scoring and leaderboards.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day evidence, its absence from the run result, and missing metamorphic coverage.

## Top three findings

1. **Critical** — explicit standard flags attach `runConfig` and a seeded competitor arena to scored state, so identical 365-day NAV runs get different `stateHash` (`718082a3…` vs `1d73c3fa…`); the contract in `lat.md/architecture.md#Rulesets and comparability` is false on every flagged path.
2. **High** — even a no-op standard override (`cellM: 1` or `livestockDetail: 'individual'`) changes the opening hash with zero physics effect, proving the drift is provenance leakage rather than simulation.
3. **High** — `scoreFarmRun` and the run result carry NAV/hash but no ruleset/spatial fingerprint, so equal-NAV hash drift cannot be detected by scoring, validity gates, or the leaderboard.

## Documentation grounding

Design intent read: all 59 non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/architecture.md#Rulesets and comparability`, `lat.md/engine-support.md#Rules and calibration`, `lat.md/spatial-realism.md` (`#Grid truth`), `lat.md/design-decisions.md#Realism behind data presence` and `#Comparability contracts`, `lat.md/simulation.md#Tick ordering`, `lat.md/catalog.md#Run configuration`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tools.md#Observations`, `lat.md/testing-readiness.md#Stress horizons and comparability` (the prior audit that first recorded "standard state hashes differ when flags are stated explicitly"), `lat.md/validity.md#Exploits, metamorphic, and counterfactual`, `lat.md/provenance-integrity.md#Canonical hashing`.
