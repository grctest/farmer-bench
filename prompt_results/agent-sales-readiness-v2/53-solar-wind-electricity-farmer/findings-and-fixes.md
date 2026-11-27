# Findings and fixes — solar-wind-electricity farmer (v2)

Original v2 audit of the energy sales/valuation loop. Every section-4 symbol was opened and all callers traced across `src/` and `tests/`, including metered generation, weather seeding, tool registration/schemas, cash posting, NAV, decommission and the committed scenario. The intended `--seed 1` probe was blocked by EIO, so no probe result is claimed.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `energyWeatherSeedForState` reads `runConfig.weatherSeed`, which no runner writes; metered revenue is seed-independent. | 2, 5, 8 |
| F-02 | **High** | No committed scenario converts a field or settles energy contracts; no runtime cash/NAV evidence for this persona. | 8 |
| F-03 | Medium-High | Docs describe a flat annual contract and omit the metered formula, 40% floor, condition derate, wind curve and export share. | 4 |
| F-04 | Medium | Settlement meters only days 1..current day; early settlement silently reduces revenue toward the 40% floor. | 2, 5 |
| F-05 | Medium | Decommission payable is cash-paid only on `retire_enterprise`; ordinary end-of-life is book-only. | 7 |
| F-06 | Medium | Energy lever is hidden from the 8-item observation slice (relevance 0 until diversified already exists). | 1 |
| F-07 | Low | Energy settlement has no buyer-standing effect and exports no NAV/cash reconciliation in result data. | 5, 8 |
| F-08 | Info (works) | Metered solar and wind settlement, staged conversion, condition derate, caller-price authority and cash posting. | 3–7 |
| F-09 | Info (Low) | Probe unreproducible under EIO; no runtime result fabricated. | 8 |

---

## F-01 — High — settlement weather seed is never bound to the run seed

