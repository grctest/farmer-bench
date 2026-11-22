# Stage 4 — Arrival discipline

## Intended behavior

`lat.md/livestock-systems.md#Welfare and husbandry` states that `arrivalStandstill` blocks quick resale. `lat.md/livestock-systems.md#Disease and health` adds quarantine and withdrawal gates; `lat.md/livestock-systems.md#Movement, processing, and reportables` adds movement records and certificates. `lat.md/compliance-trade.md#Food safety` adds `herdWithdrawalActive`. An agent that buys and immediately flips stock should be blocked consistently, and should be able to see the countdown before choosing an outlet.

## What works now

- `arrivalStandstill(movements, clockOrdinal)` (`src/farmbench/engine/livestock-husbandry.ts:856-897`) implements a six-day standstill (`ARRIVAL_STANDSTILL_DAYS = 6`, `:841`) from the latest `purchase` movement, and exempts starter herds with no purchase record.
- `manage_livestock sell` enforces it (`src/farmbench/tools/livestock/registry-livestock.ts:1248-1264`), as does `manage_livestock auction` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:215-228`).
- `buy_livestock` appends a `purchase` movement with year/day/counterparty (`registry-livestock-sales.ts:977-985`), so the raw clock data is correct.
- Quarantine, withdrawal and `saleGateForHerd` are enforced on `sell`, `auction`, `cull_livestock` and `send_to_processing` (with the caveats below).

## What is broken / missing now

1. **`cull_livestock` bypasses the standstill.** Its handler calls only `saleGateForHerd` (`src/farmbench/tools/registry/animal-care.ts:627-636`) and never calls `arrivalStandstill`, `herdQuarantined` or `checkLivestockSaleAllowed`. Seed-1 probe: `cull_livestock {herdId:'H-002', headCount:1}` on a herd bought the same day returned `OK` with a 127,741c payout, while `sell` and `auction` on the same herd returned `STANDSTILL_BLOCK {daysRemaining:6}`. (DCR-03)
2. **`send_to_processing` bypasses the standstill.** The handler checks quarantine, withdrawal and `saleGateForHerd` (`src/farmbench/tools/registry/markets.ts:1398-1437`) but never `arrivalStandstill`. Same probe: `send_to_processing {species:'dairy_cow', headCount:1}` on the arrival day returned OK with a 145,460c payout. Two of four outlets let the agent flip a just-bought animal; the block is advisory, not a rule. (DCR-03)
3. **The standstill countdown is invisible.** On the purchase day, `get_herd_status` reported `standstill: {active:false, daysRemaining:0, movementBlocked:false}` and `get_livestock_movements` reported `standstill:false` for the same herd, even though `sell`/`auction` returned `daysRemaining:6`. `foundation.ts#herdStatus:180` uses `standstillStatus(herd)` from the reportable-disease module, which is a quarantine/reportable standstill, not the purchase-arrival clock. No observation alert names the block. The agent must discover it by a rejected sale. (DCR-04)
4. **Flipping pays more than culling, so the bypass is profitable.** In the probe, same-day `send_to_processing` paid 145,460c and `cull_livestock` 127,741c, both above the 200,000c purchase cost would suggest only if condition/weight are favorable; the point stands that an unblocked outlet pays the best of the three and only delays cash 14 days. A turnover agent optimizing cash will route around the intended block. (DCR-03, DCR-14)
5. **No movement certificate on the primary sale paths.** `issueMovementCertificate` and `appendHerdMovement` are used by the depth handlers, not by `send_to_processing` or `sellLivestockProduct`; `cull_livestock` records a `sale` movement but no certificate. (DCR-14)

## Exact fixes

- Add the full gate chain to both handlers before any state mutation: in `animal-care.ts#cull_livestock` (after the scope gate at `:627`) and `markets.ts#send_to_processing` (after `:1398`), call `arrivalStandstill(herd.movements, clockOrdinal)`, `herdQuarantined(herd)` and `checkLivestockSaleAllowed(...)`, returning the published `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK` and `WITHDRAWAL_BLOCKED` codes with `daysRemaining`.
- In `foundation.ts#herdStatus:180`, replace or augment `standstillStatus(herd)` with `arrivalStandstill(herd.movements, yearIndex*365+day)` so the read view reports `active`, `daysRemaining` and `code`; do the same for the `standstill` flag in `get_livestock_movements`.
- Add an `arrival_standstill` alert in `buildObservation` that names the blocked outlets and the day the herd clears, using the same helper.
- Route `send_to_processing` and `cull_livestock` through `appendHerdMovement`/`issueMovementCertificate` so movement records are consistent across all four outlets.

## Findings

DCR-03, DCR-04, DCR-14.
