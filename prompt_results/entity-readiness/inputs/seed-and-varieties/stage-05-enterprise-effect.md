# Stage 5 — Interaction with the enterprise (`seed-* / variety ids`)

Population and variety choices reach yield/quality through live crop-completion and ranking paths; the persisted stand carries `populationFactor`, though not a generic planted/final count.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Population → yield | `populationFactor` consumed in crop-completion.ts:674,788,892 | source-verified | present |
| Variety → crop | `rankVarietiesCanonical` (engine/varieties.ts:242), `seedLotPlantingEligibility` (:338) | source-verified | present |
| Persisted truth | stand fields read by crop-zones/crop-completion | source-verified | present |
| Caller-declared effect | `populationFactor` bounded 0.2..1.5 | source-verified | present |

## Complete trace

- **Public tool/action:** planting work order with seed lot/variety; no claimed yield argument.
- **Registration/availability:** shared registry chain.
- **Handler:** books seed lot, validates trait licensing/seed chain via `seedLotPlantingEligibility`.
- **Engine mutation:** `applyPlantCompletion` computes population response and stands.
- **Scheduler/Night caller:** crop-zones/crop-completion at phase close.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** stand read tools disclose `populationFactor`.
- **Ledger/NAV:** `computeNav` (scoring.ts:757), `scoreFarmRun` (:968).

## Related findings

F-02 (persisted-stand population is partial).

## Resolved / now-fixed

Trait-seed/license and seed-chain gates confirmed live.

## Evidence class note

All claims **source-verified**. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
