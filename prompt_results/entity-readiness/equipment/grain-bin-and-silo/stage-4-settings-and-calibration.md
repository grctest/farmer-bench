# Stage 4 — Settings and calibration

**Verdict: Fully functional.** Bin prep is a real timed, paid, owner-hour-bounded action; the 180-day freshness and 0.6/0.45/1.0 multipliers are consumed at Night from persisted structure state, and re-prepping resets the clock. Air and equilibrium moisture are read from seeded weather, not caller labels.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_storage action=prep_bin` (`tools/registry/storage.ts:1027`), generated schema admits `structureId`, `baited` (`input-schema-fallbacks.json`). |
| Reachable | Pass | `prepBin` checks structure existence, `bu` unit, empty-ish bin, cash ≥ 2500¢, owner hours ≤ 16 (`storage.ts:230-300`). |
| Executed | Pass | Ledger post + structure stamp + `workedHoursToday` increment (`storage.ts:301-347`). |
| Effective | Pass | Multipliers consumed by `binPrepSpoilageMultiplier` at `engine/market-system.ts:306-307`. |
| Observable + recoverable | Pass | `get_structure_status` reports condition; `get_storage_status` reports risk; re-prep reachable. (Freshness days not surfaced — GB-11, Low.) |
| Settled + durable | Pass | Prep date persists on `StructureState`; invariant `assertBinPrepRecord` guards it. |
| Repeatable + economical | Pass (source) | Cost and hours are fixed constants; no runtime profitability claim. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `BIN_PREP_FRESH_DAYS = 180`, 0.6/0.45/1.0, 2500¢, 2 owner hours | source-verified | `src/farmbench/engine/storage-logistics.ts:148-158` | Confirmed |
| `binPrepSpoilageMultiplier` decays from recorded day and rejects stale/future/partial | source-verified | `engine/storage-logistics.ts#binPrepSpoilageMultiplier` :173-210 | Confirmed |
| Multipliers consumed at Night from persisted state | source-verified | `engine/market-system.ts:303-308`, `:326-331`; `engine/drying.ts#grainNightShrinkLoss` :236-304 | Confirmed |
| Re-baiting resets the clock and posts cost once | source-verified | `tools/registry/storage.ts#prepBin` :225-359 | Confirmed |
| Moisture meter / equilibrium from persisted state | source-verified | `engine/storage-logistics.ts#storageAirForDay` :110-140; `engine/drying.ts#aerationEquilibriumMoisturePct` :515-530 | Confirmed |
| Caller cannot claim a prepped bin when state says otherwise | source-verified | `binPrepSpoilageMultiplier` reads only `StructureState` + clock; no prep-argument in `store_grain` | Confirmed |
| Owner hours bound | source-verified | `storage.ts:288-300`, `:336-346` | Confirmed (owner only; no hired alternative) |

## Full trace

- **Public tool/action + exact schema.** `manage_storage` `action=prep_bin`, `structureId`, `baited` (optional boolean, defaults `true`), generated closed schema from `tools/input-schema-fallbacks.json:tools.manage_storage`. `manage_storage action=aerate` reads `airflowHours`/`exchangeRatePerHour`; caller air keys are listed in `ignoredArgs` (`storage.ts:629-641`).
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380-429`) includes `storageToolEntries` once (`:156`); `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`); phase `M/A/E`.
- **Handler.** `prepBin` (`tools/registry/storage.ts:225-359`).
- **Engine mutation.** Posts `storage`/`cash` 2500¢ pair via `engine/ledger.ts#postLedgerEntry` :132; sets `lastBinPrepYearIndex`, `lastBinPrepDay`, `binBaited` on the structure; increments `extendedSystems.wellbeing.workedHoursToday` by 2; reduces `finance.cashCents` by 2500.
- **Scheduler/Night caller.** `engine/market-system.ts#createMarketSystem` Night branch `:254-405`; `binPrepSpoilageMultiplier(structure, clock)` at `:306-307` multiplies shrink for every stored bushel lot/root lot.
- **Persisted state + invariants.** `StructureState` prep fields (`engine/state/storage-state.ts:21-23`); `assertBinPrepRecord` (`engine/state/invariants.ts:342-366`) requires both date fields, safe integers, day 1..365, boolean bait flag.
- **Observation/alert.** `grainStorageView` publishes `binBaited` (`engine/observe-views.ts:302-304`) but not days-to-expiry; `get_structure_status` publishes condition (`tools/registry/infrastructure.ts:220-248`).
- **Ledger/NAV settlement.** Single `storage`/`cash` posting; `finance.cashCents` updated in the same handler (`storage.ts:331-335`). Prep does not change NAV basis directly; its effect is reduced Night shrink, which posts `storage`/`inventory`.

## Findings

- No source-verified functional defect in this stage. **GB-11 (Low)** records that prep freshness is not expressed as days remaining in the observation.

Arithmetic note (source-derived, not runtime-probed): a prep stamped on day 1 goes stale after day 181, so a season-opening prep cannot cover an autumn storage season; the agent must prep near intake. This is a planning constraint, not an impossibility — re-prepping is reachable.
