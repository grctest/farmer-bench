# Stage 4 — Copper safety

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does sheep dosing from `mineral-mix` vs `sheep-mineral` produce toxicity outcomes, vet cost, deaths, disease introduction and withdrawal gates, with correct attribution?

## Trace

| Element | Value |
|---|---|
| Public tools | read-only `assess_copper_risk` (`w3-read-tools.ts#w3ReadToolEntries`), `manage_livestock action=minerals` |
| Engine | `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` (line 558), `#assessCopperRisk` (line 675), `#applyCopperPoisoning` (line 781), `#COPPER_TOXICITY_WITHDRAWAL_DAYS` (28, line 95), `#COPPER_DOSING_PER_HEAD_CAP` (100, line 105), `#copperAttributionDisclosure` |
| Trigger | Only copper-sensitive species (sheep family) fed a product whose `FEED_COMPOSITION_CATALOG` copper is positive and whose species scope excludes them (e.g. `mineral-mix` → sheep) |
| Outcome | Health penalty, deaths (`head × severity × COPPER_POISONING_MORTALITY_SHARE`), infected head (capped at 100), 28-day withdrawal (112 ticks), vet cost base + per head, `COPPER_OUTCOME_TAG`, warning naming `sheep-mineral` |
| Attribution | Per-head stamps only up to `COPPER_DOSING_PER_HEAD_CAP`; above it `attributionCapped`/`attributionDisclosure` publishes cap, affected and flock head with a clamped group withdrawal; `treatment` is documented as present only without individuals |
| Withdrawal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` reads herd/animal withdrawal through `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` and `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` |
| Persisted state | herd minerals, health, treatments, individual copper stamps |
| Observation/alert | `mineralStatus`, copper outcome fields, sale-gate refusal |
| Ledger/NAV | vet cost posts; deaths write off head/value |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled **partial**; Repeatable pass.

## Gap (MN-01)
Above 100 head the per-animal record set is capped, so the sale gate can see different withdrawal scope at different detail tiers, and the documented "group withdrawal" is a disclosure value rather than a persisted group treatment record (with individuals, `treatment` is absent). Fix in [findings-and-fixes.md](findings-and-fixes.md).
