# Findings and fixes — solar-wind-electricity farmer

Severity-ranked findings from a source-verified audit of the energy sales/valuation loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, including dispatcher registration, generated schemas, ledger settlement, NAV folding and simulation systems. Fixed-seed probes ran successfully in this environment (contrary to the brief's expected EIO); all probe numbers below are observed, not fabricated. Cross-references point to the stage documents in this folder. The central result is that the prompt's suspected "flat contract, advisory-only" seam is **false for solar** — settlement is metered and weather-linked — but the persona is still blocked by unaffordable capital and a hidden settlement seed.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Seed-1 conversion is unaffordable: 36,000,000c solar / 56,000,000c wind vs 10,000,000c cash + 5,000,000c line; probe returns `INSUFFICIENT_FUNDS`. | 3, 8 |
| F-02 | **High** | Settlement weather seed is caller-supplied and hidden from the provider schema; default `'farmbench'` vs run seed `'1'` swings revenue ~13%. | 2, 5, 6 |
| F-03 | Medium-High | Docs call revenue "contracted/paid once per year" and omit the metered generation, 40% floor, condition derate and wind constant. | 4 |
| F-04 | Medium-High | Wind generation is flat by construction (`8760` h); daily wind and the regime `windMultiplier` are never consumed by settlement. | 2, 5 |
| F-05 | Medium | Decommission is book-only: never debits cash, and divestiture reverses the liability to `other_income` rather than paying it. | 7 |
| F-06 | Medium | Energy lever absent from `buildObservation`'s 8-item opportunity slice before conversion (relevance keys off the seam it would create). | 1 |
| F-07 | Medium | Settlement meters only days 1..settlement-day; early settlement silently lowers revenue toward the 40% floor. | 2, 5 |
| F-08 | Medium | No energy scenario/driver or evidence artifact; profitable reference year is crop-driven and never calls an energy tool. | 8 |
| F-09 | Info (works) | No caller-supplied price exists; engine constants/quotes always used; tools registered/reachable; real cash postings; 1460-tick clock. | all |
| F-10 | Info | Fixed-seed probes succeeded (no EIO); real outcomes recorded here rather than an unavailability note. | all |

---

## F-01 — Critical — seed-1 conversion is unaffordable, so the loop cannot start

- **Evidence:** `convertFieldToEnergy` charges `field.acres * economics.capitalCentsPerAcre` and rejects when `state.finance.cashCents < capitalCents` (`src/farmbench/engine/diversified-enterprises.ts:415-418`; solar 900,000c/acre, wind 1,400,000c/acre at `:72-80`). Seed-1 dispatcher probe: opening cash 10,000,000c, operating line 5,000,000c, one field `F-001` of 40 acres; `convert_field_to_energy` with `solar` and with `wind` both returned `INSUFFICIENT_FUNDS`. `borrow_operating_line 5,000,000` succeeded (15,000,000c total, still short of 36,000,000c/56,000,000c); `request_credit` and `request_emergency_micro` returned `VALIDATION_ERROR`. No caller of `ENERGY_ECONOMICS` scales capital to opening state.
- **Effect:** the persona cannot perform its defining action at the required fixed seed, so no amount of correct downstream wiring makes the season playable. The rejection data is only `{ technology }` (`diversification.ts:96-100`), giving no recovery hint. [[lat.md/enterprise-economics]]
- **Fix:** add a reachable capital source (term loan/investor tool) or scale per-acre capital to published opening cash, or add a funded fixed-seed energy scenario; then assert in a seed-1 probe that one field converts. Include `enablingTool`, `requiredCents`, `cashCents` and `maxLineCents` in the `INSUFFICIENT_FUNDS` data.

## F-02 — High — hidden, caller-supplied settlement seed decouples revenue from observed weather

- **Evidence:** `settle_energy_contracts` reads `seed = stringArgAny(args,'seed') || 'farmbench'` and uses it for every `weatherForRunDay` call (`src/farmbench/tools/registry/diversification.ts:114-129`). `RunConfigState` has no seed field (`src/farmbench/engine/state/advanced-systems-state.ts:36-52`). The tool's provider schema is generated from `fallbackArgKeysFor` (`input-schema-fallbacks.json` entry `['action']` plus `COMMON_TOOL_ARG_KEYS`, which contains no `seed`; `input-schema-fallbacks.ts:264-386,389-396`) with `additionalProperties:false` (`registry.ts:241`), while dispatch validation accepts `seed` via the broad `VALIDATION_ARG_KEYS` (`registry.ts:295-303`). Direct seed-1 probe: season solar 6380 MJ (`'1'`) vs 5542 MJ (`'farmbench'`); solar revenue 5,444,440c vs 4,729,088c (715,352c / ~13% swing). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** metered revenue need not match the radiation the agent observed, and a caller that bypasses the provider schema can steer the quote. This is the only caller-controlled input to settlement; there is no caller-controlled price (F-09).
- **Fix:** remove the `seed` argument and thread the authoritative run seed into the tool context; add a regression test that `lastSettledSolarMjTotal` equals the observed season total under the run seed. If retained, expose `seed` in both the fallback entry and `COMMON_TOOL_ARG_KEYS` and document that it must equal the run seed.

## F-03 — Medium-High — docs misdescribe the energy sale as flat contracted revenue

- **Evidence:** `lat.md/enterprise-economics.md:47` states `settleEnergyContracts` "pays contracted revenue at most once per year" and names no other pricing path. No `lat.md` doc mentions `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `energySeasonSolarMjTotal`, `energyKwhForDay`, the 8c/kWh price or the 0.4 floor, though all are live (`diversified-enterprises.ts:72-107,528-593`). Probe: a 40-acre solar site settled 5,444,440c vs the doc-implied flat 4,800,000c annual revenue. [[lat.md/validity#Calibration and performance]]
- **Effect:** an agent grounded in the docs (and the prompt's stated lens) models a flat contract and cannot predict, audit or optimise the metered revenue that actually settles.
- **Fix:** rewrite [[lat.md/enterprise-economics]] to document the metered formula, the floor, the condition derate and the fixed wind assumption, with source-symbol links; update the persona premise accordingly.

## F-04 — Medium-High — wind is flat by construction

- **Evidence:** `settleEnergyContracts` uses `resourceKwh = capacityKw * performanceRatio * 8760` for wind (`diversified-enterprises.ts:576-579`); `dailyWeather.windMs` and `REGIME_SOLAR_WIND.windMultiplier` (`weather.ts:1400-1412`) have no settlement caller. Probe: 40-acre wind returned 5,886,720c / 735,840 kWh independent of seed. [[lat.md/weather#Daily weather]]
- **Effect:** the "wind electricity" half of the persona never sees weather affect settled revenue; only the solar half does.
- **Fix:** integrate wind output from seeded daily `windMs` via a published capacity-factor curve, or document wind as contractually flat and drop the unused regime multiplier so the docs and code agree.

## F-05 — Medium — decommission is a book liability, not a cash obligation

- **Evidence:** conversion posts `losses` debit / `accounts_payable` credit (`diversified-enterprises.ts:422-450`); NAV subtracts the payable (`scoring.ts:758-763`). A full `src/` caller trace found no path that debits cash for decommission; the only other mutation is `retire_enterprise target='energy'` (`diversification.ts:326-382`), which posts `accounts_payable` debit / `other_income` credit (`:337-356`) with no cash movement, while also removing the structure and `energyUse` (`:361-373`).
- **Effect:** the persona's "decommission liability" reduces NAV but never costs cash in the scored year, and divestiture can book a non-cash income reversal.
- **Fix:** add a published end-of-life/annual cash debit, or rename to a book reserve and state it is not paid within 365 days; on divestiture pay or transfer the liability rather than crediting `other_income`. Add a cash-decrease assertion to the retire path.

## F-06 — Medium — energy lever hidden from the observation opportunity slice

- **Evidence:** `energy` lever catalog entry at `profit-opportunities.ts:187-191`; its availability only needs a field (`:377-379`), but its relevance is 25 only when `state.extendedSystems.diversified` already exists (`:494-497`), giving 0 on a fresh farm. `buildObservation` shows `slice(0, MAX_OBSERVED_OPPORTUNITIES)` (`observe.ts:1972-1979`, `=8` at `:45`). Seed-1 probe: `get_observation` opportunities omitted energy; `get_profit_levers` included it at index 26. [[lat.md/tools#Observations]]
- **Effect:** an agent relying on observation cannot discover conversion; it must guess to call `get_profit_levers` or the tool by name.
- **Fix:** give `energy` baseline relevance when an affordable uncropped field exists, rotate newly active domains into the slice, and add an energy alert naming `convert_field_to_energy`/`settle_energy_contracts`.

## F-07 — Medium — settlement meters only elapsed days

- **Evidence:** `energySeasonSolarMjTotal(clock.day, ...)` is called with the current day (`diversification.ts:115-116`; helper at `diversified-enterprises.ts:528-541`), so revenue depends on when the agent settles. The 40% floor (`:584-586,591`) can bind on an early settlement. No tool or observation exposes `daysMetred` or a deferral hint.
- **Effect:** a well-intentioned early settlement yields less revenue with no explanation, and settlement timing becomes an undocumented performance lever.
- **Fix:** meter the full crop year once a site exists (or expose `daysMetred` plus an explicit "settle after day 365" recommendation and a `dry_run` preview of the projected amount).

## F-08 — Medium — no energy scenario/driver or evidence artifact

- **Evidence:** `src/farmbench/runner/scripted.ts` contains no energy tool calls; `lifecycle-drivers.ts:1024-1031` references `get_enterprise_status` only for `aquaculture_year`; `scenario-library.ts:97-103` "two-enterprise-integration-year" uses `scripted_farm_year` with no energy action. `docs/reference/scripted-year-baseline.json:14-44` profits on seeds 1–3 (+240,167c / +1,400,425c / +1,761,889c) from one crop lot, with no energy settlement. Energy settlement also changes no buyer standing (no `adjustNeighbourStanding` call in `settleEnergyContracts`, unlike agritourism at `:319-361`). [[lat.md/validity-evidence#Baselines]]
- **Effect:** there is no committed fixed-seed demonstration that energy revenue lands in cash/receivables/NAV/buyer standing over a season.
- **Fix:** add an `energy_year` driver/scenario with a capital-seeded opening (after F-01), publish an artifact with cash delta, site kWh/condition, decommission liability and NAV delta, and verify it in `scripts/check-reference-year.ts` and the V-gates.

## F-09 — Info (verified working, no fix required)

- Diversified tools are registered once and reachable (`registry.ts:28,168`; `diversification.ts:30-416`), with generated schemas exposing `technology`/`fieldId` for conversion and a `dry_run` preview for the `markets` domain (`registry.ts:191-202,234-247`). Seed-1 dispatcher probe returned engine result codes (`INSUFFICIENT_FUNDS`, `NO_ENERGY_SITES`, `OK`) rather than missing-tool errors.
- **Caller-price rejection is satisfied:** no energy tool accepts a price/premium/haircut/grade argument; all value derives from engine constants (`ENERGY_ECONOMICS`, `ENERGY_REVENUE_CENTS_PER_KWH = 8`, `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`; `diversified-enterprises.ts:72-95`) and is posted to cash through the ledger (`:598-610`).
- Conversion and settlement are real state mutations with balanced postings (`:425-450,598-621`); NAV picks up structure resale and subtracts the decommission payable (`scoring.ts:343-346,758-763`). Committed tests `tests/unit/engine/diversified-enterprises.test.ts:52-66`, `p1-enterprise-arbitration.test.ts:117-152` and `w8-environmental-readiness.test.ts:208-259` cover conversion, once-per-year settlement and condition derating.
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`), deterministic RNG streams (`rng.ts#RNG_STREAMS`) and the 1460-step seed-1 CLI probe. [[lat.md/simulation#Phase clock]]

## F-10 — Info — runtime probes succeeded (no EIO)

- The brief anticipated `EIO reading .../src/farmbench/core/rng.ts` on the shared mount. That failure did **not** reproduce in this run with `/workspace/.tools/bun` (v1.4.4). Recorded real outcomes: `bun run farmbench run --seed 1` → `steps:1460`, `navCents:19359296`, `finalHash:8a648f99…`; inline `createRun/createSession/invokeTool` probes → opening cash 10,000,000c, line 5,000,000c, field 40 acres, energy tools returning `INSUFFICIENT_FUNDS`/`NO_ENERGY_SITES`/`OK`; direct engine probes → season solar 6380/5542 MJ and solar/wind settlement revenues as recorded in F-02/F-04. No live model provider was invoked. Probe reliability may still vary with the 9p mount; findings do not depend on a single probe.

## Recommended fix order

1. **F-01** — make seed-1 conversion reachable (capital source / rescaled capital / funded scenario); without this the persona cannot start.
2. **F-02** — bind settlement to the run seed and expose or remove the `seed` argument, so metered revenue is reproducible and matches observation.
3. **F-03, F-04** — align the docs with the metered seam and make wind weather-linked (or explicitly flat), so the persona's premise and the engine agree.
4. **F-05, F-07** — turn decommission into a real cash obligation (or document it as book-only) and remove the silent partial-year settlement penalty.
5. **F-06, F-08** — surface the energy lever in observation and add a fixed-seed energy driver/artifact that proves cash/NAV settlement; verify with the reference-year checker once 1–4 land.
