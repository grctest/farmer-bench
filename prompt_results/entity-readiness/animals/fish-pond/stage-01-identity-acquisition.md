# Stage 1 — Identity and acquisition: a bounded enterprise, not a species

**Stage verdict: Fully functional for identity, capital and hard caps; siting readiness is partial (see stage 2).**

## Evidence matrix

| Gate | Status | Evidence (source-verified unless noted) | Source symbol |
|---|---|---|---|
| Exposed | Pass | One registration `order:149`, name/action `build_fish_pond`, domain `livestock`, phase `M/A/E`, provider-visible (not a placeholder) | `src/farmbench/tools/registry/crop-animal-expansion.ts:356-393`; `src/farmbench/tools/registry.ts:520-522` |
| Reachable | Pass | No `available`/`prerequisite` predicate; requires an owned, unoccupied field and cash; opening parcels are leased so `buy_land` is the disclosed enabling path | `animal-enterprises.ts:428-454`; `src/farmbench/engine/scenario.ts:335-343`; `registry.ts:498-517` |
| Executed | Pass | Tool `invoke` calls `buildFishPond` with `fieldId`/`field_id`, `acres` (default 1) and `state.clock` | `crop-animal-expansion.ts:365-372` |
| Effective | Pass | `MAX_FISH_PONDS=20` refused with `POND_LIMIT_REACHED`; `acres>field.acres` refused with `CAPACITY_EXCEEDED`; per-acre stock cap enforced at stocking (stage 1 sub-loop) | `animal-enterprises.ts:85`, `:425-427`, `:446`, `:517-524` |
| Observable & recoverable | Pass | Status tool publishes capital, fingerling cost, feed cost and per-acre ceiling; specific codes with enabling tools | `crop-animal-expansion.ts:540-569`; `animal-enterprises.ts:433-453` |
| Settled & durable | Pass | Ledger equipment debit / cash credit, `finance.cashCents` recomputed, structure appended at full resale basis; pond id deduplicated | `animal-enterprises.ts:455-495`; `src/farmbench/core/ids.ts#uniqueNoticeId`; `src/farmbench/engine/scoring.ts:259-281,465` |
| Repeatable & economical | Pass (identity/caps) / see stage 12 (economics) | Up to 20 distinct ponds, duplicate field pond refused `FIELD_ALREADY_PONDED` | `animal-enterprises.ts:443-445` |

## Full trace

- **Public tool / exact schema.** `build_fish_pond` (`crop-animal-expansion.ts:359`), generated closed fallback schema keys `["action","acres"]` plus `COMMON_TOOL_ARG_KEYS` (which include `fieldId`/`field_id`) per `input-schema-fallbacks.json` and `input-schema-fallbacks.ts:422-571,574-590`; dispatch uses the broad domain validation schema `registry.ts:221-240,406-427`, so dispatch admits more aliases than the provider-facing schema. No hand-written `required` alternatives (`registry.ts#REQUIRED_TOOL_ARGS` has no fish entry).
- **Registration / availability predicate.** `TOOL_REGISTRY` sorted assembly with duplicate-name assertion `registry.ts:380-441`; only one `build_fish_pond` entry. `availableToolsForState` (`registry.ts:498-517`) filters by phase `M/A/E` and state predicate; fish tools carry none and are not in `LIVESTOCK_ONLY_TOOLS`, so they are always phase-available.
- **Handler.** `crop-animal-expansion.ts:365-392` → `animal-enterprises.ts#buildFishPond:415-498`.
- **Engine mutation.** Validates finite positive acres, 20-pond cap, owned parcel (`state.land.parcels`, `tenure === 'owned'`), no `energyUse`/`enterpriseUse`, no existing pond on field, `acres <= field.acres`, cash ≥ `round(acres*400000)`. Writes ledger (`:465-468`), cash (`:477-480`), `structures` entry (`:481-491`, `resaleValueCents=capitalCents`, `condition=100`), `aquaculture.ponds` (`:492-495`).
- **Scheduler / Night caller.** None for acquisition; the pond is additive state. Night tick is wired separately at `src/farmbench/engine/systems.ts#createAquacultureSystem:114-124` and `tick.ts:34`.
- **Persisted state + invariants.** `FishPondState`/`AquacultureState` at `animal-enterprises.ts:148-175`; `assertExpansionState` at `src/farmbench/engine/state/invariants-extra.ts:164-178` checks pond count ≤ 20, finite positive acres and non-negative safe-integer fingerlings; hub import at `invariants.ts:46`, invoked by `tick.ts#runTick:103`. The invariant does **not** check duplicate pond ids or the per-acre cap; those are enforced at the write path only (source-verified).
- **Observation / alert.** `get_fish_pond_status` (`crop-animal-expansion.ts:543-568`) publishes economics; `src/farmbench/engine/observe-views.ts:2343-2355` publishes a pond slice; `src/farmbench/engine/profit-opportunities.ts:302-307` publishes `build_fish_pond` as an opportunity with `requires: 'cash for pond capital'`; `src/farmbench/tools/registry/w3-read-tools.ts:100-107` exposes `aquacultureForField` for existing ponds only — no pre-build suitability/water-source readout (cross-ref FP-03).
- **Ledger / NAV settlement.** `postLedgerEntry` at `:465` debits `equipment` and credits `cash`; `finance.cashCents` is re-derived from the ledger. Structure value is counted once through `scoring.ts#computeDetailedNav` structures bucket (`:465`) using `structureNavBasisCents` (`:259-265`) with a single condition write-down (`:268-281`). No duplicate capital credit found.
- **Exact source symbols / evidence class.** All above are `source-verified`. Catalog identity is `committed-artifact`: `src/farmbench/catalog/data/animals/animals.json` ids are the nine species plus `bees`/facilities, with **no `fish`**; `src/farmbench/catalog/animals.ts#parseAnimalCatalog:17-45` rejects duplicates and validates rows; `buyLivestock` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:1114-1129` refuses any id absent from that catalog with `UNKNOWN_SPECIES`. `runtime-probed: none` (not re-probed).

## Named-symbol drift (FP-13)

The prompt's names are stale; the live symbols are `POND_CAPITAL_CENTS_PER_ACRE` (`animal-enterprises.ts:28`), `FINGERLING_COST_CENTS` (`:29`), and `FISH_FEED_CENTS_PER_FINGERLING` (`:30`). There is no `ANIMAL_IDS` union in `schemas.ts`; species ids are open strings (`schemas.ts:264,1137`), so fish exclusion is a data fact, not a schema guard. Finding FP-13 records this as Low.

## Stage-specific findings

- **FP-13 (Low)** — symbol/catalog-schema drift; see `findings-and-fixes.md`.
- Siting/water prerequisites are documented but not published before build; recorded in stage 2 as **FP-03**.
