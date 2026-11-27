# Stage 8 — Winter, cold and storm exposure

**Verdict: Partially functional.** Storms raise structure damage up to the 40% cap and cold-soak suppresses condition loss for laid-up machines, both through live night callers. Flood exposure is a stacking 15%-per-night step, protection is free and permanent, and the covered-winter-layup advantage is independent of the shed (it attaches to a bare machine flag), so the shed is not the thing being tested in winter.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `lay_up_machine`, `protect_flood_assets`, `repair_structure`, `get_structure_status` registered once. |
| Reachable | Pass | No predicates; M/A/E phase. |
| Executed | Pass | Event and machinery night systems run in `runTick`. |
| Effective | Partial | Cold-soak protection and storm damage are real; flood exposure stacks; cover is not shed-bound. |
| Observable + recoverable | Partial | Event notices emitted; storm/flood codes lack enabling tool (BMS-10). |
| Settled + durable | Pass | Flags/condition persist; lay-up cost posts once/year. |
| Repeatable + economical | Fail | Free permanent flood protection and shed-free lay-up break repeated-season economics. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Storm raises `stormDamagePct` up to 40% via live caller | source-verified | `engine/infrastructure-assets.ts:358-402`; `engine/events.ts:608-616` | Confirmed |
| Flood applies 15% exposure via live caller | source-verified | `engine/infrastructure-assets.ts:466-537`; `engine/events.ts:617-637` | Confirmed per night; stacks (BMS-07) |
| `protectAssetsFromFlood` is reachable mitigation | source-verified | `tools/registry/infrastructure.ts:540-566`; `engine/infrastructure-assets.ts:432-460` | Confirmed, but permanent and free (BMS-04) |
| Covered winter lay-up reduces machine condition loss vs outside | source-verified | `engine/machinery-system.ts#applyMachineColdExposure:1082-1114` | Partial — protection comes from `laidUp`, not from shed cover or condition (BMS-03) |
| Event observable with recoverable path before capacity/machines lost | source-verified | `engine/events.ts:519-548` notices; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495` | Partial — `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` passive (BMS-10); protection is one-click permanent |
| Flood duration and stacking | source-verified | `catalog/data/events/events.json` flood `duration_ticks: 12`; `engine/events.ts:617-637` | Source-derived: up to 3 nightly 15% applications per flood |

## Full trace

- **Public tool/action + exact schema.** `lay_up_machine` (hand-written `{machineId}` schema, `tools/registry/machinery-logistics.ts:714-720`); `protect_flood_assets` (generated schema `assetId`, `tools/registry/infrastructure.ts:540`); `repair_structure` (generated); `get_structure_status` (phase `*`); `get_events`/`get_observation` for event onset.
- **Registration/availability predicate.** `layUpToolEntry` spread `tools/registry/machinery.ts:1507`; `infrastructureToolEntries` spread `tools/registry.ts:160`; `repairToolEntries` `:169`; no structure-weather predicates.
- **Handler.** `tools/registry/infrastructure.ts:546-564` (protect), `tools/registry/machinery-logistics.ts:721-800` (lay-up), `tools/registry/machinery-repair.ts:306-393` (repair).
- **Engine mutation.** `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:343-429`) and `applyFloodAssetExposure` (`:466-537`) write condition/resale/damage stamps; `protectAssetsFromFlood` (`:432-460`) stamps flags; `applyMachineLayUp` (`engine/machinery-system.ts:990-1057`) stamps `laidUp` and charges 8,500¢; `applyMachineColdExposure` (`:1064-1114`) skips laid-up machines.
- **Scheduler/Night caller.** `createEventsSystem` (`engine/events.ts`) runs storm/flood damage in `runTick`; `applyMachineColdExposure` and `applyMachineLayUp` run in the machinery night pass (`engine/machinery-system.ts`); flood damage gated on an open flood incident (`engine/events.ts:624-635`).
- **Persisted state + invariants.** `StructureState` damage/protection fields (`engine/storage-logistics.ts:12-28`), `MachineState.floodSafe/laidUp` (`engine/infrastructure-assets.ts:19-23`, `engine/state/land-state.ts:75-80`); `assertStateInvariants` does not bound protection duration or flood-damage frequency.
- **Observation/alert.** `get_structure_status` exposes `stormDamagePct`/`floodProtected`/`cause`; `projectInfrastructureView` exposes `laidUp` per machine and `floodProtected` counts (`engine/observe-views.ts:1208-1221`, `:1103-1109`); event notices at `engine/events.ts:519-548`.
- **Ledger/NAV settlement.** Damage is a market-value write-down priced by `engine/scoring.ts#structureWriteDownCents:268` (no cash entry); lay-up posts one `repairs`/`cash` entry; protection posts nothing.
- **Exact source symbols.** `engine/infrastructure-assets.ts#applyStructureWeatherDamage:343`, `#applyFloodAssetExposure:466`, `#protectAssetsFromFlood:432`, `engine/events.ts#STORM_DAMAGE_EVENT_IDS:73`, `engine/machinery-system.ts#applyMachineColdExposure:1064`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495`.
- **Evidence class.** source-verified; stacking magnitude is source-derived arithmetic from catalog flood duration, not runtime-probed.

## Findings

- **BMS-03 (High)** — winter cover is a machine flag with no shed dependency.
- **BMS-04 (High)** — free permanent flood immunity.
- **BMS-07 (Medium)** — flood exposure stacks across three nights.
- **BMS-10 (Medium)** — damage/flood notices lack enabling tools.
