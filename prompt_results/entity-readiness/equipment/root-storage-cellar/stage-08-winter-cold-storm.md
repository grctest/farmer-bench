# Stage 8 — Winter, cold and storm exposure

Verdict: **Partially functional.** Storm damage to the cellar, flood exposure, and a reachable `protect_flood_assets` mitigation are live. Frost and warm spells do not reach stored roots at all, and the sugar-beet clamp's frost protection is prose only.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Storm event ids include blizzard/winter_storm but not frost | `src/farmbench/engine/infrastructure-assets.ts:25-32` | source-verified |
| Storm damage reduces condition/resale of all structures from persisted event severity | `infrastructure-assets.ts:343-429`; `engine/events.ts:608-616` | source-verified |
| Flood exposure damages unprotected structures at Night and names `protect_flood_assets` | `infrastructure-assets.ts:466-537`; `events.ts:617-636` | source-verified |
| `protect_flood_assets` is reachable and sets `floodProtected` on listed structures | `src/farmbench/tools/registry/infrastructure.ts:537-566`; `infrastructure-assets.ts:432-460` | source-verified |
| No frost/warm path into stored root quality or cwt (searches of market-system, sell-spot, observe for `frost` found none) | source grep; `engine/weather.ts#frostHarvestGate` applies to field work only | source-verified |
| Sugar-beet clamp frost protection is catalog prose | `src/farmbench/catalog/data/grain-handling.json` (sugar_beet `handling_notes`) | source-verified |
| Root holding window is advisory; no frost-protection timer | `engine/crop-quality.ts#rootHoldingDays`; stage 4 | source-verified |

## Full trace

- **Public tool / action + exact schema.** `protect_flood_assets` (`infrastructure.ts:540`, domain `operations`, phase M/A/E, `assetId` comma-separated string — admitted by schema at `input-schema-fallbacks.ts:478`). `get_structure_status` (`infrastructure.ts:222`) reads flood/storm state. No `protect_frost`/`set_climate` tool for root lots.
- **Registration / availability predicate.** Registered once; no availability predicate.
- **Handler.** `protectAssetsFromFlood` sets `floodProtected:true` on target structures/machines (`:440-459`); it does not charge cash or hours.
- **Engine mutation.** Events system applies storm damage each triggering tick and flood damage at Night when an overdue flood incident is open (`events.ts:608-636`); both write `state.structures`.
- **Scheduler / Night caller.** Events tick system (`engine/tick.ts:26,80`); flood damage is gated to `clock.phase === 'night'`.
- **Persisted state + invariants.** `StructureState.stormDamagePct`, `lastStormDamageDay`, `cause`, `floodProtected` (augmentation `engine/storage-logistics.ts:21-27`).
- **Observation / alert.** `STRUCTURE_STORM_DAMAGE` and `FLOOD_ASSET_DAMAGE` notices name the enabling tools (`infrastructure-assets.ts:422,531`); `get_structure_status` exposes both flags.
- **Ledger / NAV settlement.** Damage writes down `resaleValueCents`; NAV follows through `scoring.ts:259-281`. No cash entry, no frost loss entry.
- **Exact source symbols.** `engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS`, `#applyStructureWeatherDamage`, `#protectAssetsFromFlood`, `#applyFloodAssetExposure`; `engine/events.ts` storm/flood callsite; `tools/registry/infrastructure.ts#protect_flood_assets`; `engine/observe-alerts.ts#noticeEnablingTool`.

## Gaps

- **RSC-07 (Medium):** a frost event (or warm spell) has no live effect on stored potatoes or sugar beets — no loss, no grade haircut, no recoverable alert. Fix: add a root-frost nightly helper that raises `storageLossPct`/loss and emits a `ROOT_FROST_EXPOSURE` notice with a `protect_flood_assets`-style enabling action before condemnation.
- The clamp's 10–30 day "frost protection" is a catalog note, not a timed action; the holding hours are not consumed (F24-01).
