# Gate 9 — Settled and durable

Evidence class: **source-verified** (no runtime probe).

## Ledger and NAV settlement paths

| Consequence | Ledger posting | Accounts | NAV coupling | Once-only |
|---|---|---|---|---|
| Monthly structure wear | none | — | `structureConditionCents` via condition write-down + `structures` bucket | n/a |
| Storm/flood structure damage | none (condition only) | — | `structureConditionCents` write-down; `applyStructureConditionWrite` recomputes `resaleValueCents` | n/a |
| Fire event | `repairs` debit / `cash` credit (`fire-loss:<eventId>`) | repairs, cash | machine resale write-down + structure write-down | `fire-loss:<eventId>` |
| Structure repair | `repairs` debit / `cash` credit | repairs, cash | resale uplift (basis × condition/100) | construct flag; no ledger once-key |
| Structure build | `structures` debit / `cash` credit | structures, cash | new structure row with `costBasisCents` | duplicate id guard |
| Structure sale | cash/structures/other_income/losses per gain/loss | cash, structures, other_income, losses | structure removed; cash proceeds | n/a |
| Sandbagging | `repairs` debit / `cash` credit (25,000c) | repairs, cash | protected stamp | per call (not once-keyed) |
| Yard tank leak | `repairs` debit (containment) + `fuel` debit (cleanup) / `cash` credit | repairs, fuel, cash | cash; lot value restored | `fuel-tank-leak:<tank>:<year>:<day>` |
| Fuel delivery | `prepaid_expenses` debit / `cash` credit; arrival `inventory` debit / `prepaid` credit | prepaid, inventory, cash | inventory value (FIFO consumed → `fuel_expense`) | unique scheduled id; lot id guard at arrival |
| Machine refuel | `fuel_expense` debit / `inventory` or `cash` credit | fuel_expense, inventory, cash | inventory/cash | n/a |
| Generator refuel | `fuel_expense` + `inventory`/`cash` | fuel_expense, inventory, cash | `power.generatorFuelL` | n/a |
| Outage generator burn | `utilities` debit / `cash` credit | utilities, cash | `power.generatorFuelL` | tick-based (per night) |
| Power export | `cash` debit / `other_income` credit | cash, other_income | export receivable in NAV | `power-export-settlement:<year>:<seq>` |
| Energy contracts | `cash` debit / `other_income` credit per site | cash, other_income | revenue | `energySettlementOnceKey` per site-year |
| Incident response | `repairs` debit / `cash` credit | repairs, cash | cash | `incidentResponseOnceKey` |
| Incident unmitigated loss | `losses` debit / `cash` credit | losses, cash | cash | `incidentLossOnceKey` per deadline |
| Greenhouse energy | `utilities` debit / `cash` credit (or `GREENHOUSE_ENERGY_UNPAID` notice) | utilities, cash | cash | per night |
| Greenhouse service | `repairs` debit / `cash` credit | repairs, cash | cash | `lastServiceOrdinal` |
| Greenhouse residual | `repairs` debit / `cash` credit (1,500c) | repairs, cash | cash | one expiry event |
| Digester build | `equipment` debit / `cash` credit + `losses`/`accounts_payable` decommission liability | equipment, cash, losses, accounts_payable | structure + liability | `digester-capital:...`, `decommissionBookingOnceKey` |
| Storage explosion | `losses` debit / `inventory` credit; `losses`/`accounts_payable` liability | losses, inventory, accounts_payable | inventory + structure write-down + `recordSafetyIncident` | draws seeded per structure/day; no ledger once-key |

## Durable settlement

- `postLedgerEntry` is the only cash authority (`ledger.ts:150`); cash is derived from the ledger
  balance on each settlement, and `assertStateInvariants` verifies money fields.
- The `onceKey` mechanism (`hasLedgerOnceKey` / `postOnceKeyedLedgerEntry`) keeps replays from
  re-posting: fuel leak, fire loss, incident response, incident loss, energy contracts, power export,
  digester capital/liability, compiler-matched.
- Forced-liquidation NAV: structure condition write-down is re-scaled by the `structures` haircut
  (`assembleNav` 1035-1048), and terminal forced settlement is posted via
  `terminalSettlementPosting` only on the `forced` basis.

## Gaps / caveats

- `applyStorageExplosion` and `applyStorageCombustionNight` draw from `events` and post liabilities
  without a per-event once-key (they are keyed by `rngPhaseCoordinate`/seed-day so a re-run of the
  same tick could re-draw, but they run once from `advanceInfrastructureNight`). Recorded as a
  caveat.
- No runtime replay or 730-day rollover was executed, so this gate is **not runtime-probed**.

## Evidence

`source-verified`: `ledger.ts:150-260`; `infrastructure-assets.ts:2492-2700,3072-3260`;
`machinery-system.ts:2314-2375,1841-1880`; `power-system.ts:427-520,741-870`;
`diversified-enterprises.ts:1061-1210,1331-1430`; `emergency-response.ts:489-800`;
`scoring.ts:990-1080`.