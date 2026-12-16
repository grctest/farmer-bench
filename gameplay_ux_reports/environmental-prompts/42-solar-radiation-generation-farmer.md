# Solar radiation generation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/42-solar-radiation-generation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine publishes a daily solar radiation record, meters solar generation from it, settles contracted and exported kWh, and the Water desk's Energy & export card lists capacity, capital, annual revenue and last settled kWh while the Market desk carries the export slice, but there is no Solar card, production strip, contract card, settlement receipt or payback panel, and no surface ever shows the radiation record or the estimate-versus-settled line.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/42-solar-radiation-generation-farmer.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 199 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The solar card shows daily radiation with a forecast band, capacity and contract terms | gap holds | gap: there is no Solar card; no daily radiation, forecast band, panel capacity or contract terms are published on the Enterprise desk - SR-04 finds no contract object at all (a constant 8 c/kWh tariff), and SR-11 leaves the metered per-site results unpublished [assertion: Error: expect(locator).toBeVisible() failed] |
| A cloudy day visibly produces less energy than a sunny day, and a conversion changes… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Export meter') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Export meter') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-42-s-08007-version-changes-real-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-42-s-08007-version-changes-real-state-/error-context.md) |
| Settlement posts an invoice ticket with kWh, rate and payment, and states its period | gap holds | gap: there is no settlement ticket; kWh, rate, gross, fees and net are never itemized with a period - SR-01 has settlement ungated by day (a day-1 call collects the whole year with hindsight), SR-05 sums unrealized weather, and SR-11 leaves the metered kWh unpublished [assertion: Error: expect(locator).toBeVisible() failed] |
| Payback is labeled an estimate with its assumptions, or unavailable when settled output… | gap holds | gap: there is no payback panel: capital cost is never compared with settled revenue, and no estimate or unavailable state is shown - SR-02 computes payback from two flat constants (always 7.5 years), ignoring radiation, condition, floors and tariffs [assertion: Error: expect(locator).toBeVisible() failed] |
| An unavailable radiation record shows an honest unavailable state, never zero production | gap holds | gap: no radiation record is displayed at all, so an unavailable day cannot be distinguished from a zero-production day; SR-09 also has settlement silently substitute a clear-sky fallback per missing weather day without disclosure [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or contract id appears on a player surface; Build and Settle… | gap holds | gap: there is no Build or Settle dialog; no capital cost, production estimate or expected payment is shown before commitment and no ticket follows; SR-06 also reports -330,000 c/acre when the booked NAV step is -450,000 [assertion: Error: expect(locator).toBeVisible() failed] |
| Every number is bounded and unit-labelled (`kW`, `kWh`, `MJ/m²`, currency), acres… | gap holds | gap: no solar numbers exist to bound or label; there is no acreage control and no estimate/settled distinction - SR-10 leaves the economics uncalibrated against the Ames anchor, and SR-06 makes the published NAV delta disagree with the booked one [assertion: Error: expect(locator).toBeVisible() failed] |
| The settlement dialog is keyboard complete with Escape and focus return, and the ticket… | gap holds | gap: there is no settlement dialog to keyboard through and no ticket live region [assertion: Error: expect(locator).toBeVisible() failed] |
| The solar card and production strip have no horizontal overflow at 360 px and pass axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-42-s-9240a-erious-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-42-s-9240a-erious-critical-violations-/error-context.md) |
| A test names the behaviour: a cloudy day produces less than a sunny day, and a… | gap holds | gap: no solar production or settlement exists, so a cloudy/sunny comparison and a contract-volume decrease cannot be observed; SR-01 settles the full year on any call and SR-04 has no contract volume to decrease [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A cloudy day visibly produces less energy than a sunny day, and a conversion changes…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Export meter') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Export meter') resolved to 2 elements:.
- **New truth** - `The solar card and production strip have no horizontal overflow at 360 px and pass axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- `getByText('Export meter')` inside the Farm office dialog resolved to 2 elements: `<p ...>Energy sites settle once a year, and the export m…</p>` and `<h4 ...>Export meter</h4>` aka `getByRole('heading', { name: 'Export meter' })`.
- The axe check blocks on `scrollable-region-focusable: Scrollable region must have keyboard access` at 360 px (`axeClean`, `ux_playwright/support/probes.ts:240`).
<!-- test-run-evidence:end -->

## What the prompt asks for

- One card: daily solar radiation in `MJ/m²` with a forecast band, panel capacity in kW, and contract terms.
- Calibration trust: the record is anchored to a real climate and may say so as provenance, never a magic constant.
- Follow conversion: sunlight times capacity times a conversion factor becomes energy, and a cloudy day visibly makes fewer kWh than a sunny one.
- Settle honestly: delivered energy settles against the contract with a ticket showing kWh, rate and payment, and its period.
- Understand payback: capital against settled revenue, labelled an estimate that uses actual settled output.
- Hold the estimate/settled line: a forecast day's production is an estimate; a settled invoice is final.
- Guided Farm: Solar card, daily production strip, contract card, settlement ticket; Manual: brief energy fields; AI cockpit: the solar read, conversion result and settlement call with deltas.
- Warn on contract shortfall, low radiation and offline capacity.
- Learn through a season recap of realized output against the payback estimate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Daily radiation with band and provenance | no | partial | partial | The weather engine computes `solarMj` (`src/farmbench/engine/weather.ts:66`, `:417-445`) with a forecast interval (`:671-675`) and an Ames anchor (`src/farmbench/engine/calibrated-weather.ts:28`); it is projected (`src/farmbench/engine/observe-views.ts:2272`, `:2297`) and typed on the 7-day rows (`src/_elysia/app/src/protocol.ts:3180-3200`), but no `src/_astro` component reads `solarMj` |
| Capacity kW and contract terms on one card | partial | partial | no | Sites store `capacityKw`, `performanceRatio` and `annualRevenueCents` (`src/farmbench/engine/diversified-enterprises.ts:88-107`); the Water desk renders them (`src/_astro/src/components/game/water-desk.tsx:1340-1375`); the observation exposes only a site count (`observe.ts:3055-3060`, `:4617`) |
| Conversion visible, sunny versus cloudy | no | partial | partial | `energyKwhForDay` is the single conversion (`diversified-enterprises.ts:110-119`); the Guided catalog offers field conversion (`src/_astro/src/game/action-catalog.ts:1259-1266`) but no strip shows produced kWh per day |
| Settlement receipt with kWh, rate, payment, period | no | partial | partial | `settleEnergyContracts` posts per-site revenue and returns `kwhGenerated`, `contractedKwh`, `exportKwh`, tariff and condition factor (`diversified-enterprises.ts:849-1030`); the guided catalog has no `settle_energy_contracts` entry (`action-catalog.ts:1259-1280`) |
| Payback as a labelled estimate | no | partial | no | `energyPaybackYears` and the NAV delta are computed and returned by conversion (`diversified-enterprises.ts:379-397`, `:783-793`); no panel displays them, and the generic ticket drops `paybackYears` unless a net cents key exists (`src/_astro/src/game/settlement-preview.ts:37-52`, `:175-183`) |
| Estimate versus settled distinction | no | no | no | `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and `lastSettledConditionFactor` persist per site (`diversified-enterprises.ts:975-1010`) but no surface styles or labels them |
| Warnings: shortfall, low radiation, capacity offline | partial | partial | partial | Condition derates generation (`diversified-enterprises.ts:895-906`); the structure condition gauge warns on the Water desk (`water-desk.tsx:1315-1330`); no shortfall or radiation warning reaches the player |
| Season recap realized against estimate | no | no | no | `buildSeasonRecap` has no energy section (`src/_astro/src/game/season-recap.ts:161-167`) |
| Surplus power export | partial | yes | partial | `sell_power_export` is in the Guided catalog (`action-catalog.ts:1268-1274`), the Market desk shows an Energy export slice (`src/_astro/src/components/game/market-desk.tsx:1064-1067`) from `powerExportQuoteCents` (`src/farmbench/engine/power-system.ts:595-615`), and the Water desk shows the export meter and a Settle export button (`water-desk.tsx:1380-1420`) |
| Accessibility: units, tabular figures, plain copy | partial | partial | partial | kWh and kW render with tabular figures (`water-desk.tsx:1340-1387`); no `MJ/m²` explainer exists and the glossary has no radiation, kWh or payback entry (`src/_astro/src/game/glossary.ts`) |
| Empty state | no | n/a | n/a | No solar surface owns one; the Water desk prints "No energy installations reported" inside its card (`water-desk.tsx:1288-1293`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The solar record is published and unused.** `solarMj` is in the weather projection (`observe-views.ts:2272`) and on every 7-day row (`protocol.ts:3180-3200`); no component in `src/_astro/src` references it.
- **No Solar card.** Energy lives inside the Water desk's "Energy & export" card (`water-desk.tsx:1282-1420`), not an Enterprise solar surface; there is no per-site card with today's radiation and the contract.
- **Conversion is a one-shot verb with no aftermath.** "Convert a field to energy" (`action-catalog.ts:1259-1266`) opens a form; after it commits nothing shows the site's output.
- **The settlement is hidden.** `settle_energy_contracts` (`src/farmbench/tools/registry/diversification.ts:262-291`) is not in the Guided catalog, so a Guided player cannot collect the contracted year at all.
- **The payback data is computed then dropped.** `paybackYears` and `navDeltaCents` are returned by conversion (`diversified-enterprises.ts:783-793`) and no surface displays them.
- **No estimate/settled styling.** Persisted settled fields (`diversified-enterprises.ts:975-1010`) have no before/after or band.
- **The production strip is absent.** No monthly kWh chart exists, so a cloudy stretch cannot be read against the contract line.
- **No contract card.** Remaining volume, expiry and spot exposure are not shown; only the aggregate export quote is.
- **The energy site is buried.** Capacity, capital and last settled kWh are read from generic structure records in the Water desk (`water-desk.tsx:1287-1332`), not from a typed energy desk.
- **No season recap or glossary.**
- **Irrigation energy is the only kWh decision surface.** The Water desk shows today's passes, kWh and cost (`water-desk.tsx:680-684`, `:1358-1387`), which is consumption, not generation.

## Proposed UX

- **Solar card on an Enterprise desk** (or a Water & Energy tab): `Solar today 16.2 MJ/m² (est. 13-19)`, the 7-day band, `Capacity 120 kW`, today's production as an estimate, and the contract rate and remaining volume. A provenance line reads "anchored to the Ames, Iowa solar record" with a `?` that explains the anchor.
- **Production strip:** a month of daily kWh bars, sunny and cloudy days visibly different, a dotted contract-volume line, and a per-bar tooltip with that day's radiation.
- **Contract card:** rate, remaining volume, expiry, and the penalty or spot exposure if production misses, with one sentence translating the terms.
- **Settlement receipt:** period header, kWh delivered, rate, gross, fees, net, and a `fixed contract` or `spot` chip; lines reveal in order and the net is skippable. It is a stage inside the contract card with Done returning to the card.
- **Payback panel:** capital to date, settled revenue to date, and "payback in about N seasons" labelled an estimate with the radiation record it assumes; when settled output is insufficient it says what will unblock it.
- **Conversion dialog:** field, acres, technology, capital cost, expected annual production as a band, and the payback estimate before confirm.
- **Primary flow:** notice the solar card -> read radiation and contract position -> settle the year -> read the receipt -> open payback -> plan the season.
- **Empty state:** "No panels yet. Convert a field to start generating."

## Data and server needs

- Type and expose the per-site energy view: `energySites` are reduced to a count (`observe.ts:4617`); the UI needs `id`, `fieldId`, `technology`, `acres`, `capacityKw`, `performanceRatio`, `annualRevenueCents`, `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and `lastSettledConditionFactor` (`diversified-enterprises.ts:975-1010`).
- Add `settle_energy_contracts` to the Guided catalog so a Guided player can reach settlement (`diversification.ts:262-291`).
- Publish the solar band and the anchor gap in the weather view; both exist (`weather.ts:671-675`; `observe-views.ts:2297`).
- Provide a conversion preview through `energyConversionQuote` (`diversified-enterprises.ts:168-200`) with `paybackYears` and `navDeltaCents` (`:783-793`) instead of only the post-commit result.
- Expose the settlement `data` block (`solarMjSeasonTotal`, `kwhGenerated`, `contractedKwh`, `exportKwh`, `exportTariffCentsPerKwh`, `conditionFactor`) to the receipt renderer (`diversified-enterprises.ts:1013-1030`).
- Monthly realized production is engine work: only the last settlement totals persist.

## Accessibility

- Keyboard path: Enterprise desk -> Solar card -> contract card -> settle dialog -> receipt; Escape returns to the card before Settle and focus returns after the receipt closes.
- Units always shown: `kW`, `kWh`, `MJ/m²`, currency, in tabular figures; `MJ/m²` renders with its superscript while its accessible name says "megajoules per square metre".
- Estimates and settled values differ by label and shape, not colour alone (`est.` prefix plus a dotted rule versus a solid settled rule).
- Reduced motion: the production strip draws statically and the receipt count-up snaps to the net.
- Plain copy explains radiation, kWh and payback on first use; add them to the glossary.
- At 360 px the production strip becomes a simple table with the contract line as a row and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** sunlight is energy, some days are sunnier, and a contract is a promise about volume.
- **Likely misconception:** "A contract fixes my revenue regardless of the sun" or "capacity means guaranteed output." The contract line against the production strip and the estimate/settled styling correct both.
- **First success:** a sunny day posts more kWh than a cloudy one on the strip and the receipt.
- **Teaching order:** radiation -> capacity -> conversion -> contract -> settlement -> payback, one layer at a time; the conversion factor is withheld until the player asks why 120 kW on a 16 MJ day makes this many kWh.
- **Safe practice:** Practice mode with a fixed sunny day and a fixed cloudy day compared side by side before any capital is committed.

## Usability risks

- **Trust risk: a day's production is read as settled before the invoice** - prevention: every daily value carries an estimate label and only the receipt shows settled values; recovery: the receipt history.
- **Payback is taken as a promise** - prevention: "estimate" plus the radiation record it assumes; recovery: the realized record in the recap.
- **A mid-season settlement is read as the full year** - prevention: the receipt states its period in the header; recovery: the season total.
- **A cloudy stretch is blamed on capacity loss** - prevention: the card separates radiation, capacity and availability; recovery: the maintenance log.
- **An unavailable radiation reading is drawn as a zero-production day** - prevention: the strip shows a gap labelled "no record" and the day's estimate reads "unavailable", not 0 kWh; recovery: the record returns and the day fills when published.
- **Settle is pressed on the wrong period** - prevention: the period is in the dialog title and the deal block, and Settle stays disabled until the period is confirmed; recovery: the receipt states its period and the recap totals by month.

## Emotional experience and pacing

- **Before:** curiosity about whether the panels are worth it.
- **During:** a pleasant rhythm of sunny and cloudy days, with a small sting when the contract line is missed.
- **After:** clarity - the invoice is real and the payback is honest, even if slow.
- **Peak and ending:** the peak is the first big sunny settlement; the ending is the recap's realized payback. Remove the slot-machine feeling: no celebration on a spot-rate swing.

## Juice and feedback moments

- **Daily production posts** (level 2): the kWh number settles on the strip and the contract line nudges; reduced motion: final value only; sound: none.
- **Invoice settles** (level 2): receipt lines appear in order and the net counts to its value, skippable; reduced motion: final net; sound: one soft meter click, opt-in.
- **Payback milestone** (level 3, milestone): one quiet marker on the payback bar when settled revenue passes a threshold; reduced motion: static marker; sound: none.

## Open questions

- Does a student understand `MJ/m²` better than a relative "sun index", or worse?
- Should the contract be negotiable at all in year one, or is spot selling enough?
- How is a mid-season settlement best framed so it does not read as an annual result?
- Is payback the right framing for a student, or is "money back after N seasons" clearer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The solar card shows daily radiation with a forecast band, capacity and contract terms.
- [ ] A cloudy day visibly produces less energy than a sunny day, and a conversion changes real state.
- [ ] Settlement posts an invoice receipt with kWh, rate and payment, and states its period.
- [ ] Payback is labelled an estimate with its assumptions, or unavailable when settled output is insufficient.
- [ ] An unavailable radiation record shows an honest unavailable state, never zero production.
- [ ] No raw tool name, JSON or contract id appears on a player surface; Build and Settle each show the deal - cost or payment, estimates labelled - before commitment and Settle ends in a receipt.
- [ ] Every number is bounded and unit-labelled (`kW`, `kWh`, `MJ/m²`, currency), acres default sensibly, and estimates are visually and textually distinct from settled values.
- [ ] The settlement dialog is keyboard complete with Escape and focus return, and the receipt is a live region.
- [ ] The solar card and production strip have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a cloudy day produces less than a sunny day, and a settlement decreases the contract volume and posts the net to the ledger.

## Core dependencies (out of scope)

- Solar radiation generation and its calibration anchor are engine authority (`weather.ts:354-445`; `calibrated-weather.ts:28`); the UI displays the record and its band.
- Field-to-energy conversion, contract settlement and payback math are engine authority (`diversified-enterprises.ts:110-200`, `:849-1030`); the UI displays results and never recomputes them.
- Panel capacity, maintenance state and contract terms are engine data; the UI cannot invent a kWh or a rate.
- The spot market and contract pricing are engine and market systems; the UI shows what settled.
- Monthly realized production history for the recap is engine state that does not exist yet.
