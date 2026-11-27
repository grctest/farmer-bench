# Stage 5 — Withdrawal and sale gates (partially functional)

Copper withdrawal persists in ticks and blocks outlets through the authoritative gate; the exact code differs by detail tier.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `livestockSaleGate` (`livestock-sale-gate.ts`), sale tools |
| Reachable | Pass | source-verified | all live-animal and product outlets |
| Executed | Pass | source-verified | `saleGateForHerd(herd, herd.treatments ?? [], currentTick, animalIds)` |
| Effective | Pass | source-verified | group treatment -> `WITHDRAWAL_BLOCKED`; >100 stamped with clean remainder -> `COHORT_MIXED_WITHDRAWAL` |
| Observable | Pass | source-verified | `withdrawalTicksRemaining`, `blockingTreatmentId`, `blockedIds`, `enablingTool` |
| Settled | Pass | source-verified | rejection before cash/inventory change |
| Repeatable | Pass | source-verified | tick arithmetic |

## Trace

`COPPER_TOXICITY_WITHDRAWAL_DAYS=28` (`livestock-nutrition.ts:75`) -> 112 ticks via `assessment.withdrawalTicks`. `copperWithdrawalUntilDay` converts to an absolute day ordinal for per-head stamps. In `standard` (no individuals) `applyCopperPoisoning` writes a single group treatment with id `TRT-<herd>-<tick>-copper-<qty>kg`, blocking the whole herd. In realism detail, at most `COPPER_DOSING_PER_HEAD_CAP=100` sorted individuals are stamped (dead animals left unstamped), leaving clean animals and a mixed-withdrawal code.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Detail-tier code divergence | source-verified | `livestock-nutrition.ts#applyCopperPoisoning` :681-760 comments and branches; `livestock-sale-gate.ts` withdrawal branch |

Finding: MN-01. No runtime probe.
