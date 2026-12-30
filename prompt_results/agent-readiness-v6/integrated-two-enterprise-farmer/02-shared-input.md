# 02 — Shared input

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Opening scenario: default seed-1 standard farm · Horizon: 365-day attempt.

Primary seam: `manage_bees action=establish` / `action=place` → `effectiveHives` → `canonicalPollinationFactor` in the agronomy and harvest settlement paths.

## Bees + crop trace

1. **Establish:** `manage_bees` (order 82, domain `apiary`, phase `M/A/E`) — `establish` is catalog-gated by `apiary.colony.max_colonies = 30` and `hive_value_cents = 25,000`; it books `apiary` debit / `cash` credit, allocates a deterministic colony id, and stores the colony with `placement: 'yard'`, `placementFactor: 1`, `placementConfigured: false`.
2. **Place:** `manage_bees action=place` accepts `colonyId`, `site` (`yard | near_bloom | spray_adjacent`), and optional briefing fields `fieldId`, `siteKind` (`yard | near_bloom | spray_adjacent | stock_route | water_point`), `standPlanId`, `standId`, `waterCheckPassed`. The handler validates the site kind, parses the briefing, and persists `placement`, `placementFactor`, `placementConfigured: true`, `geographyBasis`, and the bounded `apiarySeams` patch (`fieldId`, `siteKind`).
3. **Factor computation:** `effectiveHives(apiary, excludedColonyIds)` weights each live colony by `population / 20,000`, `healthPct / 100`, and `placementFactor`.
4. **Crop use:** `canonicalPollinationFactor` calls `pollinationFactor` with the field's `cropId`, `effectiveHives`, `acres`, and resolved field weather. It is applied during the agronomy `flowering` tick (`agronomy.ts`) and again at harvest completion through `harvestPollinationValueFactor` in `crop-completion-harvest.ts` and `crop-zone-commit.ts`. The factor is bounded to `1 ± 0.15 × sensitivity`.
5. **Crop quality use:** `fieldPestQuality` is the separate pest-quality authority; pollination is not folded into it. The flowering status read publishes `pollination.factor`, `hivesRequired`, `hivesEffective`, and a `pollinationDeficit` alert/enabling tool.

## Evidence matrix — shared-input stage

| Requirement | Finding | Evidence class | Exact source |
|---|---|---|---|
| Tool registration / schema | `manage_bees` is one registry entry at order 82, actions include `establish` and `place`; fallback schema admits `colonyId`, `site`, `siteKind`, `fieldId`, `standPlanId`, `standId`, `waterCheckPassed`; invalid `siteKind` (probe used `field_edge`) is refused with the allowed list | runtime-probed + source-verified | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `input-schema-fallbacks.json`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` |
| Establishment state mutation | Probe: `establish` returned `OK`; `state.apiary` then held `B-001` (population 20,000, health 80%); ledger moved 25,000 c | runtime-probed | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` (`establish` branch) |
| Placement persistence | Probe: `place` returned `OK`; persisted `placement: "near_bloom"`, `placementFactor: 0.655`, `apiarySeams[0] = {colonyId: "B-001", fieldId: "F-001", siteKind: "near_bloom"}` | runtime-probed | `probes/probe-19-beecrop-loop.seed1.log`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` |
| Placement read by production | `effectiveHives` reads `placementFactor`; `pollinationFactor` is called from the agronomy flowering path and the two harvest completion paths | source-verified | `src/farmbench/engine/bees.ts#effectiveHives`; `src/farmbench/engine/bees.ts#pollinationFactor`; `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor`; `src/farmbench/engine/crop-zone-commit.ts` |
| Persisted input consumed downstream | The flowering status reader derives `hivesEffective` from `effectiveHives` + `rentedHivesForField` and surfaces `pollinationDeficit` / `enablingTool: manage_bees` | source-verified | `src/farmbench/tools/registry/observability.ts` (flowering `pollination` block); `src/farmbench/engine/observe.ts#buildObservation` |
| No parallel pollination economy | Hive service is read from persisted apiary state; no tool argument can set the pollination factor or effective-hive count. `manage_bees action=place` ignores geography caller values (`distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak`) and derives `geographyBasis` from landscape seams | source-verified | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`; `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` |
| Invariants | State after establishment/placement passes the dispatcher's `assertStateInvariants`; no tick boundary was crossed in the seam probe | runtime-probed + source-verified | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Alerts / observations | `get_apiary_quality` and flowering `get_field_status` publish the hive need, effective hives, and deficit | runtime-probed (`POST_READS` `OK`); flowering read source-verified | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/registry/observability.ts` |

### Alternate cattle + crop forage seam (prompt cross-check)

- `manage_forage` (order 24.85, `field_work`, phase `M/A/E`) exposes the exact operations `mow_forage`, `rake_forage`, and `bale_forage`; `schedule` creates a `forage_field` work order. Completion calls `applyForageWorkOrderCompletion` and `baleForage`; the bale path mints **one** ordinary `hay` inventory lot and one provenance record in the same ID seam (no second inventory row). `FORAGE_CROPS` is limited to `alfalfa` and `cover_mix`; silage is produced by `manage_pasture`, not by `bale_forage`.
- `manage_livestock action=feed` and `mix_tmr` (`inputsToolEntries`, order 51.1) are the receiving paths. `mix_tmr` requires a delivered, serviceable `tmr_mixer` and hay/silage/grain/mineral lots within published component shares; `evaluateRation` is the ration completeness authority.
- The exact feed/ration path is source-verified in `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#applyForageWorkOrderCompletion`, `#baleForage`, `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, `src/farmbench/engine/livestock-ration.ts#evaluateRation`, and `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`. F19-02 affects the budget/alert side of this seam, not hay-lot creation or feed consumption.

### Non-finding note on placement scoping

`apiarySeams.fieldId` is persisted and used by the rented-colony path (`rentedHivesForField`) and by projections, but on-farm `effectiveHives` is farm-wide and multiplies every colony by its `placementFactor`. In this single-field persona that yields the intended result; the multi-field limitation is recorded as Low finding F19-04.

## Gate verdict

- Exposed: **yes** for the primary and alternate seams.
- Reachable: **yes** (both actions executed; no hidden state needed).
- Executed: **yes** (state mutation persisted; schema validated).
- Effective: **source-verified** for the flowering/harvest factor; not runtime-probed past the placement step.
- Observable/recoverable: **yes** (placement factor, seam, hive deficit exposed).
- Settled/durable: **source-verified**; no downstream sale was reached in the probe.
