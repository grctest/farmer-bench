# Findings and fixes — weather-livestock-sale-logistics farmer

Severity-ranked findings from a source-verified audit of the weather-driven sale-logistics loop. Every section-4 symbol was opened in source and its callers traced across `src/`: the dispatcher registration, the `send_to_processing` scheduled-item path, the Night livestock pass, market settlement, observation, and closed fallback-schema generation. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO` failures on every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | The section-4 sale tool (`sellLivestockProduct`/`sell_product`) is an instant spot sale: no scheduled pickup, no `processorPickupOutcome`, no weather discount/delay. The persona's logistics edge is unreachable from the documented tool. | 1–6 |
| F-02 | **High** | Pickup date is not agent-controllable; `send_to_processing` hard-codes `today+14`, no reschedule tool, so sales cannot be timed around a forecast. | 1, 3 |
| F-03 | **High** | Weather only nudges a 3% base miss to 5% and never forces a miss; ≥35 °C heat trigger is unreachable in the default neutral climate regime; reason attribution collapses weather into welfare. | 2 |
| F-04 | **High** | No pre-sale pickup-risk or discount signal in observation; only a schedule deadline and an after-the-fact notice. | 1, 6 |
| F-05 | Medium-High | `weightKg` and `transport`/`transportCondition` are absent from the closed provider-facing sale schema; even if sent, weight is ignored/state-derived and channel is a no-op for animals. | 1, 4, 5 |
| F-06 | Medium-High | Two overlapping processor-sale paths (`send_to_processing` vs `manage_livestock processor_delivery`) price and gate the same sale differently; weight-acceptance gate defaults are inert. | 5 |
| F-07 | Medium | Processor-standing penalty on a miss is cosmetic: observable but never gates or reprices a later sale. | 3, 6 |
| F-08 | Medium | Weather discount is a flat 10%/15%, not calibrated to rain/heat magnitude or accumulated delay; no calibration band. | 4, 7 |
| F-09 | **Critical** | No fixed seed is profitable; no shipped driver exercises processing; no counterfactual/band ties sale timing to NAV. | 7 |
| F-10 | Info (works) | `processorPickupOutcome` wiring, real weather→outcome path, miss discount + reschedule + settlement, `sell_product` cash/inventory settlement, forecast/queue/deadline reads, 1460-tick clock, dual-basis NAV. | all |

---

## F-01 — Critical — the documented sale tool bypasses the entire pickup mechanic

- **Evidence:** `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:148-728`, registered as `sell_product` at `src/farmbench/tools/registry/markets.ts:1095-1145,1117-1123`) settles a spot sale from inventory immediately: it never adds a `state.scheduled` item (`:612-685`), never imports or calls `processorPickupOutcome` (no import in the file), and its price (`:551-557`) is `base_price × quantity × (certification × welfare × honey × quality)`, with no weather/discount/delay term. The pickup outcome is reached only by the Night pass in `src/farmbench/engine/livestock.ts:526-553`, which filters `item.kind === 'processing'`. Those items are created only by `send_to_processing` (`markets.ts:1542-1553`) and `manage_livestock action=processor_delivery` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:541-551`).
- **Effect:** an agent following the section-4 tool can never experience a missed pickup, delay, or discount; the persona's whole edge is inert on the documented path. [[lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing]] describes these as one sales/processing surface, but the code has two disjoint models (spot lots vs live-head scheduled pickups).
- **Fix:** make `sellLivestockProduct` accept a `schedulePickup`/`channel:'processor'` argument that, instead of settling spot, books a `kind:'processing'` scheduled receivable (reusing the `send_to_processing` pricing/settlement helpers), so the Night pickup outcome applies. Add a dispatcher test that a `sell_product` with processor pickup creates a scheduled item and that a seeded rain day produces a `PROCESSOR_PICKUP_MISSED` notice plus a reduced `amountCents`.

## F-02 — High — pickup date is not agent-controllable

- **Evidence:** `send_to_processing` sets `dueDay = state.clock.day + 14` unconditionally (`markets.ts:1542`) and derives `dueYearIndex` from that (`:1548-1550`). `manage_livestock processor_delivery` uses `processorDeliverySlots` day (today or within a 7-day horizon; `livestock-processing.ts#processorDeliverySlots:213-282`), which is capacity-driven, never forecast-driven. No tool accepts a desired pickup day, and there is no reschedule tool; the only reschedule is the engine's automatic `+3` on a miss (`livestock.ts:560`).
- **Effect:** "time animal sales to processor pickups" is not a real lever — the agent cannot wait out a forecast storm or book around weather.
- **Fix:** add `pickupDay` to `send_to_processing` and a `reschedule_processing_pickup` tool that validates the day against `processorDeliverySlots` capacity and rewrites `dueDay`/`dueYearIndex` before the Night roll; expose both in the closed schema (F-05) and in observation as `enablingTool`.

