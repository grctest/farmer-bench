# Stage 4 - Copper assessment and consequence

Does read-only `assess_copper_risk`, then committing through `action=minerals`, book toxicity for sheep x cattle-mineral, apply health/head loss, veterinary cost, individual stamps or group treatment, and honour the 100-head attribution cap rather than silently refusing?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `assess_copper_risk` read + `minerals` commit |
| Reachable | Pass | same lot validation |
| Executed | Pass | `assessCopperPoisoning` -> `applyCopperPoisoning` |
| Effective | Pass | health, head, value, treatment/withdrawal change |
| Observable/recoverable | Pass | warns, posts vet cost, reports dosed/capped |
| Settled/durable | Pass | treatment rows and withdrawal persist |
| Repeatable | **Partial** | outcome differs by detail tier (MN-01) |

## Trace

- **Tool/schema:** `assess_copper_risk` (`speciesId`, `productId`, `quantityKg`, `head`); `minerals` commit.
- **Registration/availability:** `w3ReadToolEntries` / `animalCareToolEntries`; `registry-livestock-followups.ts`.
- **Handler:** copper branch `registry-livestock-followups.ts:697-790`.
- **Engine mutation:** `applyCopperPoisoning` (`livestock-nutrition.ts:758`).
- **Scheduler/Night caller:** SEIR progresses stamped individuals on Night; group treatment withdrawal consumed by the gate.
- **Persisted state/invariants:** `herd.treatments`, `herd.individuals`, `herd.copperAttributionCapped`.
- **Observation/alert:** result `outcome`, `warning`, `severity`, `deathsHead`, `capped`, withdrawal.
- **Ledger/NAV:** vet cost debited to `veterinary`, credited to `cash`.
- **Source symbols:** `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` (`:528`), `#assessCopperRisk` (`:645`), `#applyCopperPoisoning` (`:758`), `#COPPER_DOSING_PER_HEAD_CAP` (100), `#COPPER_TOXICITY_WITHDRAWAL_DAYS` (28), `#copperAttributionDisclosure`.
- **Evidence class:** source-verified (read `livestock-nutrition.ts:500-839`).

## Assessment

Partial (MN-01). Only sheep dosed from `mineral-mix` poison; `sheep-mineral` and other species dose clean. Deaths, health penalty and vet cost are dose-scaled. The attribution cap is honoured rather than silently refusing:
- Individual detail: at most 100 animals are stamped; overflow leaves clean animals, producing `COHORT_MIXED_WITHDRAWAL`.
- Herd detail (no individuals): a group treatment record is appended, so the gate blocks the whole herd (`WITHDRAWAL_BLOCKED`).

The `attributionCapped` field now exists on both `applyCopperPoisoning` output and `LivestockSaleGateResult` (`livestock-sale-gate.ts:316,414`), so that half of MN-01 is resolved. The remaining issue is that the same dose yields a different sale-gate outcome by detail tier.
