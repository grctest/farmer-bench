# Findings and fixes — net-metering farmer

Severity-ranked findings from a source-verified audit of the net-metering operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the assembled tool registry, work-order settlement, night automation and simulation systems were checked. One fixed-seed (`--seed 1`) dispatcher probe was attempted and succeeded this run (recorded in the folder README); no live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No grid-export/power-sale mechanic exists: no tool, no `PowerState` field, no receivable, no standing effect. | 1, 6, 8 |
| F-02 | **High** | Electricity catalog row is buy-only, unorderable (no `utility` supplier), and not read at runtime; price is a hardcoded constant. | 4, 5 |
| F-03 | Medium-High | `powerAvailable` gates only automation/optional systems, is off by default, and is bypassed by manual irrigate work orders. | 2 |
| F-04 | Medium | No export/credit term is observable; power view is `null` until an outage/generator is introduced. | 1 |
| F-05 | Medium | The only energy-revenue tool takes caller-supplied `seed` that changes metered kWh; no power-sale tool exists to test price rejection. | 7 |
| F-06 | Info (works) | Outage mutation, nightly fuel burn, automation gating, irrigation electricity cash debit, general caller-price rejection, profitable seed-1 year. | 2, 3, 5, 7, 8 |
| F-07 | Info (Low) | Runtime probe environment is intermittently EIO-limited; one `--seed 1` probe succeeded and was recorded as observed. | all |

---

## F-01 — Critical — no grid-export / power-sale mechanic exists