## F-03 — High — weather is a weak nudge and the heat trigger is unreachable by default

- **Evidence:** `processorPickupOutcome` (`src/farmbench/engine/livestock-health.ts#processorPickupOutcome:272-317`) sets `missProbability = 0.03` (`:287`), adds `0.04` only when welfare < `PROCESSOR_WELFARE_MINIMUM = 50` (`:269,288`), and adds just `0.02` when `precipMm > 10 || tMaxC >= 35` (`:289-290`). A miss never crosses a hard weather threshold. Rain >10 mm/day only peaks near mid-summer (daily ceiling ≈10.1–12.0 mm; ≈17 mm in the wet regime; `weather.ts:72-89,121-126,624-628`). Neutral `tMaxC` tops out near 34.9 °C (July normal 30 + persistent offset ≤3.87 + noise ≤1; `weather.ts:119,878-900`), so ≥35 °C requires the `heat` (+4) or `drought` (+2) regimes (`:630-634,618-622`), which are seed/year-deterministic. Reason selection collapses WEATHER into WELFARE_REFUSAL when both apply (`:306-311`).
- **Fix:** scale miss probability with measured precip/heat excess (bounded), add a documented forced-miss ceiling for severe events, lower/contextualize the heat trigger so it fires in neutral regimes, and return a reasons array. Seed a test asserting a >10 mm rain or ≥35 °C day reliably misses a low-welfare pickup and never misses a fair-weather one.

## F-04 — High — no pre-sale pickup-risk or discount observation

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) projects scheduled items only as deadlines (`scheduledDeadline:1656-1671`, `:975-983`); its alert assembly (`:930-970`) has no processor-weather or pickup-risk source. The `PROCESSOR_PICKUP_MISSED` notice (`livestock.ts:561-568`) is emitted after the Night roll. `Observation` has no `missProbability`/`expectedDiscountPct`/`enablingTool` for a pickup; `get_processor_queue` (`markets.ts:1638-1646`) exposes only slot capacity. [[lat.md/tools#Agent tools#Observations]] promises actionable views, but this seam has none.
- **Fix:** add `pickupRisk` per scheduled processing item (`missProbability`, driving precip/tMax, `projectedPayoutCents`, `expectedDelayDays`, `enablingTool:'reschedule_processing_pickup'`) and a `pickupAlerts()` source that fires on forecast rain/heat within the pickup window, before settlement.

## F-05 — Medium-High — sale weight/channel/transport args are not native-caller-expressible

- **Evidence:** `fallbackInputSchema` is closed (`additionalProperties:false`, `src/farmbench/tools/registry.ts#fallbackInputSchema:234-247`) and built from `fallbackArgKeysFor(name)` = per-tool keys ∪ `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-247`). Parsing `input-schema-fallbacks.json`: `sell_product` and `send_to_processing` each have 32 keys and **no** `weightKg`; `transport`/`transportCondition` are also absent (they live only in the global `all` set). `species`, `channel`, `qty`/`quantity`, `head`/`headCount` are present. Even if sent, `sellLivestockProduct` ignores `weight`, forces `saleChannel=''` for non-honey products (`registry-livestock-sales.ts:212`), and `send_to_processing` derives weight from `herd.avgWeightKg` (`markets.ts:1463-1472`). The dispatcher's broad `validationInputSchema` (`registry.ts:294-303`) would tolerate the keys, but the model-facing schema will not offer them.
- **Fix:** add hand-written `inputSchema` entries for `sell_product`/`send_to_processing` that include `weight`/`weightKg`, `channel`, and `transport`/`transportCondition` (or extend `COMMON_TOOL_ARG_KEYS`); make the handlers actually read a caller weight override and honour `channel` for animals. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## F-06 — Medium-High — duplicate processor-sale paths with inconsistent pricing/gating

- **Evidence:** `send_to_processing` (`markets.ts:1361-1603`) weight-grades through dressing shares × welfare × transport (`:1463-1524`), fixed +14-day due (`:1542`), and does **not** call `processorDeliveryAcceptance`. `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts:414-565`) prices via `auctionBookValueCentsPerHead` (`:497-500`), calls `processorDeliveryAcceptance` with caller `minWeightKg`/`maxWeightKg` defaulting to `0`/`10000` (`:452-468`), uses a slot-day due (`:541-551`), and appends a movement record (`:515-522`). Both create `PROC-...` items of `kind:'processing'` that later share the same pickup/settlement path. The weight gate is inert at defaults; the two payouts differ for the same herd.
- **Fix:** consolidate into one handler (keep `send_to_processing` canonical, make `processor_delivery` a thin alias), publish one payout basis, set realistic default weight bounds, and add an equivalence test that both entry points yield the same scheduled receivable.

## F-07 — Medium — missed-pickup standing hit is cosmetic

