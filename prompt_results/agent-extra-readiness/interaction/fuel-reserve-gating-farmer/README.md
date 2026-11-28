# Fuel-reserve-gating farmer — audit index

**Verdict: PARTIAL.** Fuel burn, the 5 L reserve floor and the dry-tank gate are live and
observable: a seed-1 probe showed a 10 L tank with a 20 L request draws only 5 L and
stalls. Delivery prices real cash. Three gaps remain: scheduler burn posting ignores the
delivered/bulk price, the pump refuel path bypasses `fuelDeliveryCostCents`, and the
resume tool does not surface tank/reserve.

Scope: fuel burn, tank reserve, delivery cost and work gating as real ledger/throughput
drivers. Tillage, marketing and livestock are out of scope except where fuel changes them.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` probe run for this audit; **committed-artifact** = committed design doc stating intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Works |
| 2 Quote and delivery | `02-quote-and-delivery.md` | Partial |
| 3 Burn | `03-burn.md` | Works |
| 4 Reserve floor | `04-reserve-floor.md` | Works |
| 5 Work gating | `05-work-gating.md` | Works (recovery view gap) |
| 6 Cost posting | `06-cost-posting.md` | Partial |
| 7 Economy | `07-economy.md` | Partial |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Works |

Ranked findings and exact fixes: `findings-and-fixes.md`.