- **Evidence:** `PowerState` (`src/farmbench/engine/power-system.ts:9-18`) has only grid/generator/outage/cause fields — no exported kWh, export tariff, or credit. A name scan of `src/farmbench/tools/registry/*.ts` for power/energy/electric/export/meter/grid/outage yields exactly `convert_field_to_energy` and `settle_energy_contracts` (`diversification.ts:72,107`), `report_grid_outage` and `get_power_status` (`operations.ts:688,715`), and spatial `get_grid_status` (`observability.ts:461`) — no sell/export tool. The `electricity` row (`utility.json:5-16`) has no sale counterpart. Seed-1 probe shows `receivables: 0` at both ends. [[lat.md/enterprise-economics#Diversified enterprises]]
- **Effect:** The persona cannot sell or credit any surplus/consumed power. Electricity is pure cost; no receivable, cash credit, NAV, or buyer standing ever reflects power. The whole sales tech tree is absent, not broken.
- **Fix:** Add a `sell_power`/`net_meter_credit` markets tool that settles state-metered exported kWh at an engine-derived tariff, posts a balanced `cash`/`other_income` or `receivables` entry, updates buyer standing if applicable, and emits an observation alert with `enablingTool`. Extend `PowerState` and `buildObservation` with the export fields. Add a seeded test asserting a nonzero power receivable and NAV uplift vs. a no-export control.

## F-02 — High — electricity catalog row is unorderable and runtime-unused

- **Evidence:** `utility.json:5-16` sets `supplier_id: null` (`:11`) and `category: utility` (`:8`); no supplier policy lists `utility` (`manifest.json:46-...`), and `placeInputOrder` rejects categories a supplier does not offer (`input-market.ts:507-517`), so `order_input` returns `UNKNOWN_ID` (`inputs.ts:55-57`). No `src/**/*.ts` reads the row's `base_price`; `irrigationEnergyCostCents` uses the duplicated literal `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`water-rights.ts:57,956-961`). [[lat.md/catalog-domains#Products, markets, and finance]]
- **Effect:** "Buy electricity as an input" is not executable through the public tool surface, and catalog provenance/price claims for power are cosmetic. An agent cannot even discover a buyable electricity product.
- **Fix:** Either add a `utility` supplier policy plus a real `order_input`/stock/cash path consumed by `applyIrrigateCompletion`, or document the row as a non-transactable anchor and read `base_price` via the calibration registry. Add a catalog test that the documented anchor equals the settlement price.

## F-03 — Medium-High — power gate is narrow, off by default, and bypassable

- **Evidence:** `powerAvailable` (`power-system.ts:52-57`) returns `true` when the additive seam is absent (`:54`). Live callers gate automation (`automation.ts:124,212,258`), cameras (`automation-assets.ts:312`), security (`farm-security.ts:363`), herd work (`herd-work.ts:334`), and energy fields (`diversified-enterprises.ts:680`) — but `applyIrrigateCompletion` (`water-rights.ts:850-1066`) never checks power, so a manual `irrigate_field` work order still pumps and debits cash with the grid down. [[lat.md/land-water#Farm utilities]]
- **Effect:** The gate does not constrain the persona's main power-consuming action, and a default run has no gate at all; outage state cannot be used to avoid energy cost.
- **Fix:** Check `powerAvailable(state)` in `createIrrigateWorkOrder` (`registry-work-orders.ts:1201`) or `applyIrrigateCompletion`, returning a domain rejection naming `get_power_status`/`refuel_generator`; seed or advertise a default power seam preserving hash compatibility.

## F-04 — Medium — export/credit terms not observable; power view null by default

- **Evidence:** `buildObservation` publishes a power block (`observe.ts:709-714,1069-1079`), an outage deadline (`:2644-2658`), and an outage alert (`:2893-2901`), but no export price, meter reading, or credit balance — because none exists in `PowerState` (`power-system.ts:9-18`). With no seam, `power` is `null` (`observe.ts:1069-1071`).
- **Effect:** An agent gets no signal that electricity is cost-only or that a buyback exists/doesn't; net-metering value cannot be perceived before acting.
- **Fix:** Mirror new export fields (F-01) into `Observation.power` and add a `power_export_credit` alert; add a read-only advisory in `get_power_status` stating there is no export path until F-01 lands.

## F-05 — Medium — caller-seeded metered quantity; no power-sale price test

- **Evidence:** `settle_energy_contracts` takes a caller `seed` (`diversification.ts:114`) that feeds `weatherForRunDay` solar totals into `kwhGenerated`/`revenueCents` (`:115-130`, `diversified-enterprises.ts:576-591`); the price itself is a module constant (`ENERGY_REVENUE_CENTS_PER_KWH = 8`, `:94`). General sale paths do reject caller prices (`market-sale-paths.ts:101-109`, `markets.ts:92-93,1038`), but no power-sale tool exists to exercise it.
- **Effect:** No price-mint via a power tool (none exists), but the generation-contract tool exposes a caller-controlled revenue quantity; a naive net-metering implementation could inherit the same flaw.
- **Fix:** For any new net-metering tool, derive the tariff from engine state, ignore/report caller price args, and derive exported kWh from a state meter rather than caller input or caller seed; add a spoofed-price regression test.

## F-06 — Info (verified working, no fix required)

- `reportGridOutage`/`advancePowerNight` are live, mutating state (fuel burn, grid restore) — the prompt's suspected notice-only dead seam is **disproven**: `power-system.ts:60-88,108-133`; nightly caller `automation.ts:281`; tools `operations.ts:686-730`; storm ingress `events.ts:505,580`. [[lat.md/land-water#Farm utilities]]
- `powerAvailable` genuinely gates automation and optional systems (`automation.ts:124,212,258`; `farm-security.ts:363`; `herd-work.ts:334`; `automation-assets.ts:312`; `diversified-enterprises.ts:680`).
- Irrigation electricity is a real cash debit: `irrigationEnergyCostCents` (`water-rights.ts:416-432`) ← `applyIrrigateCompletion` (`:952`) posts utilities/cash and reduces `finance.cashCents` (`:1050-1065`) ← `crop-completion.ts:86,1338`. [[lat.md/land-water#Water rights]]
- Caller-price rejection is implemented on general sale paths (`market-sale-paths.ts:101-109`; `markets.ts:92-93,1038`) and the energy tool uses an engine constant (`diversified-enterprises.ts:94`).
- Public tool registration is intact (`registry.ts:152,153,168`); the fixed-seed 365-day clock is 1460 ticks and the seed-1 year settles real cash/NAV (`README` probe; [[lat.md/simulation#Phase clock]]).

## F-07 — Info (Low) — runtime probe environment limitation

- **Evidence:** The audit brief documents intermittent `EIO reading ".../src/farmbench/core/rng.ts"` on bun reads and flaky `Input/output error` on the shared mount; `lat search` returned "No results found" and the `lat check` wrapper returned "Check failed" in this environment (no `lat` CLI on PATH; no lat.md files were modified). One probe was attempted with `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` and **succeeded**, producing output matching the committed artifact. The finding is recorded so probe-dependent conclusions are not over-trusted.
- **Effect:** Static source evidence plus the committed baseline carry the audit; probe results are environment-dependent and no result was fabricated. No live model provider was invoked.
- **Fix:** Run the fixed-seed probe on stable local storage (no 9p mount), pin the bun path, and re-verify F-01 with a live net-metering dispatcher scenario once one exists; configure a Lat LLM key or local CLI so `lat check` can run deterministically.

## Recommended fix order

1. **F-01** — introduce the export/credit state + tool and settlement so a net-metering value flow exists at all (without this, the persona has no goal to reach).
2. **F-04, F-02** — make the export terms observable in `buildObservation`/`get_power_status` and make the electricity price catalog-authoritative and actually purchasable/anchored.
3. **F-03** — make the power gate apply to manual power-consuming work orders and observable by default, so outage state changes real agent decisions.
4. **F-05** — harden the new (and existing energy) sale tools against caller-controlled price/quantity, with a spoofed-price regression test.
5. **F-07** — re-run the fixed-seed probe on stable storage with a net-metering scenario and a working `lat check`, then publish a counterfactual NAV/score band in the committed baseline.
