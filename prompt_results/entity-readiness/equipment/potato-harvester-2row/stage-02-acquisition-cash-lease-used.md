# Stage 02 — Acquisition: cash, lease and used condition (Potato harvester (2-row trailed))

**Verdict:** Partially functional (duplicate-purchase guard missing)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

`buy_machine` posts one balanced ledger entry and stamps the asset; `leaseMachineCostCents` prices `monthly × months` and the lease tool posts through the ledger. Used condition 58 / 2,000 h lowers the sale-quote basis and raises hazard. The unique-asset guard, however, is limited to `milking_parlor`.



## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Exposed | source-verified | tools/registry/machinery.ts#buy_machine (864), #lease_machine (1703) | Closed fallback schemas admit `equipmentId`, `used`, `financed`, `options`, `machineId`, `months`/term keys. | Pass (with COMMON-06) |
| Reachable | source-verified | engine/equipment-acquisition.ts#machineTierAllowedFor (38-50) | T2/T3 need `equipment_training` or saved `operatorQualifiedTiers`; T1 machines ungated. | Pass |
| Executed | source-verified | registry/machinery.ts:876-1344; engine/equipment-acquisition.ts#buyMachine (53-80) | One balanced `applyEffects` posting (1284-1301) + `cashAlreadyPosted` asset write; id issued from persisted set (939). | Pass |
| Effective | source-verified | registry/machinery.ts:1192-1222; machinery.ts#USED_MACHINE_CONDITION = 58, USED_MACHINE_SALE_HAIRCUT_PCT = 0.25 | Used unit mints condition 58 / 2,000 h at the catalog `used_price_cents` and sale-quote basis; `machineWorkRateFactor(58) ≈ 0.86`, `breakdownHazard` rises. | Pass (source-derived) |
| Settled / durable | source-verified | engine/effects.ts:115; engine/ledger.ts#postLedgerEntry (141) | Debits and credits balanced per posting; invariant asserted by `applyEffects`. | Pass (with COMMON-09) |
| Observable / guard | source-verified | registry/machinery.ts:986-1028, 1176-1182 | `DUPLICATE_EQUIPMENT` only for milking_parlor; `INSUFFICIENT_CASH`, `LEAD_TIME_EXCEEDS_HORIZON` specific and non-destructive. | Fail (COMMON-01) |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `potato_harvester_2row` ('Potato harvester (2-row trailed)'), specialist / T2, 150 hp, 1.8 m, 2 ac/h, capabilities `harvest`, crop scope `[potato]`; prices 6,800,000¢ / 3,570,000¢ / 153,000¢ and 35 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

No additional entity-specific deviation from the shared machinery chain was found in current source.

## Findings for this stage

#### HARV-01 — Custom hire is generic `combine_harvest`, not a potato-lifting service [Medium]

Evidence class: source-verified. `CONTRACTOR_SERVICE_IDS` (`contractor-capacity.ts:25-34`) offers `combine_harvest, spraying, hauling, tiling, baling, trucking, till, plant, drill`; there is no potato-lift or root-crop service. A quote can be compared (`contractorQuotedRateCents`, `get_contractor_market`) but it prices a different operation.

**Fix:** Add a `potato_harvest` contractor service with its own peak week, pool and rate, and a scope check that binds it to potato fields.

**Positive regression:** At small acreage the custom-hire quote is below ownership amortisation and the agent books it.

**Negative regression:** An out-of-scope crop is refused by the custom-hire booking gate.

