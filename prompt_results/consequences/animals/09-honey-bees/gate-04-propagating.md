# Gate 4 — Propagating

## Verdict

**Partially functional.** Cross-entity propagation exists for crops, neighbours, stock, buyers and shared labour; colony-to-colony Varroa spread does not exist (F-10) and drift does not carry into honey grade (F-05).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` (`reposition` with `siteKind`, `split`, `accept_contract`); `create_work_order` (spray_field); `manage_sprayer action=notify`; Night `createApiarySystem`. |
| Registration / availability | Conditional work orders; `manage_bees` unconditional; spray orders via work-order tools. |
| Handler | `manageBeesReposition` / `manageBeesPlace` (site seam), `createApiarySystem` (drift + siting settlement), `manageApiaryContracts` (field binding). |
| Engine mutation | `assessHiveSiting` → `colonyHealthPerDay`/`herdHealthPerDay`; `beekeeperFallout` → `standingHit`/`feeDockShare`; `postCustomWorkStanding`, `recordNeighbourComplaint`; `pollinationFactor` → crop yield; `effectiveHives`/`rentedHivesForField`; `livestock[].healthPct` debit. |
| Scheduler / Night caller | `createApiarySystem` per tick; crop pollination applied in `agronomy.ts` via `canonicalPollinationFactor`; neighbour complaints persisted on tick. |
| Persisted state | `state.livestock[].healthPct` (`herdHazardPerTick`), `state.neighbours[]` standing/complaints, `state.notices` (`HIVE_STOCK_HAZARD`/`HIVE_WATER_HAZARD`/`BEEKEEPER_FALLOUT`), `state.extendedSystems...` standing, `state.apiary[].driftExposureFactor`/`sitingHazardFactor`, `state.apiaryContracts[].bloomSpray`/`feeFactor`. |
| Observation / alert | `apiaryAlerts` `apiary:siting` (hazard share); `get_apiary_quality` `sitingHazardFactor`/`driftExposureFactor`; `get_neighbours`; crop pollination readouts. |
| Recovery action | `reposition` off stock route/water point/sprayer route; `manage_sprayer action=notify` (coordination removes `feeDockShare` and standing hit); `split`/`requeen` to restore hive credit. |
| Buyer / disposal gate | Propagated damage shows as reduced `effectiveHives`, `fulfilledColonies`, contract `settlementCents`, `buyerStanding` and honey grade. |
| Ledger / NAV settlement | `postCustomWorkStanding`; `pollinationSettlementOnceKey` settlement; `computeNav` includes changed colony `valueCents` and livestock health-driven value. |
| Exact source symbols | `apiary-quality.ts#assessHiveSiting`, `#beekeeperFallout`, `#neighbourProximity`; `bees.ts#beeDriftExposureFactor`, `#createApiarySystem`, `#effectiveHives`, `#rentedHivesForField`, `#pollinationFactor`; `community.ts#nearestSensitiveNeighbour`, `#recordNeighbourComplaint`; `sprayer-hygiene.ts#pollinatorNoticeActive`. |
| Evidence class | `source-verified`. No runtime probe. |

## Propagation edges verified

- **Colony → neighbouring colonies:** none. `updateColony` takes only the colony's own `miteLevel`; the tick never copies mite load between entries (F-10).
- **Colony → crop:** `effectiveHives` (population share × health/100 × placementFactor) feeds `canonicalPollinationFactor` in `agronomy.ts`; weak/undelivered colonies reduce the crop factor. Confirmed coupling.
- **Colony → neighbour beekeeper/stock:** `assessHiveSiting`-driven siting hazard and `beekeeperFallout` increment `herdHazardPerTick` (livestock health) and `beekeeperHit` → `recordNeighbourComplaint` + `BEEKEEPER_FALLOUT` notice.
- **Colony → spray work order:** `contractBloomSpray` derives a breach from the persisted `spray_field` work order; delivered contract fee factor is docked by `beekeeperFallout.feeDockShare` (0.25).
- **Colony → honey buyer:** `buyerStanding` (delivered/missed contracts, residue violations, forced-treatment penalty) and `honeyGrade` propagate to `buyerChannelGate` / sale price.
- **Colony → shared labour:** `beeChoreWorkerAvailable` / `beeChoreBlocked` gates every chore on `state.labour.workers`.
