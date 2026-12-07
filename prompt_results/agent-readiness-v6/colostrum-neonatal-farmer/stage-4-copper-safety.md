# Stage 4 — Copper safety

Trace sheep dosing from `mineral-mix` versus `sheep-mineral`, toxicity outcomes,
vet cost, deaths, disease introduction and withdrawal gates.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Minerals action; copper status on herd row |
| Reachable | Pass (source) | Mineral lot + species |
| Executed | Pass (source) | `assessCopperPoisoning` (`livestock-nutrition.ts:528`), `applyCopperPoisoning` (758) |
| Effective | Pass (source) | Species/product gate; health/death effects |
| Observable/recoverable | Pass (source) | `assessCopperRisk` (645) with withdrawal days |
| Settled/durable | Pass (source) | Withdrawal persisted `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (`livestock-nutrition.ts:98`) |
| Repeatable/economical | Not re-probed | Vet cost vs death not measured |

## Trace

- **Tool/schema.** `manage_livestock action=minerals` with product id
  (`mineral-mix` vs `sheep-mineral`) and species herd.
- **Handler.** `assessCopperPoisoning` evaluates species/product/quantity;
  `applyCopperPoisoning` applies health/death and stamps withdrawal.
- **Engine mutation.** Health loss, possible death, disease introduction,
  withdrawal ticks (`withdrawalDays: 28`, `withdrawalTicks: 112`, lines 595-596).
- **Scheduler/Night caller.** Withdrawal counts down in the Night tick; sale gate
  consults it.
- **Persisted state/invariants.** Herd treatments/withdrawal.
- **Observation/alert.** `assessCopperRisk` publishes risk and remaining
  withdrawal (`livestock-nutrition.ts:645-739`).
- **Ledger/NAV.** Vet cost and dead-head value removal.
- **Source symbols.** `assessCopperRisk` (645), `assessCopperPoisoning` (528),
  `applyCopperPoisoning` (758), `COPPER_TOXICITY_WITHDRAWAL_DAYS` (98).
- **Evidence class.** source-verified.

## Notes

CN-C is resolved: `assessCopperRisk` and the 28-day withdrawal are live. Do not
re-report it. The withdrawal gates the appropriate sale outlets through
`matchingWithdrawalActive` (`food-safety.ts:75`) and `livestockSaleGate`
(`livestock-sale-gate.ts:405`). Stage verdict: **implemented, runtime not
re-probed.**
