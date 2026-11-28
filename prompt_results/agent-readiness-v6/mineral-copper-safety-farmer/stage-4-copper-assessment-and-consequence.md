# Stage 4 — Copper assessment and consequence (Partially functional)

Read-only `assess_copper_risk` and commit-time `minerals` both book toxicity, but they run separate assessment calls.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `assess_copper_risk` (`w3ReadToolEntries`), `copperRiskFollowup` (`followups.ts:1148-1174`) returns `readOnly:true` |
| Executed | Pass | source-verified | commit path `assessCopperPoisoning` (`followups.ts:672`) then `applyCopperPoisoning` (`:679`) |
| Effective | Pass | source-verified | sheep × cattle-mineral books head loss, health drop, vet cost, withdrawal; `capped` surfaced (`:723,:786`) |
| Convergence | Fail | source-verified | read uses `assessCopperRisk:1159`, commit re-calls `assessCopperPoisoning:672` (MN-02) |

## Trace

`COPPER_TOXICITY_WITHDRAWAL_DAYS=28` (`livestock-nutrition.ts:75`), `COPPER_DOSING_PER_HEAD_CAP=100` (`:86`). `applyCopperPoisoning` stamps at most 100 individuals or writes one group treatment. Both paths call the same helper but are not guaranteed to share inputs (MN-02 is a drift risk, not a current divergence).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Toxicity books real consequences | source-verified | `livestock-nutrition.ts#applyCopperPoisoning:681` |
| Separate read/commit calls | source-verified | `followups.ts:672` vs `:1159` |

Finding MN-02 (low). No runtime probe.
