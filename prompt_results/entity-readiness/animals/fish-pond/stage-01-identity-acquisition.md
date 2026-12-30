# Stage 01 — Identity and acquisition (bounded enterprise, not a species)

## Verdict

**Partially functional.** Fish is a bounded enterprise with correct constants,
caps and a real `build_fish_pond` path whose capital enters NAV. However, the
pre-build siting preview does not report the ownership prerequisite (F-02), the
whole-field/400,000¢-per-acre design makes entry capital-heavy (F-08), and the
20-pond cap is non-binding under the shipped six-parcel catalog (F-16).

## Evidence matrix

All rows `source-verified` unless noted.

| Stage requirement | Public tool / action & schema | Registration & availability | Handler / engine mutation | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|
| Fish is not a catalog species | `buy_livestock` (speciesId) | `ANIMAL_IDS` closed union; `buy_livestock` validates closed animal ids | No fish species id | `animals.json` has 9 species, no fish | — | — | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `src/farmbench/catalog/animals.ts#parseAnimalCatalog` |
| Bounded enterprise constants | — | — | Constants exported from `animal-enterprises.ts` | — | `get_fish_pond_status` publishes economics | — | `POND_CAPITAL_CENTS_PER_ACRE=400000`, `FINGERLING_COST_CENTS=200`, `FISH_FEED_CENTS_PER_FINGERLING=100` |
| Caps | `build_fish_pond`, `stock_fish_pond` | `MAX_FISH_PONDS=20`, `MAX_FINGERLINGS_PER_ACRE=500` | `buildFishPond` returns `POND_LIMIT_REACHED` at 20; `stockFishPond` returns `FINGERLING_CAP_EXCEEDED` above `floor(acres*500)` | `extendedSystems.aquaculture.ponds`; `assertExpansionState` rejects >20, duplicate ids, >cap fingerlings | `get_fish_pond_status` economics | — | `buildFishPond`, `stockFishPond`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` |
| Acquisition schema | `build_fish_pond` (domain livestock, phase M/A/E) | One registry entry, provider-visible, no placeholder; provider schema `acres` + `field_id` | `buildFishPond(state, fieldId, acres, clock)` | Requires `acres === field.acres`; `CAPACITY_EXCEEDED` if larger, `VALIDATION_ERROR` if smaller | `get_fish_pond_status`; `aquacultureForField` preview | Posts `equipment` debit / `cash` credit; structure `resaleValueCents = capitalCents` | `src/farmbench/tools/registry/crop-animal-expansion.ts` order 149 |
| Ownership and field availability | `build_fish_pond` | No `available` predicate | `buildFishPond` refuses non-owned parcel (`FIELD_NOT_OWNED`, enabling `buy_land`), occupancy (`FIELD_UNAVAILABLE`), duplicate field (`FIELD_ALREADY_PONDED`) | Pond + structure appended atomically | Preview uses `fishPondFieldBuildBlock` but not ownership (F-02) | Capital in `structures` NAV (`structureNavBasisCents`) | `fishPondFieldBuildBlock`, `buildFishPond` |
| Pond capital is a NAV asset | — | — | Build adds structure with `resaleValueCents = 400000 * acres` and ledger debit | Structure condition written; `pondStructureConditionCents` prices wear | `get_nav_breakdown` includes structures | NAV includes `structures`; forced-liquidation haircut 0.5 | `src/farmbench/engine/scoring.ts#collectRawSums`, `#pondStructureConditionCents` |
| 21st pond refused | `build_fish_pond` | `MAX_FISH_PONDS=20` | `POND_LIMIT_REACHED` | Invariant also rejects >20 | enabling tool not returned | No posting | `buildFishPond` |
| Over-stocked acre refused | `stock_fish_pond` | Provider schema `pondId`, `fingerlings` | `FINGERLING_CAP_EXCEEDED` | Invariant rejects fingerlings > floor(acres*500) | `get_fish_pond_status` | No posting | `stockFishPond` |
| Herd tools cannot acquire fish | `buy_livestock` / `manage_livestock` | Livestock domain; species map excludes fish | `speciesId='fish'` fails closed animal id validation | — | — | — | `schemas.ts#ANIMAL_IDS`, `parseAnimalCatalog` |

## Trace

1. `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) spreads
   `cropAnimalExpansionToolEntries`, which registers `build_fish_pond` at order
   149 and `stock_fish_pond` at order 150 (both domain `livestock`, phase
   `M/A/E`, agent-admitted, non-placeholder).
2. `exportToolSchemas` exposes the generated closed provider schema
   (`acres`, `field_id`); `validateToolArgs` normalizes `field_id`/`fieldId`
   and enforces validation before the handler.
3. `buildFishPond` validates positive finite acres, the 20-pond cap, field
   existence, owned parcel, occupancy, duplicate field, exact whole-field
   acreage and cash; it posts a balanced ledger entry and appends both the
   `FishPondState` and a `structures[]` capital asset.
4. `stockFishPond` validates pond, not already stocked, season, integer
   fingerlings ≥ 1, per-acre cap and cash; charges
   `fingerlings * (200 + 100)` once and sets `growthDays: 0`, health/survival
   100 and ration `'plan'`.
5. `assertExpansionState` (invoked by `assertStateInvariants` on every validated
   tick and persisted read) enforces the cap, unique ids, non-negative integer
   fingerlings, survivorship/health/growth bounds and non-negative residue.
6. NAV: `collectRawSums` includes `structures` at their recorded basis and
   `pondStructureConditionCents` reports the condition write-down; pond capital
   therefore appears as a real asset, with the forced-liquidation haircut
   applied by the shared scoring table.

## Gaps

- **F-02** — `aquacultureForField` preview can say `pondBuildable: true` on the
  leased opening field; `buildFishPond` refuses it.
- **F-08** — the smallest purchasable parcel is 35 acres, so 14,000,000¢ of
  pond capital plus 6,426,000¢ land is required; standard opening cash is
  10,000,000¢ with a 5,000,000¢ operating-line cap.
- **F-16** — six parcels cap the practical pond count at six; the 20-pond
  constant is still enforced but unreachable.
