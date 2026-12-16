# Stage 4 — Copper assessment and consequence

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does read-only `assess_copper_risk` then a committed `manage_livestock action=minerals` book toxicity, health/head loss, vet cost, individual stamps or group treatment, and the 100-head attribution cap rather than silently refusing?

## Trace

| Element | Value |
|---|---|
| Public tools | `assess_copper_risk` (`w3-read-tools.ts:545`), `manage_livestock action=minerals` |
| Engine | `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` (558), `#assessCopperRisk` (675), `#applyCopperPoisoning` (781), `#COPPER_TOXICITY_WITHDRAWAL_DAYS` (28, line 95), `#COPPER_DOSING_PER_HEAD_CAP` (100, line 105), `#copperAttributionDisclosure` |
| Trigger | Sheep-family species fed a product whose copper is positive and whose species scope excludes them (`mineral-mix`), warning names `sheep-mineral` |
| Outcome | Health penalty, deaths, infected head (capped at 100), 28-day withdrawal, vet cost, `COPPER_OUTCOME_TAG`
| Attribution | Per-head stamps only up to 100; above that `attributionCapped` + disclosure (cap, affected, flock head, clamped group withdrawal); `treatment` is documented as present only without individuals |
| Persisted state | herd minerals/health/treatments, individual copper stamps
| Observation | copper outcome fields, `mineralStatus`
| Ledger/NAV | vet cost posts; deaths write off
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled **partial**; Repeatable pass.

## Gap (MN-01)
Above the cap the withheld per-head detail means the sale gate's withdrawal scope depends on the detail tier, and the group withdrawal is a disclosure value, not a persisted treatment the gate reads.