- **Evidence:** `settle_energy_contracts` derives the weather source from `energyWeatherSeedForState(state)` (`src/farmbench/tools/registry/diversification.ts:126,139-148`). That helper prefers `state.runConfig?.weatherSeed` and otherwise returns `canonicalHash({regime: state.climate?.regime?.kind, fields: state.fields.map(f => f.id)}).slice(0,16)` (`src/farmbench/engine/diversified-enterprises.ts:117-129`). A full `src/` grep finds `weatherSeed` only in the module augmentation (`:282-287`) and this reader — **no writer in the runner, facade or scenario layers**. [[lat.md/simulation#Determinism]]
- **Effect:** metered solar/wind revenue is identical for seeds 1/2/3 given the same climate/fields, and need not match the weather the agent observed through the run's own RNG stream. This is the residual of v1's caller-seed finding: the caller no longer controls the seed, but the authoritative run seed is not threaded in either.
- **Fix:** set `runConfig.weatherSeed = seed` in `createRun` (`src/farmbench/engine/facade.ts:142` region) and in driver scenarios, and add a test asserting seed 1 and seed 2 produce different season solar totals and settled revenue for the same site.

## F-02 — High — no runtime energy evidence

- **Evidence:** no `convert_field_to_energy` or `settle_energy_contracts` call exists in `src/farmbench/runner/**`; the only callers are unit tests. `SALES_MECHANIC_SCENARIOS` (`src/farmbench/runner/scripted.ts:45-58`) has `energy_biogas_ecosystem_credits`, whose steps are `settle_ecosystem_credits`, `build_digester`, `settle_biogas_revenue` (`:1177-1197`) — no energy action. The baseline stores no energy fields; top-level seed-1 profit is −470,673. [[lat.md/validity-evidence#Baselines]]
- **Effect:** there is no committed artifact showing conversion capital, metered revenue, site kWh, condition or export credit landing in cash/NAV over a season.
- **Fix:** add an `energy_year` driver/scenario that converts a staged field, settles at day 365 and exports power; extend the baseline JSON and `scripts/check-reference-year.ts` with capital, kWh, revenue, export credit and NAV deltas.

## F-03 — Medium-High — docs misdescribe the energy sale

- **Evidence:** `lat.md/enterprise-economics.md:47` says `settleEnergyContracts` "pays contracted revenue at most once per year" and names no other pricing path. The live code uses `ENERGY_METER_PROFILES`, `energyKwhForDay`, the 8c/kWh price, the 0.4 floor, `windResourceMultiplier`, the condition derate and `ENERGY_GRID_EXPORT_SHARE` (`src/farmbench/engine/diversified-enterprises.ts:84-97,99-154,687-824`). No non-test doc mentions these symbols or the `sell_power_export`/`settle_power_export` tools. [[lat.md/validity#Calibration and performance]]
- **Effect:** an agent grounded in the docs models a flat contract and cannot predict, audit or optimise the metered revenue that actually settles.
- **Fix:** rewrite [[lat.md/enterprise-economics#Diversified enterprises]] to document the metered formula, floor, wind curve, condition derate, export share and power-export tools with source-symbol links.

## F-04 — Medium — partial-year metering is silent

- **Evidence:** the tool passes `energySeasonSolarMjTotal(state.clock.day, …)` and `windSeasonMeanMs(state.clock.day, …)` (`src/farmbench/tools/registry/diversification.ts:139-148`), so only days 1..settlement-day are metered (helpers at `src/farmbench/engine/diversified-enterprises.ts:661-679,140-154`). A 40% contracted floor can bind on an early settlement (`:737-739,745`). No tool or observation exposes `daysMetred` or a defer recommendation.
- **Effect:** an early, well-intentioned settlement yields less revenue with no explanation; settlement timing becomes an undocumented performance lever.
- **Fix:** meter the full crop year once a site exists, or expose `daysMetred`, the projected full-year amount and a `dry_run` preview, with an explicit "settle after day 365" recommendation.

## F-05 — Medium — decommission is cash-paid only on divestiture

- **Evidence:** conversion books `losses`/`accounts_payable` (`src/farmbench/engine/diversified-enterprises.ts:555-583`) and NAV subtracts the payable; no ordinary tick debits cash for it. The only cash path is `retire_enterprise target='energy'` (`src/farmbench/tools/registry/diversification.ts:427-499`), which pays `min(liability, accounts_payable, cash)` and reports `decommissionCashPaidCents`/`unpaidDecommissionCents`. [[lat.md/enterprise-economics#Diversified enterprises]]
- **Effect:** within a 365-day season the liability reduces NAV but costs no cash unless the agent voluntarily divests; the persona's "decommission liability" is a book reserve in the default play.
- **Fix:** add a published annual/end-of-life cash debit (or document it explicitly as a book reserve with divestiture payment), and test that cash decreases on the scheduled path.

## F-06 — Medium — energy lever hidden from observation

- **Evidence:** the `energy` opportunity is available whenever `fields.length > 0` (`src/farmbench/engine/profit-opportunities.ts:434-436`) but scores relevance 25 only when `diversifiedActive` is true, otherwise 0 (`:612-615`). `buildObservation` slices opportunities to 8 (`src/farmbench/engine/observe.ts:10,1240-1248`). On a fresh farm the lever is not in the observation; an agent must call `get_profit_levers` or guess the tool name. [[lat.md/tools#Observations]]
- **Effect:** discovery of the persona's primary action depends on tools outside the default observation.
- **Fix:** give `energy` baseline relevance when an affordable uncropped field exists, rotate newly active domains into the slice, and add an energy opportunity naming `convert_field_to_energy`/`settle_energy_contracts`.

## F-07 — Low — no standing effect or NAV reconciliation in settlement data

- **Evidence:** `settleEnergyContracts` posts cash/other_income and returns kWh, condition factor and export kWh (`src/farmbench/engine/diversified-enterprises.ts:752-824`) but never calls `adjustNeighbourStanding` (contrast `hostAgritourism` at `:476-481`). No `navDeltaCents` is returned (conversion does return one at `:649`).
- **Effect:** energy revenue cannot change buyer standing, and the agent cannot reconcile the settlement to NAV from tool output.
- **Fix:** decide whether standing should move on contracted energy sales; echo a settlement ticket with cash, revenue and NAV delta.

## F-08 — Info (verified working, no fix required)

- Metered settlement is real and weather-linked: solar from `dailyWeather` solar MJ via `weatherForRunDay` (`src/farmbench/engine/weather.ts#dailyWeather:319, weatherForRunDay:1465`; `diversification.ts:127-148`), wind via a bounded capacity-factor curve (`src/farmbench/engine/diversified-enterprises.ts:131-154,729-732`). The v1 "flat contract / advisory weather" seam is disproved for solar and now also applies to wind.
- **Caller-price authority holds:** no energy tool accepts a price/premium/haircut/grade argument; all value comes from engine constants and state-metered weather (`diversified-enterprises.ts:74-97,687-824`), posted to cash through the ledger (`:752-764`).
- Staged conversion is reachable: `acres` is in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:346-477`), so a 1-acre solar stage costs 900,000c — affordable from 10,000,000c opening cash — resolving v1's hard affordability block. `INSUFFICIENT_FUNDS` now returns `requiredCents`, `cashCents`, `maxLineCents`, `minStageAcres` and `enablingTool` (`:539-552`).
- Conversion/settlement are real state mutations with balanced postings and once-per-year stamps (`:558-658,694-706,781-811`); decommission cash on divestiture and the export-meter seam are live (`diversification.ts:427-499`; `src/farmbench/engine/power-system.ts:302-339`). [[lat.md/simulation#Phase clock]]

## F-09 — Info (Low) — probe limitation

- **Evidence:** attempts to run `bun run farmbench run --driver scripted_farm_year --seed 1` failed with `EIO reading .../src/farmbench/cli.ts` and `Input/output error` on the Bun binary. No result was fabricated.
- **Effect:** findings are source- and artifact-verified; runtime metered revenue is unprobed in this run.
- **Fix:** re-run the fixed-seed and a new energy driver on stable local storage with a pinned Bun path after F-01 lands.

## Resolved since v1

- **Seed-1 conversion unaffordable (v1 F-01):** staged conversion via `acres`/`ENERGY_MIN_STAGE_ACRES = 1` (`src/farmbench/engine/diversified-enterprises.ts:260-261,156-195`) and reachability through `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:346-477`); affordability diagnostics at `diversified-enterprises.ts:539-552`.
- **Caller-supplied settlement seed (v1 F-02):** the tool no longer reads a `seed` arg; it uses `energyWeatherSeedForState(state)` (`src/farmbench/tools/registry/diversification.ts:126`) — but the run seed is never published (F-01 above).
- **Docs flat-contract / wind-flat seam (v1 F-03, F-04):** wind now uses `windResourceMultiplier(windSeasonMeanMs(...))` from seeded daily wind (`diversification.ts:143-152`; `diversified-enterprises.ts:135-154,729-732`) — docs remain stale (F-03).
- **Decommission book-only (v1 F-05):** `retire_enterprise target='energy'` pays cash (`src/farmbench/tools/registry/diversification.ts:445-468`) — ordinary end-of-life remains book-only (F-05).

## Recommended fix order

1. **F-01** — thread the run seed into `runConfig.weatherSeed` so metered revenue is reproducible and matches observed weather.
2. **F-02, F-04** — add a fixed-seed energy driver and remove silent partial-year metering, so cash/kWh/NAV are evidenced and timing is explainable.
3. **F-03** — align the design docs with the metered seam and export tools.
4. **F-05, F-06** — make decommission a real cash obligation (or document book-only) and surface the energy lever in observation.
5. **F-07, F-08, F-09** — add settlement reconciliation/standing policy and re-run probes when the mount permits.
