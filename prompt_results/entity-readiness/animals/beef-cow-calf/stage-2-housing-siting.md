# Stage 2 — Housing and siting: best and worst

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_housing` group (pasture/paddock/housing tools) registered once; `housingToolEntries` in `TOOL_REGISTRY` (`tools/registry.ts:144`). |
| Reachable | PASS | Housing tools have no livestock prerequisite; `buy_livestock` accepts `housing`/`housingId`; `availableToolsForState` phase/availability only. |
| Executed | PASS | Live tick reads herd `housing`, `shelterKind`, field `forageKgHa` and writes overstock/thermal penalties. |
| Effective | PARTIAL | Housing caps, grazing rotation, shelter and THI are real state; `HERD_HOUSING_CAPS` is a **penalty curve**, not a hard stocking block at tick time. |
| Observable / recoverable | PASS | Overstock notices, cold-stress notice, rotation rejection codes, `get_housing_status`. |
| Settled / durable | PASS | Pasture growth and forage debits persist on `state.fields`; residues/forage survive ticks. |
| Repeatable / economical | UNVERIFIED | No fixed-seed probe. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `buy_livestock` `housing:'confined'|'range'`, `housingId` — `tools/livestock/registry-livestock-sales.ts:1140-1166`; housing/paddock tools — `tools/registry/housing.ts` (`checkRotation`/`grazePaddock` at `:418`, `:427`, `:494`, `:544`); `manage_livestock action:shelter` — followups `shelterFollowup` at `registry-livestock-followups.ts:846-879` (fees open 0 / windbreak 8000 / shelter 22000 / barn 60000). |
| Registration / availability | `TOOL_REGISTRY` — `tools/registry.ts:380-429`; `providerVisibleTools` `:520`; `availableToolsForState` `:498-517`. |
| Dispatch | `validateToolArgs` — `runner/tool-validation.ts:39`; `normalizeToolArgKeys` — `tools/registry-types.ts:276`; `invokeTool` — `runner/dispatcher.ts:798`. |
| Handler | `buyLivestock` housing struct capacity check — `registry-livestock-sales.ts:1160-1191`; `grazePaddock`, `checkRotation` — `engine/grazing.ts:221,361`; `restPaddockGrowth` — `:298`; `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift` — `engine/housing-grazing.ts`. |
| Engine mutation | Night pasture growth on each field with `pastureAcres>0` — `engine/livestock.ts:394-418`; `pastureIntake` debits forage — `engine/livestock-tick.ts:797-804`; `HERD_HOUSING_CAPS` density → overstock penalty — `livestock-tick.ts:744-750`; `SUSTAINABLE_AU_PER_HA.beef_cow_calf = 2` — `:109-117`; grazing density → condition/mortality uplift — `:811-830`; thermal windbreak/barn relief — `livestock-ration.ts#shelterThermalRelief:834-875`, applied in `livestock-tick.ts:203-210`. |
| Scheduler / Night caller | `createLivestockSystem.run` — `engine/livestock.ts:338-681`, wired into `runTick` via `CANONICAL_SYSTEM_ORDER` — `engine/tick.ts:26,80`. Rotation itself is tool-driven, not scheduler-driven (`scheduler.md:11` admits many livestock chores bypass work orders). |
| Persisted state + invariants | `herd.housing`, `herd.shelterKind`, `field.forageKgHa`, `field.pastureAcres`; `assertStateInvariants` — `state/invariants.ts:89`; livestock depth validation — `state/invariants-livestock.ts:24-121`. |
| Observation / alert | `COLD_STRESS_DANGER`, `THERMAL_SHELTERED` notices — `livestock-tick.ts:211-236`; THI readout and heat-dome view — `engine/observe-views.ts:1129-1188`, `1606-1622`; `get_observation` carries them (`observe.ts:1669`). |
| Ledger / NAV | Housing fees post `bedding`/`utilities` debits via `payCost` in shelter/task handlers; no separate housing NAV bucket; herd value flows to `computeNav` — `scoring.ts:635`. |

## Assessment of the prompt's specific questions

- **Herd housing caps enforced by a live caller?** Yes — `HERD_HOUSING_CAPS.beef_cow_calf = 40` is read at `livestock-tick.ts:747` and drives `overstock` condition/mortality penalties; buy-side max 40 enforced at `registry-livestock-sales.ts:1185-1191`. `source-verified`.
- **Pasture and barn capacity reach `availableToolsForState`?** Yes — housing tools are registered globally; `housingStruct.capacityHead` is checked at buy time (`registry-livestock-sales.ts:1164-1184`). `source-verified`.
- **Grazing rotation real state consumed by tick?** Partially — paddock `restDays`, `grazePaddock`, `checkRotation` are real and tool-driven (`grazing.ts:221,298,361`; `registry/housing.ts:418-559`); the nightly tick grows forage from weather/nitrogen (`livestock.ts:401-417`) and debits `pastureIntake` (`livestock-tick.ts:797-804`) but does not itself call `checkRotation`. `source-verified`.
- **THI heat stress shown before committing stock?** The agent can see today's THI/heat-danger and a forecast (`observe-views.ts:1479-1503`, `1606-1622`, heat-dome armed state `:1186-1188`). There is no dedicated "before committing stock" gate; the information is in the observation. `source-verified`.
- **Overgrazed paddock reduces forage and condition?** Yes — `pastureIntake` consumes `forageKgHa`; `grazingDensity` → `overstockingConditionPenalty` and uplift — `livestock-tick.ts:797-830`. `source-verified`.

## Findings

- **BC-05 (Medium, cross-stage):** catalog `animals.json:45` lists `beef_cow_calf.feed = ["layer-ration","hay","silage"]`, omitting `mineral-mix`, while `SPECIES_RATIONS` requires `hay + mineral-mix` (`livestock-ration.ts:68-72`). The best-housing ration is therefore not discoverable from the animal catalog row. `source-verified`.
- Worst siting (barn past capacity / flood-prone) is represented by `HOUSING_CAP_EXCEEDED` and overstock/thermal penalties, but no flood-siting flag on `beef_cow_calf` exists in this entity's state. `source-verified`.

## Regression scenarios

- Positive: buy 6 head with `housingId` referencing a barn of `capacityHead >= 6`; later `manage_livestock action:shelter shelterKind:'barn'` posts 60000¢ and halves heat load at tMaxC 35. (Proposed.)
- Negative: `buy_livestock head:41` → `HOUSING_CAP_EXCEEDED`, no state change; `grazePaddock` on a paddock with `restDays < PADDOCK_REST_DAYS_REQUIRED` → rotation rejection with no forage debit. (Proposed.)
