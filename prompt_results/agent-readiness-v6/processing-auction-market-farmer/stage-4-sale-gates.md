# Stage 4 — Sale gates (Fully functional)

All live-animal, auction, processor, product-lot and carcass outlets share `livestockSaleGate` with identical standstill, quarantine, withdrawal, deadstock and certificate rules.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell`, `sell_product` |
| Effective | Pass | source-verified | `LIVESTOCK_SALE_GATE_CODES`, `saleGateForHerd`, `checkLivestockSaleAllowed`, `withdrawalTicksRemaining`, `arrivalStandstill`, `certificateForHerd`, `orderStandstill` |
| Recoverable | Pass | source-verified | `livestockSaleEnablingTool` names the recovery tool; rejection non-destructive |

## Trace

The shared helper is invoked by every outlet caller under `tools/`; no outlet bypass found. Rejected sales leave state unchanged and name an enabling tool. All-outlet parity is source-verified, not merely assumed from the helper's existence.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| All-outlet parity | source-verified | `livestockSaleGate` callers in `markets.ts`, `animal-care.ts`, `registry-livestock*.ts` |

No open finding. No runtime probe.
