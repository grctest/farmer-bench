# Stage 1 - Identity and acquisition: a bounded enterprise, not a species

## Verdict

**Partial.** Fish is correctly a bounded enterprise (not a catalog species), the capital and caps are real, and pond capital reaches NAV. Acquisition is only reachable after buying land, and two of its guard paths are returned as unregistered codes that the dispatcher turns into harness errors (FP-21). The pond's capital structure can also be sold out from under the pond (FP-23).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Exactly one `build_fish_pond` (`order 149`), `stock_fish_pond` (150) and `get_fish_pond_status` (152.5) registration in `cropAnimalExpansionToolEntries`; no duplicate `name:` anywhere in `tools/` | source-verified | pass |
| Reachable | `build_fish_pond` has no phase beyond `M/A/E`, no `available` predicate and no `prerequisite`, so it is offered on every farm. But the only opening field `F-001` sits on the leased `home_place_40` parcel, and `buildFishPond` refuses `parcel.tenure !== 'owned'` with `FIELD_NOT_OWNED` | source-verified | partial |
| Executed | `buildFishPond` validates acres, caps, field ownership/occupancy, exact-acre match and cash, then writes the pond and a `structures[]` entry and posts the ledger | source-verified | pass |
| Effective | `POND_CAPITAL_CENTS_PER_ACRE` 400,000; `MAX_FISH_PONDS` 20; `MAX_FINGERLINGS_PER_ACRE` 500 enforced at stock and in `assertExpansionState` | source-verified | pass |
| Observable | `get_field_status` returns `aquacultureForField` (pond status or a pre-build preview); `get_fish_pond_status` returns ponds plus the published economics | source-verified | pass |
| Settled / durable | Pond and structure persist in `extendedSystems.aquaculture` / `structures`; NAV prices the structure at its resale basis (`structures` bucket), forced basis at a 0.5 haircut | source-verified | partial |
| Repeatable / economical | One pond per field, 20-pond cap; a second build on the same field refuses `FIELD_ALREADY_PONDED` (unregistered code -> harness error) | source-verified | partial |
| Guard paths fail safely | `POND_LIMIT_REACHED`, `FIELD_NOT_OWNED` and `FIELD_ALREADY_PONDED` are not registered result codes, so the dispatcher returns `HARNESS_ERROR` and fails the day as `harness_error` | source-verified | fail (FP-21) |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `build_fish_pond` - generated closed schema. Tool-specific keys `action`, `acres`; `COMMON_TOOL_ARG_KEYS` admits `fieldId`/`field_id`. No `REQUIRED_TOOL_ARGS` entry, so `fieldId`/`acres` are not schema-required. Source: `src/farmbench/tools/registry/crop-animal-expansion.ts:471-511`, `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`. |
| Registration / availability | `cropAnimalExpansionToolEntries`, `domain: 'livestock'`, `phase: 'M/A/E'`; available through `availableToolsForState` whenever the phase includes M/A/E and the tool is agent-admitted. No `available` predicate and no livestock-domain prerequisite. Source: `src/farmbench/tools/registry.ts:1054-1088`. |
| Handler | Registry `invoke` -> `buildFishPond(state, fieldId, acres, clock)`. |
| Engine mutation | `buildFishPond` (`animal-enterprises.ts:1098-1199`) pushes a `FishPondState` into `extendedSystems.aquaculture.ponds` and a structure `{ id: pond.id, capacity: acres, condition: 100, resaleValueCents: capitalCents }` into `state.structures`. |
| Scheduler / Night caller | None for acquisition (day action). Pond structure wear runs in `advanceAquacultureNight`, called by the `aquaculture` TickSystem (`engine/systems.ts:116-126`) in the standard system list (`systems.ts:131-149`). |
| Persisted state / invariants | `FishPondState` / `AquacultureState` (`animal-enterprises.ts:197-248`); `assertExpansionState` checks the 20-pond cap, unique pond ids, acres > 0, fingerling integer/cap and bounded health/survival/growth (`state/invariants-extra.ts:222-257`). It does not check duplicate field ids or structure linkage. |
| Observation / alert | `get_field_status` field row `aquaculture` via `aquacultureForField` (`tools/registry/w3-read-tools.ts:107-132`); `get_fish_pond_status` (`crop-animal-expansion.ts:699-735`); pond alerts in `observe-alerts.ts:1935-2015`. |
| Ledger / NAV | `postLedgerEntry(..., 'Fish pond <id>', [equipment debit, cash credit])` at `400000c/acre` (`animal-enterprises.ts:1148-1169`). NAV: structure resale basis is added in the `structures` bucket (`scoring.ts:790-796`) and its condition write-down is added by `environmentalQualityBreakdown` (`scoring.ts:569-577`). |
| Exact source symbols | `POND_CAPITAL_CENTS_PER_ACRE`, `MAX_FISH_PONDS`, `MAX_FINGERLINGS_PER_ACRE`, `buildFishPond`, `stockFishPond`, `fishPondFieldBuildBlock`, `FishPondState`. |
| Evidence class | source-verified |

