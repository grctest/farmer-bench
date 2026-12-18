# Stage 8 — Winter, cold and storm exposure

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| A storm raises `stormDamagePct` up to the 40% cap | `applyStructureWeatherDamage` (`infrastructure-assets.ts` 1329–1364); live caller `events.ts` 1189 | source-verified | pass |
| A flood applies the 15% base exposure | `applyFloodAssetExposure` (1753–1864); live caller `events.ts` 1217 | source-verified | pass |
| `protectAssetsFromFlood` is a reachable mitigation | `infrastructure.ts` 938; codes `NO_FLOOD`/priced sandbags | source-verified | pass |
| Covered winter lay-up reduces machine condition loss vs outside | `applyMachineColdExposure` skips `layUpCoverActive` machines (`machinery-system.ts` 2622–2628); `COLD_START_UPSET_PCT = 0.25` | source-verified | pass (partial recheck) |
| Event is observable | `STRUCTURE_STORM_DAMAGE`, `MACHINE_LAID_UP`, `NO_COVERED_SHED`, flood incident notices | source-verified | pass |
| Recoverable path before capacity/machines are lost | `lay_up_machine`, `protect_flood_assets`, `repair_structure`, `draw_machine_from_layup` | source-verified | pass |
| Bare `laidUp` stamp can be spared without live shed check | `layUpCoverActive` 2414; `machineStormSheltered` 1460 | source-verified | fail → BS-SHELTER-CREDIT |
| Storm scope is limited to exposed barn/shed | `events.ts` 1189–1195 passes no structure ids | source-verified | fail → BS-STRUCTURE-STORM-SCOPE |

## Complete end-to-end trace

- **Public tool / action and schema.** `lay_up_machine` (explicit schema, order 72.8), `draw_machine_from_layup`, `protect_flood_assets`, `repair_structure`, `respond_to_incident` (flood mitigation), `get_structure_status`. No tool accepts raw weather severity.
- **Registration and availability predicate.** `layUpToolEntry` and `drawMachineFromLayupToolEntry` are included at `machinery.ts` 2039/2041; flood protection and status through `infrastructureToolEntries`; all provider-visible in the opening state.
- **Handler.** `lay_up_machine` requires a sound shed with `freeSqFt >= 200`, posts 8,500c and stamps `layUpStructureId`; `protect_flood_assets` validates ids and requires a flood window or priced sandbags, then stamps protection; `repair_structure` consumes a construct work order.
- **Engine mutation.** Storm damage: `condition - min(40, severity*40)` plus accumulated `stormDamagePct` and a notice. Flood: `condition - min(15, severity*15)` (base for barn/shed) and protection consumption. Cold: a laid-up machine with a live shed is skipped in `applyMachineColdExposure`; an uncovered machine takes `machineColdExposureLossPct(temperature, risk)` once per day with an annual cap.
- **Scheduler / Night caller.** The `events` system runs storm damage on every triggered `STRUCTURE_DAMAGE_EVENT_IDS` event and flood exposure at Night when an open flood incident overlaps the active event; `createMachinerySystem` runs lay-up and cold exposure at Night.
- **Persisted state and invariants.** `stormDamagePct`, `lastStormDamageDay`, `cause`, `floodProtected*`, `laidUp`, `layUpStructureId` persist; `assertConditions` bounds condition; `assertStructureReferences` guards shed identity; invariants run post-invoke and each tick.
- **Observation / alert.** Structure status publishes capped damage and enabling repair tool; notices carry `repair_structure`/`protect_flood_assets`/`respond_to_incident` hints.
- **Ledger / NAV settlement.** Lay-up, sandbagging and repair each post once; damage is a NAV write-down through `structureWriteDownCents` and machine resale recomputation.
- **Evidence class.** **source-verified**; catalog event probabilities (storm 0.35, flood 0.08, etc.) are **committed-artifact** from `catalog/data/events/events.json`.

## Notes

The winter/shed test is real for machines laid up through either the tool or the Night pass, because both stamp `layUpStructureId`. The open caveat is defensive: if state ever carries `laidUp: true` with no shed id (legacy or forged seam), both `layUpCoverActive` and `machineStormSheltered` grant cover unconditionally. The storm-scope finding means a single storm also damages the shed and barn indiscriminately, shortening the window in which cover is intact. No runtime probe was performed, so no claim is made about whether a particular seed actually triggers these events in a 365-day run.
