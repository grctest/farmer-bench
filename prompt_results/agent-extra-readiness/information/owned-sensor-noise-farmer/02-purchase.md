# Stage 2 - Purchase

Verdict: **works**. `buy_sensor` is exposed, routed, and performs a real cash debit plus owner-hour charge.

## What the stage promises

`buy_sensor` from `infoEconomyToolEntries` is exposed, routed and a real cash
debit under a fixed seed.

## What the code does

- `src/farmbench/tools/registry/info-economy.ts` `infoEconomyToolEntries`,
  `buy_sensor` (order 79, 274-410):
  - validates the catalog id and returns `UNKNOWN_ID` with the available list
    (283-297);
  - validates `quantity` 1..10 (298-307) and requires `field_id` for field
    devices (308-327), returning `UNKNOWN_FIELD` for a bad field (328-336);
  - rejects duplicates through `duplicateActiveSensor` (`DUPLICATE_SENSOR`,
    337-349) and a 40-sensor cap (`LIMIT_REACHED`, 350-355);
  - checks cash (`INSUFFICIENT_FUNDS`, 356-367) and owner hours
    (`NO_OPERATOR`, 368-373);
  - debits cash with `payCash(..., 'equipment')` (377-381) and charges install
    hours through `addOwnerHours` (382).
- Registration: `src/farmbench/tools/registry.ts:145` spreads
  `infoEconomyToolEntries`.
- Phase `*`: purchasable in every phase.

## What works

- Real ledger mutation and hour consumption; the ledger balance is recomputed
  from the entry (`payCash`, `src/farmbench/tools/registry/info-common.ts:55-82`).
- Catalog authority is stated in the result (`catalogAuthority`), so the price
  cannot come from a caller.

## Notes

- The purchase is NAV-neutral at the moment of purchase (cash down, sensor
  bucket up) - see stage 7.
- Runtime: **not re-probed**.
