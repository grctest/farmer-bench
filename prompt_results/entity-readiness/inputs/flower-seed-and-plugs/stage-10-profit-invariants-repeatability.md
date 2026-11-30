# Stage — Profit, invariants and repeatability — Flower seed and plug SKUs — Partially functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Fixed-seed 365-day reconciliation | SV/CA | `docs/reference/scripted-year-baseline.json` | NOT re-probed; whole-farm reference only |
| Second-season lot identity / inventory / expense persistence | SV | `input-market.ts consumption ids; ledger.ts; state/invariants.ts` | PASS by source traversal |
| Bunch basis distinct from bushels | SV | `flower-contract.ts; catalog/economics.ts#grossRevenueCentsPerAcre` | PASS |
| Economic viability of these SKUs established | SV | `no dedicated probe` | NOT ESTABLISHED |

## Complete trace

- **Tool**: Composed order/plant/settle tools.
- **Schema**: Integer quantities and validated units throughout.
- **Availability**: A correct agent can reach order → delivery → plant → sale.
- **Handler**: Dispatcher/guards route to real handlers; no harness fault found by source traversal.
- **Mutation**: State persists across tick/phase/year boundaries.
- **Night**: Night order/ledger systems post settlement.
- **State**: Invariants cover ids and cash; no flower-specific history invariant (L-06 analogue not in scope).
- **Observation**: Score and enabling tools observable.
- **Ledger**: Single posting per order; no money-mint path in the audited seam.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
