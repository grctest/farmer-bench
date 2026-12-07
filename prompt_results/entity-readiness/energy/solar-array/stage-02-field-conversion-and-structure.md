# Stage 2 — Field conversion and structure

## Stage question

Does `convertFieldToEnergy` refuse an occupied field, post the capital and the 10% decommission liability, create a structure with the `energyUse` seam, stay safe on repeat calls, and post nothing on failure?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | One registry entry, hand-written schema with `technology`, `fieldId`/`field_id`, `acres`, `dry_run`. |
| Reachable | Pass | source-verified | No state predicate beyond the handler guards; phase `M/A/E`. |
| Executed | Pass | source-verified | Synchronous ledger posts and state write. |
| Effective | Pass | source-verified | `field.energyUse` set; structure added; site record added. |
| Observable | Pass | source-verified | Enables `terminate_crop`/`borrow_operating_line` on rejection; site visible in status. |
| Settled & durable | Pass | source-verified | Persisted on the field, structures and diversified state. |
| Repeatable | Pass | source-verified | Second call returns `ALREADY_CONVERTED` without posting. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Refuses a field with a crop stand | `#convertFieldToEnergy` lines 583-589 (`FIELD_HAS_CROP`, `enablingTool: terminate_crop`) | source-verified | Confirmed. |
| Refuses another energy use | lines 590-592 (`ALREADY_CONVERTED`) | source-verified | Confirmed. |
| Refuses the 20-site cap | lines 593-596 (`RECORD_CAP_EXCEEDED`) | source-verified | Confirmed. |
| Capital posted to equipment/cash | lines 619-627 | source-verified | Balanced entry. |
| Decommission 10% posted | lines 616-618, 628-644 (`DIVERSIFIED_DECOMMISSION_SHARE = 0.1`, line 270) | source-verified | Debits losses, credits accounts_payable. |
| Structure created | lines 675-685 | source-verified | `condition: 100`, resale = 60% capital, `capacityUnit: 'acres'`. |
| `energyUse` seam written | lines 660-668 | source-verified | Field keeps id and acres; only `energyUse` is added. |
| Failed conversion posts nothing | guards return before the first `postLedgerEntry` (lines 583-614) | source-verified | Confirmed by control flow. |
| Insufficient cash names a recovery tool | lines 600-614 (`borrow_operating_line`) | source-verified | Confirmed. |
| Occupancy guard is complete | only `cropStand` and `energyUse` checked | source-verified | **Gap:** `perennialBlock`, fish pond and `enterpriseUse` are not checked. |
| Staged conversion is acreage-aware | `energyConversionQuote` clamps `acres` (lines 186-190), but `energyUse` is whole-field | source-verified | **Gap:** whole field is taken out of cropping. |

## Trace

`convert_field_to_energy` (diversification.ts order 131) → schema `required:['technology']` + `allOf` fieldId/field_id alternative → handler `stringArgAny(technology)` → `isEnergyTechnology` → `convertFieldToEnergy(state, fieldId, technology, clock, acres)` → guards (`UNKNOWN_FIELD`, `FIELD_HAS_CROP`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) → `energyConversionQuote` → two ledger postings → `EnergySite` + `structures[]` + field `energyUse` → dispatcher `assertStateInvariants` → `assertDiversifiedState` (stage 10).

## Source-verified specifics and gaps

- Conversion is idempotent-safe: a repeat is a specific rejection, never a second capital post.
- `energyUse` is honoured by planting, transplants, perennials, housing, protected cultivation and work-order creation, so the field genuinely stops cropping (`agronomy.ts:1277`, `:2086`; `transplants.ts:384`; `perennial-blocks.ts:349`; `housing.ts:526`; `registry-work-orders.ts:528`).
- Gap: the field can already carry `perennialBlock`, a fish pond or `enterpriseUse`; conversion does not refuse those, so their NAV persists alongside the new energy structure (finding EN-SOL-03).
- Gap: a partial (`acres`-limited) conversion still marks the whole field as an energy site (finding EN-SOL-04).
