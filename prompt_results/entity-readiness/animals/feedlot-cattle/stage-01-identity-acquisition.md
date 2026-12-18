# Stage 1 - Identity, catalog and acquisition

**Verdict: partial.** The `feedlot` entity exists, loads, buys within its 0-60 head cap and posts a balanced purchase. The advertised `beef_feedlot` alias does not resolve anywhere.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `buy_livestock` is registered once: order 81.1, domain `livestock`, phase `M/A/E`, no `available` predicate and no prerequisite (`src/farmbench/tools/livestock/livestock.ts:104-150`). Its `inputSchema` species is `Type.Union(ANIMAL_IDS.filter(id => id !== 'bees'))` (`ANIMAL_IDS` includes `feedlot`, `src/farmbench/catalog/schemas.ts:319-329`). `manage_livestock` is hidden until a herd exists, but `buy_livestock` is not. | source-verified | pass, with alias gap |
| Reachable | `buyLivestock` reads `speciesId`/`species`, `head`/`headCount`, `facilityId`, `housing`, `housingId`, `daysBred`, `lactating`, `lactationDay`, `replacesHerdId` family (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1812-1837, 2039-2110`). The provider schema declares only species/head/housing/housingId/lactating/lactationDay/daysBred, so `facilityId` and the replacement-herd keys cannot be discovered from the schema. | source-verified | partial |
| Executed | `buyLivestock` posts one balanced entry: debit `livestock` (head x 120000), debit `inventory` (starter feed at 30c/kg), credit `cash` (`registry-livestock-sales.ts:2131-2148`). It allocates `H-<n>` from `allocateHerdId` and persists `herdIdHighWater` (`2198-2200, 2362-2368`), writes a purchase movement, one genetics record per head, and starts the herd at `avgWeightKg = 380` with `daysSinceBirth >= 180` (`1955-1983, 2313-2324`). | source-verified | pass |
| Effective | Species cap 60 is checked first and unconditionally against all feedlot herds (`registry-livestock-sales.ts:1636-1645, 1870-1897`), then structure capacity (`1898-1916`), then facility design capacity (`2037-2070`), then cash (`2024-2036`). Each refusal returns before any ledger or herd write. `HERD_HOUSING_CAPS.feedlot` is also 60 (`src/farmbench/engine/livestock-constants.ts:55`), and the catalog advertises `units: "0-60"` (`src/farmbench/catalog/data/animals/animals.json:59-76`). | source-verified | pass |
| Observable and recoverable | Refusals carry specific codes and data: `UNKNOWN_SPECIES`, `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED` with cap/currentHead/requested, `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, `UNKNOWN_ID` for a bad facility. Success returns `herdId`, `speciesId`, `costCents`, starter feed/water and `ageDays` (`registry-livestock-sales.ts:2376-2400`). | source-verified | pass |
| Settled and durable | The ledger is balanced by construction; `finance.cashCents` is recomputed from the posted journal (`registry-livestock-sales.ts:2370-2373`). Herd ids use a persisted high-water mark, and `assertLivestock` validates reserves and the high-water mark (`src/farmbench/engine/state/invariants-livestock.ts:516-565, 639-655`). | source-verified | pass |
| Repeatable and economical | A second purchase merges into the same herd row until the 60-head cap (`registry-livestock-sales.ts:2071-2096, 2153-2196`). At 120000c/head plus starter feed, 60 head cost 7,254,000c against a 10,000,000c standard opening, so one pen is affordable; a second pen is not. | source-verified (arithmetic) | pass for one pen |

## Trace

- **Public tool/action:** `buy_livestock` (`species`, `head`, optional `housing`, `housingId`, `daysBred`, ...).
- **Registration/availability:** `livestockToolEntries`, order 81.1, domain `livestock`, phase `M/A/E` (`src/farmbench/tools/livestock/livestock.ts:104-150`); admitted by `availableToolsForState` because it is not in `LIVESTOCK_ONLY_TOOLS` and carries no prerequisite (`src/farmbench/tools/registry.ts:1041-1088`).
- **Handler:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- **Engine mutation:** herd row (new or merged), `genetics.records`, herd movements, `extendedSystems.herdIdHighWater`, ledger, `finance.cashCents`.
- **Scheduler/Night caller:** none needed - purchase is a direct M/A/E mutation; the herd is then advanced by `createLivestockSystem` on the tick (`src/farmbench/engine/livestock.ts:393-401`), which is only the tick system, not the purchase path.
- **Persisted state/invariants:** `HerdState` (`src/farmbench/engine/state/herd-state.ts`), `assertLivestock`, high-water invariant.
- **Observation/alert:** herd view from `buildObservation` (`src/farmbench/engine/observe.ts:4013`).
- **Ledger/NAV settlement:** balanced posting; livestock asset enters NAV at the 0.85 holding haircut (`src/farmbench/engine/scoring.ts:1059, 895-897`).

## The alias defect (FB-F1)

- `src/farmbench/tools/livestock/livestock.ts:111` advertises "feedlot or alias beef_feedlot".
- `src/farmbench/engine/calibrated-livestock.ts` publishes `beef_feedlot` as a `CalibratedSpeciesId` (line 29), a lifecycle baseline (line 85) and the calibrated id for `feedlot` (line 160), but `SPECIES_ID_ALIASES` (lines 127-149) maps only `feeder`, `feeder_cattle` and `feedlot_cattle` to `feedlot`. `normalizeLivestockSpeciesId('beef_feedlot')` therefore returns `beef_feedlot`.
- `canonicalSpeciesId` is exactly that normalizer (`registry-livestock-sales.ts:1680-1683`), so `buyLivestock` resolves `beef_feedlot` to an unknown catalog id and returns `UNKNOWN_SPECIES` (`1822-1827`).
- The provider schema's species union is `ANIMAL_IDS`, which does not contain `beef_feedlot` (`src/farmbench/catalog/schemas.ts:319-329`), so a provider call fails validation even earlier.
- The committed regression `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts:138-153` asserts the opposite (`canonicalSpeciesId('beef_feedlot') === 'feedlot'` and a successful purchase). That is a committed artifact, not current behavior; on current source it would fail. It was not run (no `bun test`).

## Persona arithmetic

- Affordable pen at standard difficulty: 60 x 120000 = 7,200,000c + 1,800 kg starter feed x 30c = 54,000c, total 7,254,000c of 10,000,000c.
- The catalog `units` string, `HERD_CAPACITY_CAPS` and `HERD_HOUSING_CAPS` all agree on 60, so the three authorities do not drift.
