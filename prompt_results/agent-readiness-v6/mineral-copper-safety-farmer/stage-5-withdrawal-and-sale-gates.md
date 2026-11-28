# Stage 5 — Withdrawal and sale gates (Partially functional)

Copper withdrawal persists and blocks every outlet via the authoritative gate, but scope differs by detail level.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Executed | Pass | source-verified | `recordTreatment` with `withdrawalTicks=COPPER_TOXICITY_WITHDRAWAL_DAYS*4` (`livestock-nutrition.ts:565-566`) |
| Effective | Pass | source-verified | `livestockSaleGate` withdrawal branch blocks all live-animal and product outlets; `withdrawalTicksRemaining` observable |
| Parity | Fail | source-verified | standard group treatment blocks whole herd; realism stamps ≤100 individuals → `COHORT_MIXED_WITHDRAWAL` for clean ones (MN-01) |

## Trace

`applyCopperPoisoning` branches on `herd.individuals`: empty → one group `recordTreatment` (`:705-718`); present → stamp up to `COPPER_DOSING_PER_HEAD_CAP` (`:731`) with `capped` reported (`:723,786`). `livestockSaleGate` reports blocked ids but no `attributionCapped` field. Release path: withdrawal ticks elapse, observable via `get_herd_status`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Withdrawal blocks all outlets | source-verified | `livestock-sale-gate.ts#livestockSaleGate` |
| Detail-level scope divergence | source-verified | `livestock-nutrition.ts#applyCopperPoisoning:681-760` |

Finding MN-01 (medium). No runtime probe.