## Species exclusion

- `ANIMAL_IDS` is the closed union `layer, broiler, beef_cow_calf, feedlot, sheep, swine, dairy_cow, guardian_dog, bees` - no fish (`src/farmbench/catalog/schemas.ts:319-329`).
- `buy_livestock` resolves the species against `catalog.animals` and refuses `UNKNOWN_SPECIES` when absent (`tools/livestock/registry-livestock-sales.ts:1819-1827`), so no livestock purchase path can acquire fish.
- `parseAnimalCatalog` only cross-checks manure-facility `species_id` against the same file (`src/farmbench/catalog/animals.ts:39-42`); adding fish would need a schema change, as documented in `lat.md/catalog-loaders.md` (committed-artifact).
- Fish is therefore a bounded enterprise, as the brief requires.

## Caps and pricing

- `MAX_FISH_PONDS = 20` (`animal-enterprises.ts:135`), checked at `animal-enterprises.ts:1107-1110` and in the invariant (`invariants-extra.ts:222-225`).
- `MAX_FINGERLINGS_PER_ACRE = 500` (`animal-enterprises.ts:138`), enforced at stock time against `Math.floor(pond.acres * 500)` (`animal-enterprises.ts:1225-1232`) and in the invariant (`invariants-extra.ts:238-242`). The cap is never read from the caller.
- `POND_CAPITAL_CENTS_PER_ACRE = 400_000`, `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100` (`animal-enterprises.ts:52-54`). Stocking charges `fingerlings * (200 + 100)` once (`animal-enterprises.ts:1233-1245`).
- `buildFishPond` requires `acres == field.acres` exactly (`animal-enterprises.ts:1134-1147`) and one pond per field (`1131-1133`).

## Findings

- **FP-21 (Critical)** - `FIELD_NOT_OWNED`, `POND_LIMIT_REACHED`, `FIELD_ALREADY_PONDED` and `FINGERLING_CAP_EXCEEDED` are unregistered result codes. The dispatcher's `isKnownToolCode` gate (`runner/dispatcher.ts:1575-1588`, `tools/tool-codes.ts:989-997`) returns `HARNESS_ERROR`; `providers/session.ts:1358-1360` then ends the day `agent_failure`/`harness_error`. The first natural attempt (build on the leased home field) hits it.
- **FP-23 (High)** - the pond's structure is a normal `structures[]` row, so `sell_structure` can sell it while the pond record remains and keeps operating (`tools/registry/structures.ts:191-279` has no pond linkage check). NAV loses the asset but the enterprise stays functional.
- **FP-33 (Low)** - the generated fish schemas do not declare required alternatives; an empty `build_fish_pond` call reaches `UNKNOWN_FIELD` instead of a boundary validation error (`tools/registry.ts:491-608` has no fish entries).
- **FP-39 (Low)** - the pond field is reserved only in specific systems (`createAgronomySystem` skips it, planting/intercrop/perennial/protected tools refuse it), but generic work orders do not check `fishPondForField`: `createOperationWorkOrder` (`tools/registry-work-orders.ts`) has no pond guard, so a till/spray/fertilize order can still be booked and completed on a pond field. Fix: add the same pond-field refusal to `createOperationWorkOrder` (or a shared field-use gate). Regression: positive - a till order on a pond field is refused with `FIELD_UNAVAILABLE` naming `get_fish_pond_status`; negative - the same order on a normal field is unchanged.

## Proposed regressions

- Positive: on an owned field, `build_fish_pond` creates one pond and one structure with equal id, NAV rises by `acres*400000`, and a 21st build returns a *registered* refusal.
- Negative: `build_fish_pond` on the leased opening field returns a registered domain refusal (not `HARNESS_ERROR`) and leaves state unchanged; `sell_structure` on a live pond id is refused.
