# Stage 4: Copper safety — colostrum-neonatal-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `assess_copper_risk` read + dosing actions | source-verified |
| Reachable | Species/product gates, inventory | source-verified |
| Executed | `assessCopperPoisoning`/`applyCopperPoisoning` | source-verified |
| Effective | Sheep dosing outcome: vet cost/death/disease; 28-day withdrawal | source-verified |
| Observable | Risk read + alerts | source-verified |
| Settled | Withdrawal persists and blocks sale | source-verified |
| Repeatable | Withdrawal ticks year-aware | source-verified |

## Trace (source-verified)

Species/product gates distinguish sheep `mineral-mix` from `sheep-mineral`; poisoning applies health/death/disease outcomes and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` persists into sale gates (CN-C closed).

## Positive path

A safe sheep dose avoids poisoning; an unsafe dose incurs vet cost and withdrawal.

## Negative / guard path

A non-sheep herd is not poisoned by the sheep path.

## Exact source symbols

- `engine/livestock-nutrition.ts#assessCopperPoisoning#applyCopperPoisoning#COPPER_TOXICITY_WITHDRAWAL_DAYS`
- `engine/food-safety.ts#matchingWithdrawalActive`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
