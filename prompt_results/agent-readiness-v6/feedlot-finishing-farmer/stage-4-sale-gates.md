# Stage 4 — Sale gates

**Verdict:** Fully functional. One state-derived gate enforces withdrawal, movement certificate and standstill across every livestock sale outlet; one posting sets cash.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Single sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified | pass |
| One state-derived cash amount | `registry-livestock-sales.ts#sellLivestockProduct`; `engine/livestock-value.ts#removeHeadAndValue` | source-verified | pass |
| Outlet parity | `lat.md/remediation-state.md#Agent-readiness v4 remediation sweep` (committed-artifact) + source comparison | source-verified | pass |

## Complete trace

- **Exposed / reachable:** sale tools registered once; schema admits weight/head, not caller price; requires withdrawal clearance, movement certificate and standstill; gate failures name enabling tools.
- **Executed / effective:** gate runs before any sale; `removeHeadAndValue` proportionally writes down head/value with a balance assertion; cash derives from state weight/grade with no caller price override or double head removal.
- **Observable/recoverable:** specific rejection codes and enabling tools; non-destructive refusals.
- **Settled/durable / repeatable:** one cash/receivable posting; invariants bound head/value; second batch sale works.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `breedable`, `breedingSpeciesForHerd`, `rationSwitchPenalty`, `herdDiscipline`, `cattlePhaseGainFactor`. Historical stage analysis above is retained.
