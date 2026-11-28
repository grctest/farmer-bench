# Stage 2 — Housing and siting (best/worst)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Gap SH-04 (no pre-purchase siting brief).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_HOUSING_CAPS.sheep = 80` enforced at purchase | `engine/livestock-constants.ts:55`, `tools/livestock/registry-livestock-sales.ts:1458-1504` | source-verified |
| Purchase rejects over-cap / bad housing before ledger | `registry-livestock-sales.ts:1444-1485` | source-verified |
| Pasture capacity & paddock rest reach `availableToolsForState` | `tools/registry.ts:714`, `engine/grazing.ts:120`, `engine/housing-grazing.ts:43` | source-verified |
| `shearReliefActive` is a live heat-relief state | `engine/livestock-husbandry.ts:1616` | source-verified |
| Welfare computed from persisted housing/density/health | `engine/livestock-welfare.ts:88-133` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` `housing`/`housingId`; `manage_grazing`, `husbandry_task action=shear` in the livestock/garden domains.
- **Registration/availability:** `availableToolsForState` `tools/registry.ts:714`; grazing/shear tools gated by an owned herd.
- **Handler:** `buyLivestock` checks housing type then species cap then structure headroom (`registry-livestock-sales.ts:1444-1504`); shear sets `shearReliefActive` via husbandry.
- **Engine mutation:** overstocking lowers `feedReserveKg`/condition in `advanceHerdForTick` (`livestock-tick.ts`); heat intake via `heatIntakeFactor` (`livestock-ration.ts:800`, caller `livestock-tick.ts:236`).
- **Scheduler/Night:** `runTick` `engine/tick.ts:80` advances reserves and welfare nightly.
- **Persisted state/invariants:** `housing`, `head`, `conditionScore`, `healthPct`, `shearReliefActive`; bounded checks in `state/invariants.ts:104`.
- **Observation/alert:** post-purchase heat/welfare disclosures (`engine/observe-alerts.ts`); **no** pre-purchase worst-siting brief (SH-04).
- **Ledger/NAV:** no capital post for pasture; welfare losses show as reduced asset value in `engine/scoring.ts`.
- **Exact symbols:** `HERD_HOUSING_CAPS` `livestock-constants.ts:50/:55`; `shearReliefActive` `livestock-husbandry.ts:1616`; `heatIntakeFactor` `livestock-ration.ts:800`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Housing cap enforced by live caller (pass). Overgrazing reduces forage/condition (pass at source). `shearReliefActive` real and triggerable (pass). Pre-purchase siting disclosure missing (SH-04). Stroke-risk literal figures are prose-level (SH-05).
