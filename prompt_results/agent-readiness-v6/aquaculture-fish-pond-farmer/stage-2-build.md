# Stage 2 — Build

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState` (leased `home_place_40` = field `F-001` 40 ac, cash 10,000,000c, 10-machine fleet, one layer herd, no labour); horizon 365 days / 1,460 ticks. **No runtime probe.**

## Public tool and exact schema

`build_fish_pond` — order 149, domain `livestock`, phase `M/A/E`, provider-visible, exported, no prerequisite.
Provider input schema (generated fallback, `additionalProperties: false`) properties include `acres` (`number`), `field_id` (`string`, canonical spelling; `fieldId` is alias-normalized at the dispatcher), plus generic `action`, `verb`, and several unrelated generic keys; **no `required` clause** for `fieldId`. Validation uses the permissive closed `validationSchemaFor('livestock', true)` so `fieldId`, `field_id`, `acres` all validate.

Handler: `buildFishPond(state, fieldId, acres, clock)`.

## End-to-end trace (evidence matrix)

| Step | Source symbol | Behaviour / persisted result | Evidence |
|---|---|---|---|
| Registration | `crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | name `build_fish_pond`, action `build_fish_pond`, `livestock`, `M/A/E` | source-verified |
| Admission | `registry.ts#availableToolsForState` | admitted in M/A/E; no `prerequisite`; visible before any pond | source-verified (introspection) |
| Schema | `registry.ts#fallbackInputSchema`, `#exportToolSchemas` | closed generated schema; `field_id` + `acres` present | source-verified |
| Dispatch | `runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `validateToolArgs` | phase check, arg shape, normalized aliases, handler call | source-verified |
| Handler | `crop-animal-expansion.ts` entry 149 | passes `fieldId` (`fieldId`/`field_id`) and `acres` (default 1) to `buildFishPond`; on success returns `pondId` and `enablingTool: 'stock_fish_pond'`; on refusal returns the engine code plus optional `enablingTool`/`details` | source-verified |
| Engine validation | `animal-enterprises.ts#buildFishPond` (L1186) | `acres > 0` else `VALIDATION_ERROR`; `MAX_FISH_PONDS=20` else `POND_LIMIT_REACHED`; field lookup else `UNKNOWN_FIELD`; **parcel tenure must equal `owned`** else `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'`; if no parcel record exists the check is skipped | source-verified |
| Field occupancy | `animal-enterprises.ts#fishPondFieldBuildBlock` (L393) | refuses energy/enterprise use, standing crop (`harvest_field`), perennial block (`remove_perennial_block`), protected structure/pasture/intercrop, any non-terminal work order (`cancel_work_order`); returns `FIELD_UNAVAILABLE` | source-verified |
| Field/acreage | `buildFishPond` | duplicate pond on field → `FIELD_ALREADY_PONDED`; `acres > field.acres` → `CAPACITY_EXCEEDED`; must equal field acreage (`abs > 1e-6`) → `VALIDATION_ERROR` with reason; pond reserves the whole field (`agronomy.ts` excludes pond fields) | source-verified |
| Capital | `buildFishPond` | `capital = round(acres * 400_000)`; cash check → `INSUFFICIENT_FUNDS` (`enablingTool: 'borrow_operating_line'`); ledger `equipment` debit / `cash` credit; `finance.cashCents` re-derived from the ledger | source-verified |
| State | `buildFishPond` | pond id `POND-<yearIndex>-<n>` (uniqueness via `uniqueNoticeId` against structures+ponds); `structures[]` gets `{ id, name:'Fish pond', capacity: acres, capacityUnit:'acres', condition:100, resaleValueCents: capital }`; `extendedSystems.aquaculture.ponds` gains the pond; no `fingerlings` yet | source-verified |
| Invariants | `invariants-extra.ts#assertExpansionState` (L253) | ≤20 ponds, unique ids, acres>0, finite bounds; runs after every tick via `invariants.ts#assertStateInvariants` | source-verified |
| Observation | `observe-views.ts#buildObservationTail` (L8038) | observation carries the pond only after the seam exists; `get_fish_pond_status` lists ponds and economics; `get_field_status` shows the pond row | source-verified |
| NAV | `scoring.ts#collectRawSums`, `#environmentalQualityBreakdown` | structures bucket adds `structureNavBasisCents` (capital at condition 100); cash falls by the same capital; at build net NAV change is 0 | source-verified |

## Cold-start reachability (source-derived arithmetic)

- The opening farm has **one leased parcel** (`home_place_40`, tenure `leased`). `build_fish_pond` therefore refuses `FIELD_NOT_OWNED` until land is bought.
- The cheaper sale parcel is `crp_ready_strip_35` (35 ac × 180,000c/acre = 6,300,000c; auction opens day 120, closes 135). The starting-lease buyout price is the minimum catalog purchase price = 180,000c/acre, i.e. 7,200,000c for 40 ac.
- Pond capital is `400,000 × acres`: 14,000,000c (35 ac) or 16,000,000c (40 ac). Both exceed the 10,000,000c opening cash before land, before fingerlings (up to 6,000,000c) and before the 5,000,000c operating line.
- The starting fleet's resale is 17,800,000c, so a fish-only operator can technically raise the capital by liquidating most of the fleet/mortgaging, but not from operating cash alone.

**Discoverability defect (F14-10):** `aquacultureForField` sets `pondBuildable: buildBlock === null && field.acres > 0` and `fishPondFieldBuildBlock` never checks parcel tenure, so `get_field_status` reports the opening leased field as buildable; `get_profit_levers`' pond availability is `fields.length > 0 && cash > 0`, also true on a leased field. Only the handler refuses.

**Ownership evasion (F14-16):** if a field exists with no matching parcel record, `parcel === undefined` and the owned check is skipped, so an unowned field can be ponded.

## Gate verdicts

- **Exposed:** yes.
- **Reachable:** no from a cold start — requires `buy_land` (not advertised by the siting preview or profit lever).
- **Executed / Effective / Settled:** yes in source (capital, structure, id, NAV balanced).
- **Observable / recoverable:** partial — refusals are specific (`FIELD_NOT_OWNED` names `buy_land`), but the pre-flight readouts contradict it.
