# 02 — Field conversion and structure

## Stage verdict

**Partially functional** (source-verified). The conversion gate, P&L posting,
decommission liability, structure seam and idempotency are all correct.
The gap is the staged `acres` path: it books only the staged acreage's capital
and revenue but stamps `field.energyUse` for the entire field, removing every
crop acre from production (EN-WIN-02).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Public tool | `convert_field_to_energy`, diversification order 131, phase `M/A/E`, one registration | source-verified |
| Schema | hand-written: `technology` (enum solar/wind), `fieldId`/`field_id`, `acres`, `dry_run`; `technology` + one field identifier required | source-verified |
| Standing crop refused | `field.cropStand !== undefined → FIELD_HAS_CROP` with `enablingTool: 'terminate_crop'` | source-verified |
| Occupied field refused | `energyUse` → `ALREADY_CONVERTED`; `enterpriseUse`/perennial/protected/pasture/intercrop/pond → `FIELD_OCCUPIED` | source-verified |
| Capital posted once | ledger cash→equipment for `capitalCents`, once key `diversifiedLifecycleKey` guard via `hasLedgerOnceKey` | source-verified |
| Decommission liability | `DIVERSIFIED_DECOMMISSION_SHARE = 0.1`; `decommission-book:<id>:<year>-<day>:<capital>` posted to `accounts_payable` (credit) / `losses` (debit) | source-verified |
| Structure with seam | `state.structures` gets `{id, name, condition: 100, resaleValueCents: 0.6 × capital}`; `EnergySite.id === structure.id` | source-verified |
| Idempotent | same-year/day/capital produces the same once keys and returns `ALREADY_CONVERTED`; `nextDiversifiedAssetId` never reuses a live id | source-verified |
| Failed conversion posts nothing | every guard and validation returns before `postLedgerEntry`; state is returned unchanged | source-verified |
| 20-site cap | `energySites.length >= MAX_ENERGY_SITES → RECORD_CAP_EXCEEDED` | source-verified |
| Insufficient cash | `capitalCents > cashCents → INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` | source-verified |

## Trace

`TOOL_REGISTRY` → `convert_field_to_energy.invoke` (registry/diversification.ts:218)
→ validates technology → `convertFieldToEnergy(state, fieldId, tech, clock, acres)`
(diversified-enterprises.ts:823). The engine builds the quote
(`energyConversionQuote`: acres clamped to `[1, field.acres]`, `capacityKw =
round(acres × kW/acre)`), applies the occupancy gates, posts capital and the
decommission liability, appends the `EnergySite` and the matching structure, and
stamps `field.energyUse = {siteId, convertedAcres, technology}`.

Persisted state: `extendedSystems.diversified.energySites[]`,
`state.structures[]`, `field.energyUse`, ledger `equipment` / `cash` /
`accounts_payable` / `losses`, and the decommission once key.

Downstream consumers: agronomy and operations refuse any field with
`energyUse` (agronomy.ts:1365/2126, transplants, housing, protected-cultivation,
perennials). `sell_structure` refuses a structure backing an energy site with
`enablingTool: 'retire_enterprise'`.

## Gaps

- **EN-WIN-02**: `convertFieldToEnergy` only clamps `acres` and computes the
  site from it, but always writes `field.energyUse` for the full field. A
  one-acre staged site on the 40-acre `F-001` removes all 40 acres of cropping
  while the site captures only 1 acre of revenue. No partial-field seam exists.
- The hand-written schema declares `fieldId` and `field_id` but the JSON
  fallback `properties` list in `findTool` omits `fieldId`; AJV accepts it via
  the `allOf` union (checked by direct `validateToolArgs` call), so this is
  cosmetic only.
