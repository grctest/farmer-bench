# Stage 1 — Orientation

`get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation status`, `get_observation` and `get_profit_levers` expose due work, BCS, cover, predator risk and enabling tools; two advertised relief readouts are misleading because of F12-02. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | read tools in `animalCareToolEntries`, `observeToolEntries`, `profit-levers` |
| Reachable | Pass | default opening has herds/fields; phase `*` reads |
| Executed | Pass | `buildObservation`, `speciesChoreAlerts`, `careStatus` build payloads |
| Effective | Partial | `shornSheep`/`heatRelief` readouts can never be true via `shear_wool` (F12-02) |
| Observable | Pass | due hoof/shear/drench, BCS, feed cover, predator risk named with enabling tools |
| Settled/durable | Pass | observations are projections of persisted state |
| Repeatable | Pass | read-only, no mutation |

## Complete trace

- **Public tool / schema:** read-only tools (`get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation action:status`, `get_observation`, `get_profit_levers`) with provider-visible schemas from `exportToolSchemas`.
- **Registration / predicate:** `animalCareToolEntries`, `observeToolEntries`, `profitLeversToolEntries` → `TOOL_REGISTRY`; `availableToolsForState` (phase `*` for reads); `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool`.
- **Handler:** `registry/animal-care.ts`, `registry/observe.ts`, `registry/profit-levers.ts` call `buildObservation` and the species/care read helpers.
- **Engine mutation:** none (read-only). `shearReliefActive` (livestock-husbandry.ts:1616) feeds `shornSheep`/`heatRelief` at :224/:411/:436, but the care fields it reads are never written by `shear_wool` (F12-02).
- **Scheduler / Night:** `speciesChoreAlerts`, `advanceSpeciesChoresNight` produce due/due notices.
- **Persisted state / invariants:** herd `care`, `woolLastShearYearIndex`, reserves, predation records; `assertLivestock`.
- **Observation / alert:** enabling tools named for hoof/shear/drench and predation.
- **Ledger / NAV:** none for reads.
- **Source symbols:** `engine/observe.ts#buildObservation`, `engine/species-husbandry.ts#speciesChoreAlerts`, `engine/livestock-husbandry.ts#shearReliefActive:1616`, `engine/care.ts#careStatus`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
