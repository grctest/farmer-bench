# Stage 4 — Growth and recovery

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do field-pasture intake/regrowth and paddock `restPaddockGrowth` differ correctly, and do `rotate_pasture` rest, parasite decay and degraded-ceiling recovery work without an invented `rest_paddock` action?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/grazing.ts#restPaddockGrowth` (335), `#advancePaddocksNight` (388), `#PARASITE_DECAY_PER_REST_DAY` (0.95, line 101) |
| Night | `advancePaddocksNight` is the nightly rest clock: each paddock gains a rest day, regrows in season, and recovers a degraded ceiling past the required rest, so rotation is reachable from a fresh opening (`restDays: 0`)
| Field path | whole-field pasture intake/regrowth is separate (`livestock-tick-helpers.ts#pastureIntake`, `housing-grazing.ts#pastureGrowthKgHa`)
| Public rest action | none: rest is automatic at Night after `rotate_pasture` vacates the paddock; there is deliberately no `rest_paddock` tool (search finds none)
| Standing cap | `PASTURE_FORAGE_CEILING_KG_HA` on both field and paddock paths
| Persisted state | paddock biomass, rest days, parasite load, ceiling
| Ledger/NAV | none
| Invariant | `validatePaddockState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
