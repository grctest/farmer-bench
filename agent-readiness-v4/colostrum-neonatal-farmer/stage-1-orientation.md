# Stage 1 — Orientation (v4, seed 1)

**Works (FX-01…05 still fixed).** Births still happen in-year: `advanceHerdGestation`/`advanceGestation` advance gestation and add head (`src/farmbench/engine/livestock-breeding.ts`, called from `livestock-tick.ts`). The Night calving path populates a colostrum reserve (`livestock-tick.ts:1198-1204`). `get_herd_status` exposes a `colostrum` status block (`src/farmbench/tools/registry/foundation.ts:227,255`) with `windowOpen`, `reserveL`, `calvesFed`, `calvesMissed`, and now `newborns` (CN-08 FIXED).

**Still broken.** Dystocia risk is not visible before calving (CN-04): the "days from calving" alert in `src/farmbench/engine/observe-alerts.ts:907` says "check colostrum and housing" but has no dystocia-risk computation or `requires:'assist_birth'` follow-up. The colostrum window itself has no alert (CN-06): `observe-alerts.ts:780-807` fires a cold-wet *newborn* alert only when `newborns > 0` and weather/bedding indicate risk — it does not read `colostrumStatus.windowOpen`. Deficiency flags remain caller-supplied (CN-05).

**Agent impact.** Due births and the open window can be read on demand, but neither the window clock nor calving risk is pushed to observation. Source-verified, runtime not re-probed.
