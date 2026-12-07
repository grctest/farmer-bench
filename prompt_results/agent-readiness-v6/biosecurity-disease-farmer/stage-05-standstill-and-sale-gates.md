# Stage 5: Standstill and sale gates

Whether every livestock outlet rejects before inventory, head or cash mutation on arrival standstill, quarantine, withdrawal, deadstock or certificate failure.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | Sell/cull/process/auction/processor/product outlets all call `livestockSaleGate` (`registry-livestock.ts:2599`, `registry-livestock-sales.ts:363,1257`, `registry-livestock-depth.ts:283,517`, `tools/registry/markets.ts:1419`, `tools/registry/animal-care.ts:1293`). |
| Reachable | Verified | Gate is called on live herds before the outlet's mutation. |
| Executed | Verified (symbol) | `livestockSaleGate` (`engine/livestock-sale-gate.ts:405-692`). |
| Effective | Verified | Ordered checks: clinical sickness, arrival standstill, quarantine, material-vector, standstill/control-zone radius, withdrawal, deadstock, certificate, broiler maturity (`:436-675`). |
| Observable | Verified | Every refusal returns a specific code, reason and `enablingTool` (`:117-138`). |
| Settled | Verified | Rejections return the input state except a deterministic evasion fine (`postEvasionFine`, `:327-383`). |
| Repeatable | Verified | Evasion fine once-keyed by movement id (`livestockEvasionFines`). |

## Trace

- Public tool/action: `sell_livestock`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction/processor delivery.
- Registration/availability: livestock and markets domains.
- Handler: outlet handlers plus `liveHeadSaleGateBlock`.
- Engine mutation: none on rejection.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `livestockEvasionFines`, herd status.
- Observation/alert: refusal data with codes.
- Ledger/NAV: evasion fine only.
- Source symbol: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Evidence class: source-verified.

## Verdict

Partially functional. Gate ordering and pre-mutation rejection hold at the traced outlets; the evasion fine is capped by cash and skipped at zero cash (BF-02).
