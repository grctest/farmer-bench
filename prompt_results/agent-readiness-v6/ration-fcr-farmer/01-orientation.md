# Stage 1 - Orientation

Persona reads phase needs, feed/water cover, quality, weight and condition before buying or mixing. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Tool | Source entry | Domain | Phase |
| --- | --- | --- | --- |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts:130-...` | `livestock` | `*` |
| `manage_livestock action=inspect|reserves|growth_curve` | `src/farmbench/tools/livestock/livestock.ts:88-101`; depth handlers `registry-livestock-depth.ts:198-241`; reserves `215-241` | `livestock` | `M/A/E` |
| `get_winter_ration` | `src/farmbench/tools/registry/observe.ts` (read-only season/thermal ration readout) | `observe` | `*` |

All are non-placeholder, provider-visible entries (`registry.ts:787,986`). `manage_livestock` is gated by `available(state.livestock.length > 0)` and `prerequisite: 'livestock'` (`livestock.ts:98-99`); `availableToolsForState` removes it when no herd exists (`registry.ts:963-978`).

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry each, correct phase | pass | entries above | source-verified |
| Reachable | livestock prerequisite honored | pass | `livestock.ts:98-99` | source-verified |
| Executed | `inspect` returns the herd row; `reserves` returns a quality report; `growth_curve` returns a stage report | pass | `registry-livestock-depth.ts:198-241` | source-verified |
| Effective | reserve quality reads feed/water reserves, temperature, heated water, per-head needs | pass | `reserveQualityReport` (`livestock-reserves.ts`), `registry-livestock-depth.ts:215-241` | source-verified |
| Effective | shortage readings name the next action | partial - notices are prose; `get_herd_status` carries care reasons and enabling tools | `herdDiscipline` notices (`livestock-husbandry.ts:170-...`) | source-verified |
| Observable | weight/condition/health/breeding/reserves published | pass | `registry-livestock-depth.ts:198-211`, foundation status | source-verified |
| Durable | reads only | pass | - | source-verified |

## Trace

1. `manage_livestock` normalizes args (`normalizeToolArgKeys`), resolves the herd, and dispatches `inspect`/`reserves`/`growth_curve` to `manageLivestockDepth` (`registry-livestock.ts:399-423`).
2. `reserves` derives `tMinC` from live weather unless the caller supplies it (caller value is used only as an override), reads feed/water reserves, heated-water state and catalog per-head needs, and returns `reserveQualityReport` (`registry-livestock-depth.ts:215-241`).
3. `growth_curve` derives age from the herd or from weight and returns `speciesStageReport` (`198-213`).
4. `get_herd_status` and the observation carry the same persisted herd state the Night pass consumes; the winter ration readout supplies the season/thermal context.
5. No ledger or state write occurs in this stage.

## Notes

- The reserve report is a projection; the authoritative consumption and mortality settle in the Night tick (`livestock.ts:180-182`, `livestock-tick.ts`).
