# Stage 2 - Field conversion and structure

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `convertFieldToEnergy` refuse an occupied field, post capital and the 10% decommission liability exactly once, create the structure and `energyUse` seam, and leave state untouched on failure?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `convert_field_to_energy` (`markets`, `M/A/E`), order 131 (`src/farmbench/tools/registry/diversification.ts:188`). |
| Exact schema | Hand-written closed schema (`additionalProperties:false`): `technology` (required, enum), `fieldId`/`field_id` (one required through `allOf/anyOf`), `acres` (number), `dry_run` (`diversification.ts:199-227`). |
| Availability | No `available` predicate, no prerequisite domain; phase-gated only. |
| Handler | `diversification.ts:228-255`; validates technology, forwards `acres` only when it is a finite number. |
| Engine mutation | `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:639`). Guards `field.cropStand` (`FIELD_HAS_CROP`, `enablingTool: terminate_crop`, `:651`) and `field.energyUse` (`ALREADY_CONVERTED`, `:658`); cap (`RECORD_CAP_EXCEEDED`, `:662`); cash (`INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, `:668`); once-key replay guard (`:704-712`). |
| Postings | Capital: debit `equipment` / credit `cash`, once key `energy-capital:<lifecycle>` (`:713-722`). Decommission: debit `losses` / credit `accounts_payable` for `round(capital x 0.1)`, once key `decommission-book:<lifecycle>` (`:723-740`). |
| Persisted state | `fields[index].energyUse = { technology, installedYearIndex, installedDay }` (`:741-749`); `structures[]` gains `{ id: site.id, capacity: acres, capacityUnit: 'acres', condition: 100, resaleValueCents: round(capital x 0.6) }` (`:756-766`); `energySites` gains the site (`:772-778`). |
| Invariants | `assertDiversifiedState` checks caps, field existence, non-negative meter values, capacity <= 10,000 kW, PR <= 1 (`invariants-extra.ts:245-302`). |
| Observation / alert | `get_enterprise_status` site rows; `profit-opportunities` energy lever. |
| Ledger / NAV | Two balanced postings, cash re-derived with `accountBalanceCents`; structure and payable both reach `computeNav` (stage 7). |
| Exact source symbols | `convertFieldToEnergy`, `energyConversionQuote`, `ENERGY_MIN_STAGE_ACRES`, `DIVERSIFIED_DECOMMISSION_SHARE`, `nextDiversifiedAssetId`, `diversifiedLifecycleKey`, `decommissionBookingOnceKey`. |

## Trace

1. The quote clamps the request: `convertedAcres = min(fieldAcres, max(1, round(acres)))` (`:187-190`), so a negative or zero request still buys 1 acre and an oversized request clamps to the field.
2. Capital and annual revenue are derived from `ENERGY_ECONOMICS`, never from the caller (`:183-201`).
3. Cash is checked **before** any posting; the once-key replay guard is also checked before any posting. A second call on the same field is refused earlier by `energyUse`.
4. On success the site id is allocated from a per-year high-water mark (`nextDiversifiedAssetId`, `:486-499`), so retiring a record cannot make a new site reuse a live id.
5. The field keeps its soil, drainage, lease and other seams; only `energyUse` is added. Agronomy then skips crop development for that field (`src/farmbench/engine/agronomy.ts:1302`).

## What holds

- Conversion is replay-safe: a second call is refused (`ALREADY_CONVERTED`), and a replayed ledger once key is refused before postings.
- A failed conversion posts nothing: every refusal path returns the original `state`.
- Capital, liability, structure and field seam are written together in one returned state, and the ledger balances.
- The structure is the NAV asset for the site, and `sell_structure` refuses it while the site exists (`src/farmbench/tools/registry/structures.ts:119-128`).

## Gaps

- **Only two occupancy guards.** A field with `perennialBlock`, `enterpriseUse` (conservation easement), a fish pond, pasture/lease assignment, `intercrop`, or `protectedStructure` is converted, and the other enterprise's records/NAV remain. The reverse direction is also open: `enroll_land_enterprise` accepts a field whose only filter is `enterpriseUse === undefined` (`src/farmbench/engine/land-enterprises.ts:760`), so an energy field can be enrolled in a conservation easement afterwards. See EN-SOL-01.
- **Staged conversion blocks the whole field.** `energyUse` is whole-field even when `convertedAcres < field.acres`; the response only reports `staged: true` (`:789`). See EN-SOL-02.
- `INSUFFICIENT_FUNDS` reports `maxLineCents: state.finance.operatingLineCents` (the limit, not available credit) - minor guidance drift, folded into EN-SOL-10.

## Finding links

EN-SOL-01 (Medium), EN-SOL-02 (Medium), EN-SOL-11 (Low).
