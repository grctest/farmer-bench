# Stage 2 - Build

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tool: `build_fish_pond fieldId=... acres=...`
(`src/farmbench/tools/registry/crop-animal-expansion.ts:470-510`), engine
`src/farmbench/engine/animal-enterprises.ts#buildFishPond` (1098-1199).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | exactly one registry entry, domain `livestock`, phase `M/A/E`, no availability predicate; schema is the fallback key set and reads `fieldId`/`field_id` and `acres` | `crop-animal-expansion.ts:473-509`; `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Reachable | Pass | field must exist and its parcel tenure must be `owned`; a leased parcel returns `FIELD_NOT_OWNED` with `enablingTool: buy_land` | `animal-enterprises.ts:1111-1122` | source-verified |
| Reachable | Pass | field must be free of another enterprise, standing crop, perennial block, protected structure, pasture, live intercrop and pending work orders; refusal names a specific enabling tool | `#fishPondFieldBuildBlock` 317-363 | source-verified |
| Reachable | Pass | pond count capped at `MAX_FISH_PONDS = 20`; one pond per field (`FIELD_ALREADY_PONDED`); acres must equal the full field acreage within 1e-6 | `animal-enterprises.ts:133-134,1108-1147` | source-verified |
| Reachable | Pass | cash must cover `acres x POND_CAPITAL_CENTS_PER_ACRE` (400,000 c/acre) or `INSUFFICIENT_FUNDS` names `borrow_operating_line` | `animal-enterprises.ts:52,1148-1155` | source-verified |
| Executed | Pass | on success posts `equipment` debit / `cash` credit, derives `finance.cashCents` from the ledger, appends a `structures[]` entry (`capacity acres`, `condition 100`, `resaleValueCents = capital`) and an `aquaculture.ponds[]` entry | `animal-enterprises.ts:1156-1197` | source-verified |
| Effective | Pass | pond id `POND-<year>-<n>` is unique against both structures and ponds via `uniqueNoticeId`; the structure is real NAV capital and the pond is the aquacultural state | `animal-enterprises.ts:1156-1160,1182-1196` | source-verified |
| Effective | Pass | agronomy excludes pond fields (`createAgronomySystem`), and every planting/intercrop/perennial/protected setup refuses an existing pond field | `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `animal-enterprises.ts:129` in lat.md cross-check | source-verified via lat map + build block |
| Observable | Pass | success data returns `acres`, `pondId` and `enablingTool: stock_fish_pond`; `get_fish_pond_status` immediately lists the pond | `crop-animal-expansion.ts:487-496` | source-verified |
| Recoverable | Pass | every refusal (`UNKNOWN_FIELD`, `FIELD_NOT_OWNED`, `FIELD_UNAVAILABLE`, `FIELD_ALREADY_PONDED`, `CAPACITY_EXCEEDED`, `POND_LIMIT_REACHED`, `INSUFFICIENT_FUNDS`) returns before any ledger or state mutation | `animal-enterprises.ts:1104-1155` | source-verified |
| Durable | Pass | `assertExpansionState` validates pond acreage, ids, fingerling cap and bounded health/survival/growth/residue; structure id has a NAV asset | `src/farmbench/engine/state/invariants-extra.ts:206-240` | source-verified |

## Notes

- The advertised "owned, unoccupied field" condition matches the handler: it
  is the parcel tenure check plus the field-use block, not an assumption that
  a leased field qualifies.
- Capital is posted to the `equipment` ledger account while the asset is a
  `structures[]` row counted in the structures NAV bucket. This is a
  classification style shared with other capital builds and does not change
  cash or NAV; not ranked as a finding.
- No build was executed; all rows are source reads.
