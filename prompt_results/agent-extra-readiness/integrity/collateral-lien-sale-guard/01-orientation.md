# Stage 1 — Orientation

Does the agent see which assets are pledged and their lien status before acting?

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral`: "a pledged asset cannot be sold until a released lien is recorded"; seven covenants re-checked on day 306.

## Source-verified

- `src/farmbench/tools/registry/finance.ts#get_lender_status:1029` now derives `collateralIds` from `COLLATERAL_PLEDGE_PREFIX` and returns `pledgedCollateral[]` (`collateralId`, `valueCents`, `lienRelease`, `lienPayoff`, `pledged`), plus `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay` (`:1121-1135`, `:1194-1199`). **[source-verified] [committed-artifact d65e9624]**
- `src/farmbench/engine/observe.ts#buildObservation` still publishes no `lender`/`pledge`/`lien`/`covenant` view (grep over the file finds no such field). `rounds`, `domains`, `capabilities`, `capacity` are present; lien state is not. **[source-verified]**

## Verdict

**Works via tool; partial via observation.** Direct `get_lender_status` callers can see pledge/payoff/release state and enforcement activity. An agent relying only on `get_observation` cannot. Low-severity observation gap (F1); the previously reported total absence of disclosure is fixed.
