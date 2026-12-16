# Stage 5 - Release and basis

Goal: a posted payoff releases the lien, one metered settlement posts cash, and the same asset is valued once in the forced-liquidation basis.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `pay_off_lien`, `release_lien`; `sell_power_export` | committed-artifact |
| Reachable | **unconfirmed** | `powerExportLienBlock` includes collateral id `power_export`, but no source path found in this pass pledges that id; `recordCollateralPledge` validation was not re-read, so the branch may be unreachable (historical MEX-03) | historical lead, not confirmed |
| Executed | pass | `settlePowerExport` posts one cash/meter credit behind the once key | source-verified |
| Effective | pass | energy-site values enter NAV once through the structure bucket with forced-liquidation haircut 0.5 | committed-artifact |
| Observable / recoverable | pass | payoff then release flow named by the refusal | committed-artifact |
| Settled / durable | pass | settlement once per credit sequence; `exportedKwh` accumulates and is persisted | source-verified |

## Trace

- Owner symbols: `src/farmbench/engine/lender.ts#recordLienRelease`, `#lienSaleGuard`; `src/farmbench/engine/power-system.ts#settlePowerExport` (cash/meter write at 715-742); `src/farmbench/engine/scoring.ts#computeNav`.

## Findings

- **MEX-03 (Low, unconfirmed)** the `power_export` lien branch may be unreachable because no pledge writer names it.
