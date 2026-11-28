# Stage 4 — Sale gates

**Verdict:** Fully functional. One state-derived gate enforces withdrawal, movement certificate and standstill across every livestock sale outlet; one posting sets cash.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Single sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified | pass |
| One state-derived cash amount | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | source-verified | pass |
| Outlet parity | `lat.md/remediation-state.md#Agent-readiness v4 remediation sweep` (committed-artifact); current source comparison | source-verified | pass |

## Complete trace

- **Exposed:** sale tools registered once; schema admits weight/head, not caller price.
- **Reachable:** requires withdrawal clearance, movement certificate and standstill; gate failures name enabling tools.
- **Executed:** gate runs before any sale; `removeHeadAndValue` proportionally writes down head/value with a balance assertion.
- **Effective:** cash derives from state weight/grade; no caller price override; no double head removal.
- **Observable/recoverable:** specific rejection codes and enabling tools; non-destructive refusals.
- **Settled/durable:** one cash/receivable posting; invariants bound head/value.
- **Repeatable/economical:** second batch sale works.
- No open finding in this stage.
