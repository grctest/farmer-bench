# Stage 5 — Cancel

**Status: works; buyback uses engine spot and the shortfall adder, net hits cash.**

`cancel_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1144-1287`) requires an open contract (`:1163-1168`) and a positive engine spot price (`:1170-1178`). It calls `contractCancelOutcome` (`marketing-contracts.ts:1463-1516`) with the contract price, engine spot and an optional in-band caller fee (`:1183-1191`). The helper computes `buybackCents = quantity × (spotPrice + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT)` (`:1501-1504`) with the 15c/u constant at `marketing-contracts.ts:131`, `feeCents` from the cancellation band (`:1480-1500`), and `netCents = contractedCents - buybackCents - feeCents` (`:1505-1515`).

The tool posts `netCents > 0` as a cash debit / marketing credit, or `netCents < 0` as a marketing debit / cash credit after an `INSUFFICIENT_FUNDS` check (`:1199-1240`), sets the contract to an excused `cancelled` status via `cancelledForwardTerms` (`:1241-1251`) and emits `CONTRACT_CANCELLED` (`:1266-1277`). No caller buyback price is accepted.

**No finding.** Live-caller chain: `cancel_forward_contract` (`:1147`) → `contractCancelOutcome` (`marketing-contracts.ts:1463`) → `postLedgerEntry` (`advanced-systems.ts:1201,1227`) → contract status (`:1260`). Source-verified, not runtime-probed.
