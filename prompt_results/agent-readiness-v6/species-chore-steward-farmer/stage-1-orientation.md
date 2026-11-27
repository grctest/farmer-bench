# Stage 1: Orientation — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Verdict
Technical support: **Partially functional** — eligible species, intervals, costs and health deltas are visible in the published constant and in alerts, but `get_species_status` exposes only a due *count*.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Six chores with costs/intervals/health deltas | `SPECIES_CHORES` `engine/species-husbandry.ts:100-143` | source-verified | pass |
| Species eligibility mapping | `detailKindFor` `engine/species-husbandry.ts:167-174` | source-verified | pass (layer/broiler→poultry; sheep/doe/goat→small_ruminant; guardian_dog/dog→working_dog) |
| Guardian dogs publicly buyable | `catalog/data/animals/animals.json:133` (`id: guardian_dog`) | source-verified | pass |
| Registration state/due chores/cost/health visible | `get_species_status` `tools/registry/species-husbandry.ts:77-98`; `speciesChoreAlerts` `engine/species-husbandry.ts:450-510` | source-verified | partial: status returns `due: alerts.length` only |
| Full due detail (id, message, enablingTool, severity) | `speciesChoreAlerts` → `observe-views.ts:2880` | source-verified | pass via `get_observation`, not status |
| Litter/brooder/egg units visible | `get_species_status` spreads `herd.speciesDetail` `:93` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `get_species_status` (domain `livestock`, phase `*`, `readOnly: true`) at `tools/registry/species-husbandry.ts:76-98`; generated closed schema from `tools/input-schema-fallbacks.json` key `get_species_status` (39 keys incl. `herdId`/`herd_id`).
- **Registration/availability**: no prerequisite declared; `availableToolsForState` filters phase `*` plus `hasDomain` when `prerequisite` set (`tools/registry.ts:714-733`). Read-only tool is callable in every phase including night (`runner/dispatcher.ts:1064-1084`).
- **Handler**: maps registered herds (`speciesDetail !== undefined`) to `{herdId, speciesId, ...speciesDetail}` and adds `due` count (`:88-96`).
- **Engine mutation**: none (read-only).
- **Night caller**: none needed.
- **Persisted state/invariants**: `SpeciesDetailState.kind` is one of `poultry|small_ruminant|working_dog`; asserted at `engine/state/invariants-extra.ts:552`.
- **Observation/alert**: full alerts (each with `id`, `message`, `severity`, optional `enablingTool`) are spread into observation at `engine/observe-views.ts:2880`.
- **Ledger/NAV**: no posting; `livestockNavValueCents` (`engine/zone-observability.ts:304`, consumed in `engine/scoring.ts:446`) values registered herds as ordinary livestock.
- **Exact symbols/evidence**: as table.

## Finding
F2 (Medium) — status truncates due detail to a count; see findings-and-fixes.md.
