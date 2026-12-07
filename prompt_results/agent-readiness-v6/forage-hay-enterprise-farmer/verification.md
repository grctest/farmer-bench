# Verification: forage-and-hay enterprise farmer

## What was verified

- One `manage_forage` registration with actions `schedule|test|budget|status` (`registry-work-order-forage.ts:38-374`); operations `mow_forage|rake_forage|bale_forage` (`31`).
- Mow/rake/bale completion flows through `createOperationWorkOrder` (`215-223`) and `applyForageWorkOrderCompletion` (`forage.ts:1223`) <- `crop-operations.ts:1584`.
- `advanceForageNight` (`forage.ts:680`) has a live Night caller in `labor-system.ts:502`; delayed tests use `FORAGE_TEST_TURNAROUND_DAYS = 3` (`forage-constants.ts:4`, `forage.ts:1356`).
- Baling is capacity-gated (`forage.ts:987-1024`) and mints one id seam (`1039-1048`).
- `sell_forage` (`markets.ts:631`) prefers lot provenance (`772-778`), applies tested RFV (`733-754`) and ignores caller prices (`797-799`).
- `assertForageState` (`invariants-extra.ts:1408`) is called from `assertStateInvariants` (`invariants.ts:184`).

## What was not verified

- No runtime probe: seed 42 / 365-day terminal state and full dispatcher acceptance are **not re-probed**.
- Economic viability (profitability of the hay enterprise) is not established.
- Dairy/beef depth and grain marketing were out of scope.

## Search queries used

- `grep sell_forage|FORAGE_CROPS|FORAGE_STORAGE|applyForageWorkOrderCompletion|advanceForageNight|setForageBudget|forageCoverDays|testForageLot|dailyForageAllowanceKgPerHead|FORAGE_TEST_TURNAROUND_DAYS|assertForageState|warehouseReceiptKey|recordWarehouseReceipt|VALUE_ADDED_PENDING_EXPIRY_DAYS`
- `grep export function forageCutBlockReason` (forage.ts)
- `grep name: '(get_run_config|...|get_weather_forecast|get_amendment_status)'`
- `grep name: '(create_lease|...|open_option|open_negotiation|settle_negotiated_sale)'`

## Evidence summary

| Claim | Evidence class |
| --- | --- |
| `manage_forage` is a single entry with four actions | source-verified (`registry-work-order-forage.ts:38-374`) |
| Forage curing/spoilage runs in Night | source-verified (`labor-system.ts:502`) |
| Bale storage is capacity-gated | source-verified (`forage.ts:987-1024`) |
| F23-01 does not reproduce | source-verified (`markets.ts:772-784`) |
| Lot selection ignores RFV when `lotId` omitted | source-verified (`markets.ts:664-668`) |
| Persona profitability | not established |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime: not re-probed.
