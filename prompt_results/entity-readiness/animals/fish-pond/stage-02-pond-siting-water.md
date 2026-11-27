# Stage 2 — Pond siting and water: best and worst conditions

**Stage verdict: Partially functional.** Pond construction sits on an owned field and refuses conflicting land uses, but the 2000 L/acre/day requirement is a written-only value with no demand consumption, water-source lookup, shortfall, or siting readout.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass (siting gating only) | Build tool enforces owned/unoccupied field; no separate siting or water tool | `animal-enterprises.ts:428-446`; `crop-animal-expansion.ts:356-393` |
| Reachable | Partial | No tool publishes a field's water source, runoff/siltation risk or pond suitability before building; `aquacultureForField` only returns data for an already-built pond | `w3-read-tools.ts:100-107`; `observe-views.ts:2343-2355` |
| Executed | Fail for water | Night tick writes the constant 2000 L/acre/day into `waterLPerAcreToday` on every stocked pond; no water-source or availability computation | `animal-enterprises.ts:319-390`, `:388` |
| Effective | Fail for water | `waterLPerAcreToday` has no reader anywhere in `src/` (grep of current tree); no shortfall changes health, mortality, growth, grade or sale | `animal-enterprises.ts:369-389`; grep for `waterLPerAcreToday` returns only the write site |
| Observable & recoverable | Fail | `fishPondStatus` and `get_fish_pond_status` omit the 2000 L/acre/day requirement and any water status; no `POND_WATER_SHORTAGE` notice/code exists | `animal-enterprises.ts:254-272`; `crop-animal-expansion.ts:556-565` |
| Settled & durable | Partial | The water field persists in `FishPondState` and survives the tick and invariant check, but carries no economic consequence | `animal-enterprises.ts:162,388`; `invariants-extra.ts:164-178` |
| Repeatable & economical | Fail (water path) | Same constant every night; no worst-case (shortage, runoff, siltation, overstocked water body) path exists | `:388` |

## Full trace

- **Public tool / exact schema.** `build_fish_pond` generated schema (`action`, `acres`, plus common `fieldId`/`field_id`); `get_fish_pond_status` (`phase '*'`); `manage_fish_pond` (`action`, `pondId`); `advance_aquaculture_night` (`phase '*'`, `readOnly: true`, preview only). None accepts a water-source id, a water-adequate flag, or a siting assessment. `crop-animal-expansion.ts:356-628`.
- **Registration / availability predicate.** Single entries at orders 149/150/151/152/152.5/152.6/152.7; no `available`/`prerequisite` predicate for fish tools; provider-visible; no placeholders. `registry.ts:380-441,498-522`.
- **Handler.** Build → `animal-enterprises.ts#buildFishPond:415`; care → `#careForFishPond:680`; Night preview tool never mutates (`crop-animal-expansion.ts:601-627`).
- **Engine mutation.** Build checks field ownership (`state.land.parcels`), `energyUse`/`enterpriseUse` and one-pond-per-field. Night writes `waterLPerAcreToday: POND_WATER_L_PER_ACRE_DAY` (`:388`) but never reads prior water state, `weather.ts#dailyWeather`, or any water-source capacity. `careForFishPond` charges 500¢×acres and bumps health/stamps care (`:690-700`) without checking or consuming water.
- **Scheduler / Night caller.** `systems.ts#createAquacultureSystem:114-124` runs `advanceAquacultureNight` unconditionally in the standard system set (`systems.ts:146`, `tick.ts:34`). This is the **only** canonical Night mutation; the public `advance_aquaculture_night` tool is explicitly read-only (`crop-animal-expansion.ts:602-604`).
- **Persisted state + invariants.** `waterLPerAcreToday` is persisted on `FishPondState` (`:162`), deduplicated pond ids via `uniqueNoticeId` (`:456`), checked at `invariants-extra.ts:164-178` for acres/fingerling validity only. No water-volume invariant exists.
- **Observation / alert.** Pond alerts are harvest-ready and health only (`observe-alerts.ts:1125-1146`); neither mentions water. `get_fish_pond_status` economics block publishes pond capital, fingerling cost, feed cost, growth days, lb/fingerling, price and max fingerlings per acre (`crop-animal-expansion.ts:556-565`) but **not** `POND_WATER_L_PER_ACRE_DAY`. No pre-build siting view.
- **Ledger / NAV settlement.** Water has no ledger posting and no NAV bucket. Pond capital enters NAV once through the structure bucket (`scoring.ts:465`); the absence of a water cost is why the worst-case water condition cannot reduce score.
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#advanceAquacultureNight:319-412`, `#POND_WATER_L_PER_ACRE_DAY:90`, `#careForFishPond:680-738`, `#fishPondStatus:254-272`; `crop-animal-expansion.ts:543-627`; `observe-alerts.ts:1125-1146`; `w3-read-tools.ts:100-107`. `committed-artifact`: `lat.md/land-water.md#Water rights` defines `LITRES_PER_ACRE_MM`, `checkIrrigationFeasibility` and water-source selection as the design authority, none of which is called from aquaculture. `runtime-probed: none`.

## Arithmetic (source-derived)

`POND_WATER_L_PER_ACRE_DAY = 2_000` (`animal-enterprises.ts:90`) is assigned at `:388` with no multiplier for acres. Even the persisted value is therefore 2000 L/acre/day for a 1-acre pond and for a 20-acre pond alike — the per-acre demand is stored, not computed, and no available supply is subtracted. Source arithmetic cannot prove a shortage can occur, because no shortage path exists.

## Stage-specific findings

- **FP-03 (High)** — 2000 L/acre/day demand is cosmetic; add a real water-source/shortfall path and publish it.
- **FP-11 (Medium)** — actual weather/drought is not read by the pond night path; site/siting readout missing before build.
