# Stage 7 - Cost, profit and repeatability

Can mineral purchases, inventory consumption, veterinary bills, condition/survival changes and terminal herd NAV be followed through a second dosing cycle, distinguishing technical support from economic viability?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | shop, inventory, finance, herd status |
| Reachable | Pass | buy lot -> dose -> observe |
| Executed | Pass | handlers live |
| Effective | **Not established** | no runtime probe |
| Observable/recoverable | Pass | balance and status reads |
| Settled/durable | Pass | inventory and ledger persist |
| Repeatable/economical | **Not established** | no 365-day run |

## Trace

- **Tool/schema:** `buy_inputs`/shop, `manage_livestock action=minerals`, finance reports, herd status.
- **Registration/availability:** shop, livestock, finance registries.
- **Handler:** purchase, dose, copper treatment.
- **Engine mutation:** inventory debit, herd state, ledger.
- **Scheduler/Night caller:** `applyMineralTick` reserve consumption.
- **Persisted state/invariants:** inventory lot, `herd.minerals`, treatments.
- **Observation/alert:** mineral balance report.
- **Ledger/NAV:** `postLedgerEntry`; `scoreFarmRun`; `zone-observability.ts#livestockNavValueCents`.
- **Source symbols:** `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `#mineralBalanceReport`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified mechanics; economics **not re-probed**.

## Assessment

A second dosing cycle is technically supported (inventory and flags persist, withdrawal releases). Profitability of mineral balancing is **not established** by a source-only audit. No seed is claimed profitable.
