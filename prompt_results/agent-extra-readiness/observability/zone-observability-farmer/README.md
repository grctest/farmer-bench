# Zone-observability farmer — readiness audit index

Scope: one narrow systems lens — **do zone alert cause chains and paged spatial/herd reads work end-to-end through the public tool surface in realism, while standard stays byte-identical?** The audit runs fixed `--seed 1` runs through `createRun → createSession → invokeTool`/`advanceSessionPhase`, traces every named helper to a live caller, walks page cursors across synthetic 60-alert and 300-cell sets, and drives a zoned work order through settlement. It does **not** audit broad profitability, non-zone tech trees, or the farmer's home life / succession (out of scope per §5).

## Probe setup

All observed results below come from actual commands. Bun ≥ 1.3.14 is required; the default `bun` in PATH is broken, so every command prefixes `export PATH="/workspace/.tools:$PATH"`. Every probe uses the unique data dir `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-08`. No live model provider was invoked.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `stateHash: e4f7b0d0…` |
| Exposure + alert + page-bounds + cursor-walk + fidelity + action probe | `bun /tmp/opencode/zobs-probe.ts` (single script; imports from live `src/`) | 9 zone tools registered/visible/callable; 4 alert types with cause chains; 60/25 walk exact; 300-cell walk exact; `get_zone_alerts` limit 26 → `BATCH_TOO_LARGE`; `plant_field` zoned → `OK` with `zoneProgress` |
| 365-day realism + standard year | `bun /workspace/farmer-bench/.audit-probe-work/zobs-year-probe.ts` | both reach `ticks: 1460`; **0 zone alerts in 37 sampled observations** on both rulesets |
| Zoned-plant settlement (valid seed) | `bun …/zobs-action-probe-fixed.ts` | `seed_units: 1340400` → `populationFactor: 1` → order completes → `ZONE_COMPLETE:WO-001:Z-01` cause-chain alert in observation |
| Zoned-plant settlement (plausible seed) | `bun …/zobs-pop-std.ts` | `seed_units: 100` → `populationFactor: 0.0000746`; **standard settles `complete`, realism throws** `zone commit failed … populationFactor must be within 0.2..1.5` |
| Session-mutation probe | inline `bun -e` importing live `createRun`/`createSession`/`buildObservation` | `canonicalHash(state)` `7952f8…` → `fb1aed…` and observation `1ac449…` → `6f4f07…` solely from `createSession` |

**Transient external edit / mirror note.** A concurrent process introduced a duplicate `const activeEvents` declaration in live `src/farmbench/engine/observe.ts` (lines 872 and 1494), which made Bun fail to parse the tree mid-audit. Per instruction, the tree was mirrored to `/workspace/farmer-bench/.audit-probe-work/zobs-mirror/` and only `observe.ts` was replaced with its committed HEAD version (single declaration, byte-identical to HEAD). `zone-observability.ts`, `realism/zone-observation.ts`, and `runner/dispatcher.ts` were byte-identical between mirror and live at probe time. No `src/` file was edited by this audit; the live duplicate was gone by delivery time (`grep -c "const activeEvents" src/farmbench/engine/observe.ts` → `1`).

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — are paged zone/grid/herd tools registered, routed, callable, and schema-expressed?
2. [Alert source](02-alert-source.md) — `buildZoneAlerts`: cause chains, severity labels, four alert families.
3. [Briefing mapping](03-briefing-mapping.md) — `zoneBriefingAlerts`: does cause chain + severity survive into the observation?
4. [Page bounds](04-page-bounds.md) — `OBS_PAGE_MAX`, `paginate`, `pagingError`, limit/cursor rejection.
5. [Cursor walk](05-cursor-walk.md) — 60-alert and 300-cell walks: exactly-once, stable order.
6. [Fidelity split](06-fidelity-split.md) — empty in standard, byte-identical standard observations.
7. [Action](07-action.md) — can the agent act on a zone alert and settle it?
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence, or cosmetic mechanic?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — zoned plant with a plausible `seed_units` yields an out-of-range `populationFactor`; realism zone commit throws and aborts the season while standard settles the same call (F1).
2. **High** — `createSession` mutates standard `FarmRun.state`, changing its hash and observation and breaking the documented byte-identical/immutable-state contract (F2).
3. **Medium** — `zoneBriefingAlerts` flattens the structured cause chain into a message string, so the main observation loses the structured field (F3).

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/spatial-realism.md#Field zones`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/design-decisions.md#Realism behind data presence`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/state-model.md#Core and extensions`, `lat.md/simulation.md#Phase clock`, `README.md#Rulesets`.
