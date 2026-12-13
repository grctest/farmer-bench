# Verification - 62 flower-specialty-contract-farmer

## Fixed evidence setup

- Seed: `1` (the prompt's fixed seed). No run was made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- Florist terms row, unit, slots, recurring, premium and shortfall:
  `src/farmbench/engine/specialty-contracts.ts:998-1032`.
- Terms readers: `specialty-contracts.ts:1036-1117`.
- Tool exposure/routing: `src/farmbench/tools/registry.ts:82, :171`.
- Slot validation and booking creation: `src/farmbench/tools/registry/markets-specialty.ts:414-443, :461-535`.
- Slot/due-day never read at settlement: search over `markets-specialty.ts`; only
  `:102-126` and `observe-alerts.ts:577-594` read `deliveryDay`.
- Booking leak: `markets-specialty.ts:518, :1863`.
- Miss detector quantity filter: `src/farmbench/engine/market-system.ts:1030-1033`.
- Identity derivation and variety gate: `markets-specialty.ts:258-364, :1369-1383`;
  `specialty-contracts.ts:1125-1133, :1194-1267`.
- Premium without contract: `markets-specialty.ts:1079-1085, :1149-1161, :1363-1417`.
- Shortfall: `markets-specialty.ts:1401-1417`; only caller
  `specialty-contracts.ts:1100-1117`.
- Cash/inventory posting: `markets-specialty.ts:1564-1570, :1613-1624, :1800-1822`.

## What could not be verified

- Any ledger delta, NAV, receivable or standing change over a 365-day run: dispatcher
  probes are forbidden in this batch.
- Whether a late or wrong-slot delivery actually pays the premium at runtime: concluded
  from the absence of any slot/date check in the settlement source, not executed.
- Whether the leaked `SPEC-DELIVERY-` item trips a scheduled-list cap or invariant at
  year boundary: the code path is read, no run was made.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for `SPEC-DELIVERY|SPEC-DELIV-|committedQuantity|
  shortfall|deliverySlot`, `signedSpecialtyContracts`, `identityPreservedSettlementCents|
  contractSettlementCents|specialtyIdentityGates|...`, `isFlowerLot|FLOWER_SALE_UNIT|
  FLOWER_GRADES|bushelOnlyLotBlock`, `kind === 'delivery'`.
- `read` of `lat.md/compliance-trade.md` (Specialty contracts and identity preservation),
  `lat.md/marketing-channels.md` (Specialty contracts, Forward contracts and
  collections), `lat.md/events-markets.md` (Contracts and futures) and the project
  `README.md`.

## Evidence-class summary

- source-verified: 11 findings (F62-01 .. F62-11).
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## Environment limitations

- The `lat` CLI/MCP is rooted at the session working directory (`/workspace/board_game`)
  and did not resolve FarmerBench sections; the FarmerBench `lat.md` files were read
  directly instead. No `lat check` was run (forbidden by the batch rules and out of
  scope for this read-only audit).
- No source, test, catalog, configuration or `lat.md` file was modified. All writes are
  confined to this directory.