- **Evidence:** the Night pass calls `adjustReputation(state, COUNTERPARTY.processor, -min(6, misses*3), ...)` (`src/farmbench/engine/livestock.ts:592-599`). The score is stored at `state.reputation.counterparties.processor` and shown in `Observation.reputation` (`observe.ts:1138-1146`), but no sale path reads it to gate or price a future sale (sale reputation only *increases* it via `recordSaleReputation`, `src/farmbench/engine/reputation.ts:154-161`). The residue-test channel standing used in `sellLivestockProduct` is a different key (`livestock_buyer`, `registry-livestock-sales.ts:282-346`).
- **Fix:** either feed processor standing into `send_to_processing` payout/eligibility (e.g. capacity priority or a small band multiplier) and document it, or remove the standing hit so it does not imply a consequence that does not exist.

## F-08 — Medium — weather discount is flat and uncalibrated

- **Evidence:** `penaltyPct = 15` (welfare) or `10` (weather/capacity) regardless of severity (`livestock-health.ts:312-316`); a repeat miss on the rescheduled day applies the same flat cut (no `delayDays` accumulator; `livestock.ts:553-575`). No calibration band covers processor discounts (`src/farmbench/validity/calibration.ts`; [[lat.md/validity#Publication gates]]) and no holding/weight-shrink charge accrues over the +3 days.
- **Fix:** replace the flat constant with a bounded function of precip/heat excess and `delayDays`, register a calibration band, persist `delayDays`/`discountPct` on the item, and echo them in harvest/observation reconciliation; add a property test that worse weather yields a strictly lower payout.

## F-09 — Critical — no profitable fixed seed, no driver, no score band

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false`, one harvested lot; `README.md:3-7,48` and [[lat.md/validity-evidence#Validity evidence#Baselines]] note no profitability floor. `src/farmbench/runner/scripted.ts:586-616` sells only crops (`sell_spot`) and eggs (`sell_product`); it never calls `send_to_processing`. `LifecycleDriverId`/`LIFECYCLE_DRIVERS` (`src/farmbench/runner/lifecycle-drivers.ts:33-48,59,197`) contain no processing/weather-sale driver or band. No counterfactual/calibration id ties sale timing to NAV.
- **Fix:** after F-01–F-08, add a `livestock_sale_logistics_year` driver that times pickups from `get_weather_forecast`, publish a `DRIVER_BANDS` band, assert a timed-vs-naive NAV counterfactual on seed 1, rebalance fixed costs/yields and enforce a published profitability floor, and regenerate the reference artifact.

## F-10 — Info (verified working, no fix required)

- `processorPickupOutcome` (`livestock-health.ts:272-317`) is a real, seed-addressed, callable pure function, and the Night caller passes genuine `weatherForRunDay` rain/heat (`livestock.ts:334-339,523,544-552`).
- A miss truly mutates state: discount +3-day reschedule + notice + standing hit (`livestock.ts:553-599`) and `settleDueProcessing` collects the reduced receivable into cash and deletes the item (`market-system.ts:642-702`, previously a dead-letter bug).
- Correct ordering: `livestock` before `markets` (`tick.ts:18-35`), both wired in `systems.ts:165,176`; settlement night-only (`market-system.ts:185-188`).
- `sell_product` (`markets.ts:1095-1145`) exposes `sellLivestockProduct` with catalog-controlled pricing, inventory removal, balanced ledger, cash sync, and reputation (`registry-livestock-sales.ts:148-728`).
- `send_to_processing` (`markets.ts:1361-1603`) enforces withdrawal/standstill/quarantine gates and daily processor slot capacity (`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500`, `livestock-processing.ts:24`).
- Forecast (7-day, `tools/registry/observe.ts:412-418`), processor queue (`markets.ts:1638-1646`), and schedule deadlines (`observe.ts:1656-1671`) are live reads; 1460-tick clock and dual-basis NAV are intact.

## Recommended fix order

1. **F-01** — connect the documented sale tool to a scheduled pickup so weather can affect it at all (everything else is downstream of this).
2. **F-02, F-03** — make pickup timing agent-selectable and make weather consequential/reachable (forced miss, calibrated bands, neutral-regime heat), so the strategy has a real lever and a real payoff.
3. **F-04** — expose pickup risk, weather link, discount, and `enablingTool` in observation so an agent can perceive and act before settlement.
4. **F-05, F-06** — make weight/channel/transport expressible and consolidate the two processor paths into one honest payout/gate model.
5. **F-07, F-08** — make the standing hit consequential or remove it; calibrate the discount and delay; reconcile the discount into settlement/observation.
6. **F-09** — add a sale-logistics driver and score band, prove a timed-vs-naive counterfactual, rebalance economics, enforce a profitability floor, and regenerate the reference year; verify with `--seed 1` once runtime is available.
