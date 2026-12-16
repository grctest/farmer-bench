# Stage 5 - Culling (sale, auction, processing, gates)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=sell|auction`, `send_to_processing`, processor delivery are each registered once. |
| Reachable | pass | Requires a herd/animal; standstill, quarantine, withdrawal and deadstock gates run first. |
| Executed | pass | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is called before mutation at every outlet. |
| Effective | pass | Cull class and value are derived from state (`defaultCullPriceCentsPerHead`), genetics premium/discount applied, caller price/grade/transport args refused or echoed. |
| Observable / recoverable | pass | A refusal names the blocking gate and enabling tool; no head or inventory is removed on refusal. |
| Settled / durable | pass | Cash or receivable posts once; head counts persist. |
| Repeatable / economical | pass (technical) | Multiple culls per season. |

## Trace

- Tools: `manage_livestock {action:'sell'|'auction'}`, `send_to_processing`, processor delivery.
- Registration: livestock registry, markets registry.
- Handler: sale paths.
- Engine: `livestockSaleGate`, `saleGateForHerd`, `defaultCullPriceCentsPerHead`, `procedureAdjustedSaleCents` (current owner).
- Night caller: processing/auction settlement.
- Persisted state: herd head, receivables.
- Observation/alert: herd decision projection.
- Ledger/NAV: cash/receivable, herd value removal.
- Exact symbols as above.

## Notes

No defect found; the all-outlet gate parity is the resolved BG-17.
