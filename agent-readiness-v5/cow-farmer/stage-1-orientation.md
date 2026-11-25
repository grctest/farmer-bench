# Stage 1 — Orientation

## Intent

`lat.md/livestock.md#Herds`, `lat.md/livestock.md#Dairy and processing`, `lat.md/livestock-systems.md#Preventive herd health`, `lat.md/livestock-systems.md#Advanced reproduction`, and `prompts/02-cow-farmer.md` §3.1 require an agent to discover herd condition, calving/lactation stage, care-due reasons, health programmes, reproduction protocols, forage cover, and useful profit levers before acting.

## Surface trace

| Surface | Exposed | Reachable | Functional | Agent can discover/execute? |
|---|---|---|---|---|
| `get_herd_status` | Yes, all phases | Yes | Partial | Yes for herd/cohort/individual reads; some derived fields are wrong or incomplete |
| `get_herd_health_status` | Yes, once livestock exists | Yes | Yes | Partial: bare call defaults to first herd; programme results/due work are visible |
| `get_advanced_reproduction_status` | Yes, once livestock exists | Yes | Partial | Partial: only herds with `advancedReproduction`; normal breeding is omitted |
| `get_profit_levers` | Yes | Yes | Yes | Partial: useful levers exist, but starter poultry/crop levers rank ahead of cattle setup |
| `get_crop_guide` + `manage_forage status` | Yes | Yes | Partial | `get_crop_guide` is generic crop guidance; forage-specific status is a separate tool |
| `get_observation` / alerts | Yes | Yes | Partial | Calving/tank/health alerts exist; reserve thresholds and dairy dump share mislead |

## What works

- `get_herd_status` publishes health, condition, feed/water reserves, care status, treatment withdrawal, standstill, colostrum, minerals, breeding, lactation day, SCC, components, tank temperature, housing, and detail pages. See `src/farmbench/tools/registry/foundation.ts:184` and `src/farmbench/tools/registry/foundation.ts:660`.
- `buildObservation` includes herd care due reasons and housing headroom in `readiness.herdCare` (`src/farmbench/engine/observe-views.ts:1568`), plus calving, dry-off, tank, health-programme, reproduction, forage, manure and water-operation alerts (`src/farmbench/engine/observe-views.ts:1757`).
- `get_herd_health_status` returns scheduled tasks, due tasks, and programme coverage (`src/farmbench/tools/registry/herd-health.ts:87`).
- `get_profit_levers` uses the same visible opportunity catalog as observations (`src/farmbench/tools/registry/profit-levers.ts:17`; `src/farmbench/engine/profit-opportunities.ts:681`). Dairy, herd, health, processing and bootstrap-herd levers are present.

## Broken or misleading now

1. **M7 — reserve alerts use generic 5 kg/30 L needs, not cattle requirements.** `reserveAlerts` defaults at `src/farmbench/engine/livestock-reserves.ts:716`; `herdDecisionProjection` uses the same defaults at `src/farmbench/engine/observe-alerts.ts:1184`. A 40-head dairy herd can be days short on real 22 kg/head feed while the observation still reports comfortable cover. `get_herd_status` does use catalog needs, so the agent must know to call it.
2. **M4 — dairy `dumpShare` is binary and wrong in both herd status and observation.** `src/farmbench/tools/registry/foundation.ts:457` and `src/farmbench/engine/observe-views.ts:1427` report `1` for any tank temperature above 3 C or a non-working cooler. The live gate is zero through 4 C, then graded to 1 at 9 C (`src/farmbench/engine/dairy-operations.ts:189`).
3. **M2 — dates are incomplete or clipped.** `get_herd_status.calvingDate` returns only `day + remainingDays` with no year (`src/farmbench/tools/registry/foundation.ts:480`), so late-year calvings can appear as impossible day numbers. Sync and health-task due dates clamp to day 365 instead of rolling the year (`src/farmbench/engine/advanced-reproduction.ts:166`; `src/farmbench/engine/herd-health-programme.ts:107`).
4. **M7 — normal breeding is absent from advanced-reproduction status.** That tool only lists herds carrying the optional advanced seam (`src/farmbench/tools/registry/advanced-reproduction.ts:85`); an agent must separately call `get_herd_status`.
5. **H9 — generated schemas are not task-specific.** Runtime schema export showed hundreds of unrelated properties for `buy_livestock`, `manage_livestock`, `run_herd_diagnostic`, and other cattle tools. `fallbackArgKeysFor` merges the global common-key list into every generated tool (`src/farmbench/tools/input-schema-fallbacks.ts:346`, `src/farmbench/tools/input-schema-fallbacks.ts:471`), and `REQUIRED_TOOL_ARGS` does not cover these tools (`src/farmbench/tools/registry.ts:255`).
6. **Starter-state bias.** The canonical opening includes 60 layers (`src/farmbench/engine/scenario.ts:141`). Runtime `get_profit_levers` therefore led with `poultry`, then `crop`, before cattle processing/herd levers. A cattle-only agent must first liquidate the starter flock, which is not itself a lossless transition.

## Exact fixes

- In `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` and `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, derive feed/water needs from the animal catalog by species; do not use `DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD`/`DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD` for known cattle.
- In `src/farmbench/tools/registry/foundation.ts#herdStatus` and `src/farmbench/engine/observe-views.ts`, publish `tankDumpShare(herd.tankTempC ?? 3)` rather than a binary comparison.
- Add a shared absolute-date helper for breeding, scheduled parturition, sync AI, and health tasks; return `dueYearIndex` and `dueDay` everywhere.
- Include ordinary `herd.breeding` in `get_advanced_reproduction_status`, or rename/describe it as advanced-only and point to `get_herd_status`.
- Replace generated cattle-tool schemas with hand-written discriminated schemas: required `action`/`herdId`, action-specific required arguments, closed enums, and no global common-key union.

## Verdict

**Partial.** Orientation is information-rich but not reliably decision-correct. A careful agent can infer the right calls, but a schema-driven agent faces noisy schemas and can trust wrong reserve/dump/date readouts.
