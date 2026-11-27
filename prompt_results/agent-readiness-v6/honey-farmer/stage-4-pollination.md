# Stage 4 — Pollination (honey)

**Stage verdict:** Partially functional.

**Scope:** `manage_bees offers/accept_contract/inspect_contracts`; offer discovery, `hiveCount`, `effectiveHives`, `requiredHivesPerAcre`, reserved colonies, field seams, contract windows, delivery evidence, booking/revenue settlement and missed-contract standing effects.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | source-verified | Contract actions registered. |
| Provider schema / aliases | `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | source-verified | Group registration. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase/state gate. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` | source-verified | Offer/accept handling. |
| Engine mutation | `src/farmbench/engine/bees.ts#effectiveHives` (571), `#requiredHivesPerAcre` (456), `#pollinationFactor` (478) | source-verified | Colony reservation/benefit. |
| Scheduler / Night caller | `src/farmbench/engine/bees.ts#createApiarySystem` (708) | source-verified | Contract night pass. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified | Contract records bounded. |
| Observation | `src/farmbench/engine/observe-views.ts` | source-verified | Offer/alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` | source-verified | Booking-fee settlement kind. |

## Positive path

Offers are discovered, contracts reserve colonies, `effectiveHives` against `requiredHivesPerAcre` drives field benefit, and no-delivery contracts settle as a booking fee through the dedicated settlement kind.

## Negative / guard path

Projection windows may miss bloom and settle as `booking` with zero fulfilled colonies; this is source-verified but no runtime claim is made. Contract standing effects are not probed here.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
