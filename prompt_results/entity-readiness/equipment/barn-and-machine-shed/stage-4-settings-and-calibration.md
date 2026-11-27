# Stage 4 — Settings and calibration

**Verdict: Partially functional.** The 40% storm cap is enforced in damage math and cannot be caller-overridden. The 15% flood figure is a per-night step rather than a total exposure cap, protection is a free one-time permanent flag, and no lay-up action records which machines are inside the shed or consumes shed capacity. A building with `floodProtected` unset correctly earns no protected status, so that guard does hold.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `protect_flood_assets`, `lay_up_machine`, `repair_structure` registered once. |
| Reachable | Pass | No predicates; tools callable in M/A/E. |
| Executed | Pass | Real engine mutations behind each tool. |
| Effective | Partial | 40% cap enforced; protection flag persists but has no duration/validation; no shed configuration exists. |
| Observable + recoverable | Partial | Protection observable via `get_structure_status`; no disclosure of "which machines in shed" or exposure horizon. |
| Settled + durable | Pass | Flags persist across ticks; no ledger for protection (cost-free). |
| Repeatable + economical | Fail | Free permanent protection invalidates repeated flood economics. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| 40% storm cap enforced, not caller-controlled | source-verified | `engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT:35`, damage math :358-367; `engine/events.ts#eventSeverityMagnitude:88` | Confirmed |
| 15% flood exposure enforced | source-verified | `engine/infrastructure-assets.ts#MAX_FLOOD_EXPOSURE_DAMAGE_PCT:38`, :471-477 | Partial — per night, stacks (BMS-07) |
| Lay-up records which machines are inside the shed | source-verified | `tools/registry/machinery-logistics.ts#layUpToolEntry:768-775`; `engine/state/land-state.ts:75-80` | **Fail** — records `laidUp` only, no structure id or shelf/slot (BMS-03) |
| Protection measures change persisted exposure, not just a notice | source-verified | `engine/infrastructure-assets.ts#protectAssetsFromFlood:432-460`, `#applyFloodAssetExposure:479-513` | Confirmed for `floodSafe`/`floodProtected` flags, but no expiry (BMS-04) |
| Settings observable | source-verified | `tools/registry/infrastructure.ts#get_structure_status:228-245`; `engine/observe-views.ts:1103-1109` | Partial — protection flag yes, lay-up configuration no shed dimension |
| Unconfigured building does not silently earn protected status | source-verified | `engine/infrastructure-assets.ts:479-480`, `:495-496` (skip only when flag true) | Confirmed |
| Protection has cost, prerequisite or horizon | source-verified | `tools/registry/infrastructure.ts:546-564` | **Fail** — no cost, no flood prerequisite, no duration, unknown ids accepted |

## Full trace

- **Public tool/action + exact schema.** `protect_flood_assets` (`tools/registry/infrastructure.ts:540`, domain `operations`, phase `M/A/E`, generated closed schema `action/assetId/fieldId/field_id`); `lay_up_machine` (`tools/registry/machinery-logistics.ts:708`, hand-written schema `{machineId}`); `repair_structure` and `get_structure_status` as before.
- **Registration/availability predicate.** Registry assembly `tools/registry.ts#TOOL_REGISTRY:380`; `providerVisibleTools:520`; `exportToolSchemas:586`; generated validation schema `validationSchemaFor`/`validationInputSchema` :220-240, :406-427; dispatch validation `runner/tool-validation.ts#validateToolArgs:39`; alias normalization `tools/registry-types.ts#normalizeToolArgKeys:276`. No structure-setting predicates.
- **Handler.** `protect_flood_assets` `tools/registry/infrastructure.ts:546-564` splits a comma-separated `assetId` into arbitrary ids; `lay_up_machine` `tools/registry/machinery-logistics.ts:721-800` checks cash and stamps `laidUp`.
- **Engine mutation.** `protectAssetsFromFlood` sets `machine.floodSafe=true` / `structure.floodProtected=true` (`engine/infrastructure-assets.ts:443-454`). `applyMachineLayUp` posts 8,500¢ and stamps `laidUp` (`engine/machinery-system.ts:1012-1054`). `applyFloodAssetExposure` charges 15%/night to unprotected assets (`:466-537`).
- **Scheduler/Night caller.** `applyFloodAssetExposure` is called only at night under active flood + open incident (`engine/events.ts:617-637`); `applyMachineLayUp` runs in the machinery night pass. `protect_flood_assets` is proactive (M/A/E) with no scheduled expiration.
- **Persisted state + invariants.** `floodProtected`/`stormDamagePct`/`fullResaleValueCents` on `StructureState` (`engine/storage-logistics.ts:12-28`); `floodSafe`/`laidUp` on `MachineState` (`engine/infrastructure-assets.ts:19-23`, `engine/state/land-state.ts:75-80`). `assertStateInvariants` does not bound these seam fields or check protection horizon.
- **Observation/alert.** `get_structure_status` reports `floodProtected`; `projectInfrastructureView` reports per-machine `laidUp` and counts of `floodProtected` structures (`engine/observe-views.ts:1208-1221`, `:1103-1109`); no tool reports "machines stored in shed" or protection expiry.
- **Ledger/NAV settlement.** No ledger post for protection; lay-up cost posts once (`tools/registry/machinery-logistics.ts:751-767`). NAV uses structure basis/write-down (`engine/scoring.ts:259-281`).
- **Exact source symbols.** `engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT:35`, `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT:38`, `#protectAssetsFromFlood:432`, `#applyFloodAssetExposure:466`, `tools/registry/infrastructure.ts#protect_flood_assets:540`, `tools/registry/machinery-logistics.ts#layUpToolEntry:705`, `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`.
- **Evidence class.** source-verified; arithmetic cap claims are source-derived, not runtime-probed.

## Findings

- **BMS-03 (High)** — no shed inventory/configuration; lay-up records no location or capacity use.
- **BMS-04 (High)** — free, permanent, unvalidated flood protection.
- **BMS-07 (Medium)** — per-night 15% flood step stacks across the flood window.
