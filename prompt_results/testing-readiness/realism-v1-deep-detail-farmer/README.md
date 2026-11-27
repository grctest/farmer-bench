# Analysis-only audit — the realism_v1 deep-detail farmer

This folder holds a **deep, analysis-only readiness audit** of the opt-in `realism_v1` stack under sustained agent use: sub-field zones, 1 m grid truth, cohort/individual livestock, zone commits, coverage masks, and grid snapshots. It executes `testing_prompts/06-realism-v1-deep-detail-farmer.md` sections 1–5 and delivers section 6.

No source code, rules, golden fixtures, catalogs, or `lat.md` files were modified. No fix was implemented — `findings-and-fixes.md` gives proposed fixes in prose only.

## Scope

- **In scope:** configuration/ruleset parsing, spatial defaults, zone + grid observability, zone-based work orders and coverage encoding/RLE caps, proportional zone commits, livestock detail (cohort/individual, SEIR, EPDs, caps, paging), grid/detail ticks in the canonical order, grid snapshot/delta replay, NAV/scoring comparability, and the divergence guard.
- **Out of scope (prompt guardrail):** the farmer's home life and post-death succession.
- **Ruleset guardrail:** no comparison mixes rulesets on one leaderboard; every hash comparison is standard-vs-standard or realism-vs-realism on a fixed seed.
- No canonical system order or golden fixture was edited to make any divergence disappear.

## Seeds, environment, and runtime method

- Seed: `1` for every probe (seed `2` used only to re-check standard hash stability).
- Runtime: `/workspace/.tools/bun` (Bun 1.4.4); `bun` is not on `PATH`.
- Probe scripts live under `/tmp/opencode/realism-v1-deep-detail-farmer/` and import the current tree by absolute path. No live model provider was called.
- Dispatcher path: `createRun` → `createSession` → `invokeTool`, with phases advanced through the public `end_phase`/`end_day` tools. Engine-level checks use `createRun`/`endPhase`/`runTick` directly.
- The prompt's CLI flags map to `createRun` options as: `--ruleset realism_v1` → `rulesetId:'realism_v1'`, `--cellM 1` → `spatial:{cellM:1}`, `--livestock-detail individual` → `livestockDetail:'individual'`. `CreateRunOptions extends RunConfigSelection` (`src/farmbench/engine/facade.ts:38-48`); a bare top-level `cellM` is **not** a valid option — it must be under `spatial`.

### Probe scripts and commands

| Script | Command | Purpose |
|---|---|---|
| `probe1-config-and-observability.ts` | `/workspace/.tools/bun /tmp/opencode/realism-v1-deep-detail-farmer/probe1-config-and-observability.ts` | Config parsing (valid/invalid), resolved config, opening zones/gridRef, `get_zone_detail`/`get_grid_status`/`get_management_zones`, grid-tick stats |
| `probe-crash-isolation.ts` | `/workspace/.tools/bun /tmp/opencode/realism-v1-deep-detail-farmer/probe-crash-isolation.ts` | Six-way matrix: ruleset × detail, 8 direct `endPhase` ticks, offending-animal capture |
| `probe2-comparability.ts` | `/workspace/.tools/bun /tmp/opencode/realism-v1-deep-detail-farmer/probe2-comparability.ts` | Standard hash stability (implicit vs explicit config), realism divergence, system-set wiring, divergence guard |
| `probe3-zone-workorder-caps.ts` | `/workspace/.tools/bun /tmp/opencode/realism-v1-deep-detail-farmer/probe3-zone-workorder-caps.ts` | Cap constants, `coverageGridForOrder` by cellM, RLE/fallback, `zoneFactor` composition, zone-commit idempotency, paging |
| `probe4-followups.ts` | `/workspace/.tools/bun /tmp/opencode/realism-v1-deep-detail-farmer/probe4-followups.ts` | Correct commit-bit idempotency, `get_herd_status detail=individual` |
| `probe5-livegrid-dispatcher.ts` | `/workspace/.tools/bun /tmp/opencode/realism-v1-deep-detail-farmer/probe5-livegrid-dispatcher.ts` | Live grid summary through dispatcher-driven ticks |
| `probe6-grid-snapshot-delta.ts` | `/workspace/.tools/bun /tmp/opencode/realism-v1-deep-detail-farmer/probe6-grid-snapshot-delta.ts` | Snapshot/delta encode-decode-restore round trip |

All probes ran to completion except for two script-level errors that were corrected and re-run (wrong tick return type; wrong `decodeFieldDelta` arity) — those were probe bugs, not product behavior, and the corrected outputs are the ones cited here. Where a probe could not establish a claim, the relevant document says **needs runtime confirmation**.

## Verdict table per subsystem

| Subsystem | Verdict | One-line summary |
|---|---|---|
| Configuration | **Guarded** (with one comparability caveat) | Unknown ruleset/cellM/detail fail closed; standard forces spatial off; but an explicit standard config produces a different state hash, and `standard` + `individual` is recorded anyway. |
| Zones / grid | **Partial** | 1 zone + 1 m gridRef attach under realism and are observable/paged; "up to 6 zones" is not produced by the canonical opening; 1 m coverage masks are capped out on a 40-acre field. |
| Zone commits | **Guarded** | `zoneFactor` composes exactly; coverage is acres-exact; commit bit is stamped by the scheduler caller; `applyProportionalFieldEffect` is private. |
| Livestock detail | **Unguarded / broken** | `individual` detail crashes on the first growth tick: fractional `ageDays` violates the integer invariant. `cohort` and `herd` survive. |
| Night ticks | **Guarded** (transitive ordering) | Grid/detail work runs inside agronomy/livestock slots, not as named canonical systems; divergence guard throws correctly. |
| Persistence | **Guarded** | Snapshot and dirty-chunk delta round-trip exactly and hashes verify; one stale-checksum diagnostic on non-cropped fields. |
| Comparability | **Unguarded / broken** | Explicit standard flags change the hash; realism adds `supplyShocks` physics beyond the documented scope; standard and realism never share hashes. |

## Summary

The realism stack is **partially reachable**. With `cohort` (or `herd`) detail, a 1 m gridded run opens with one zone and a 1 m `gridRef`, observes grid truth through paged tools, ticks dirty chunks, and round-trips snapshots exactly. The exact configuration the prompt names — `--livestock-detail individual` — is **not reachable past day 1**: the first per-head growth step writes fractional `ageDays` and the next invariant scan throws. Separately, the comparability promise is weaker than documented: explicitly passing standard flags changes the state hash, and realism wires extra `supplyShocks` physics. These are reported, not fixed.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact proposed fixes.
