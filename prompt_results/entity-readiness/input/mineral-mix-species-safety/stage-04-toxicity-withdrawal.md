# Stage 4 — Toxicity and withdrawal (`mineral-mix / sheep-mineral`)

`assessCopperPoisoning` derives dose/severity from species and quantity, `applyCopperPoisoning` is live through `supplement_minerals`, and the stamped 28-day withdrawal blocks a sale through the live sale gate.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Copper content | `COPPER_MG_PER_KG_CATTLE_MINERAL = 160` (livestock-nutrition.ts:63) | source-verified | present |
| Withdrawal days | `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (`:75`); `withdrawalTicks = 112` (:565-566) | source-verified | present |
| Dose curve | `doseMgPerHead`, `severity`, `deathsHead`, `healthPenalty`, `vetCostCents` (:538-573) | source-verified | present |
| Live application | `applyCopperPoisoning` (`:681-784`) via registry-livestock-followups.ts:679; vet cost posted | source-verified | present |
| Sale block | `livestockSaleGate` (livestock-sale-gate.ts:290) live in registry-livestock-sales.ts:320 and four other sale tools | source-verified | present |

## Complete trace

- **Public tool/action:** `manage_livestock action=minerals` with `productId`, `quantityKg`, `herdId`.
- **Registration/availability:** single registry entry; no caller-declared copper dose.
- **Handler:** `supplementMinerals` consumes the lot, `assessCopperPoisoning` scores, `applyCopperPoisoning` stamps health/deaths/treatment and posts vet cost.
- **Engine mutation:** group treatment record with 112 withdrawal ticks (livestock-nutrition.ts:706-713) or per-head `withdrawalUntilDay` stamps (:732-775) capped at `COPPER_DOSING_PER_HEAD_CAP`.
- **Scheduler/Night caller:** SEIR ticks progress stamped individuals; no parallel toxicity model.
- **Persisted state/invariants:** treatment/withdrawal persists through tick and year boundary.
- **Observation/alert:** `COPPER_TOXICITY` outcome tag and warning disclosed.
- **Ledger/NAV:** vet cost posted once; sale gate enforces withdrawal before value realization.

## Related findings

F-01 (the parallel feed override does not reach this stamp).

## Resolved / now-fixed

Dose-based toxicity and withdrawal are confirmed live and state-derived.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `livestock-nutrition.ts`, `livestock-sale-gate.ts`, `livestock-welfare.ts`, `scoring.ts`, `registry-livestock.ts`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
