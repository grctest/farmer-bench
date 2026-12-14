# Solar radiation generation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/42-solar-radiation-generation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine meters solar generation from the daily radiation record, settles contracted and exported kWh, and prices payback and NAV, and the Guided catalog offers field conversion and surplus export, but there is no Solar card, production strip, contract card, energy settlement ticket or payback panel, and the solar record itself is never shown in the UI.

## What the prompt asks for

- One card with daily solar radiation in `MJ/m²` and a forecast band, panel capacity in kW, and the contract terms.
- Calibration trust: the sun record is anchored to a real climate and may say so as provenance, never a magic constant.
- Follow conversion: sunlight times capacity times a conversion factor becomes energy, and a cloudy day visibly makes fewer kWh.
- Settle honestly: delivered energy settles against the contract, with a ticket showing kWh, rate and payment.
- Payback: capital against settled revenue, labelled an estimate built on actual settled output.
- Hold the estimate/settled line: a forecast day's production is an estimate; a settled invoice is final.
- Guided Farm: Solar card, production strip, contract card, settlement ticket; Manual: brief energy fields; AI cockpit: the solar read, conversion result and settlement call with deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Daily radiation with band and provenance | no | partial | partial | The weather engine computes `solarMj` with a forecast interval (`src/farmbench/engine/weather.ts:66, 188, 417-445`) and projects it into the weather view (`src/farmbench/engine/observe-views.ts:1802, 1827`; `src/_elysia/app/src/protocol.ts:1160`), but no `_astro` component reads `solarMj` |
| Capacity kW and contract terms on one card | no | partial | no | Sites store `capacityKw`, `performanceRatio`, `annualRevenueCents` (`src/farmbench/engine/diversified-enterprises.ts:639-712`); only a count reaches the UI (`src/farmbench/engine/observe.ts:3891`) |
| Conversion visible, sunny vs cloudy | no | partial | partial | `energyKwhForDay` is the single conversion (`diversified-enterprises.ts:110-119`); a conversion action exists in Guided (`src/_astro/src/game/action-catalog.ts:843-847`) but no strip shows produced kWh per day |
| Settlement ticket with kWh, rate, payment, period | no | partial | partial | `settleEnergyContracts` posts per-site revenue and returns `kwhGenerated`, `contractedKwh`, `exportKwh`, tariff and condition factor (`diversified-enterprises.ts:855-1030`); the guided catalog has no `settle_energy_contracts` entry |
| Payback as a labelled estimate | no | partial | no | `energyPaybackYears` and the NAV delta are computed and returned by conversion (`diversified-enterprises.ts:379-390, 790-791`); no panel displays them |
| Estimate versus settled distinction | no | no | no | `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and `lastSettledConditionFactor` are persisted per site (`diversified-enterprises.ts:975-1010`) but never rendered |
| Warnings: shortfall, low radiation, capacity offline | partial | partial | partial | Condition derates generation (`diversified-enterprises.ts:895-906`); shortfall and radiation warnings are not surfaced, only ledger/notice text |
| Season recap realized against estimate | no | no | no | `buildSeasonRecap` has no energy section (`src/_astro/src/game/season-recap.ts`) |
| Surplus export action | partial | yes | partial | `sell_power_export` is in the guided catalog (`action-catalog.ts:850-855`) and the Market desk shows an `Energy export` slice (`src/_astro/src/components/game/market-desk.tsx:730`) from `powerExportQuoteCents` (`src/farmbench/engine/power-system.ts:596-615`) |
| Accessibility: units, tabular figures, plain copy | partial | partial | partial | Market desk renders the export slice; no kWh/MJ explainer exists in the glossary (`src/_astro/src/game/glossary.ts`) |
| Empty state | no | n/a | n/a | No solar surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The solar record is published and unused.** `solarMj` is in the weather view (`src/farmbench/engine/observe-views.ts:1802`) and the protocol (`src/_elysia/app/src/protocol.ts:1160`); no component in `src/_astro/src` references it.
- **No Solar card exists.** The Enterprise surface is the Market desk, which has only the export slice (`src/_astro/src/components/game/market-desk.tsx:730`); there is no per-site card.
- **Conversion is a one-shot verb with no aftermath.** `Convert a field to energy` (`src/_astro/src/game/action-catalog.ts:843-847`) opens a form; after it commits nothing shows the site, its capacity or its output.
- **The settlement is hidden.** `settle_energy_contracts` (`src/farmbench/tools/registry/diversification.ts:262-290`) is not in the guided catalog, so a Guided player cannot collect the contracted year at all.
- **The payback data is computed then dropped.** `paybackYears` and `navDeltaCents` are returned by `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:783-793`) and no surface displays them.
- **No estimate/settled styling.** Persisted settled fields exist (`diversified-enterprises.ts:975-1010`) but there is no before/after or band.
- **The production strip is absent.** There is no monthly kWh bar chart, so a cloudy stretch cannot be read against the contract line.
- **No contract card.** Remaining volume, expiry and spot exposure are not shown anywhere; only the aggregate export quote is.
- **Irrigation energy is the only kWh surface.** The Water desk shows today's irrigation passes, kWh and cost (`src/_astro/src/components/game/water-desk.tsx:235-290, 540-544`), which is consumption, not solar generation.

## Proposed UX

- **Solar card** on an Enterprise desk (or the Water & Energy tab): `Solar today 16.2 MJ/m² (est. 13-19)`, the 7-day band, `Capacity 120 kW`, today's production as an estimate, and contract rate and remaining volume. A provenance line reads "anchored to the Ames, Iowa solar record" with a `?` that explains the anchor.
- **Production strip:** a month of daily kWh bars, sunny and cloudy days visibly different, a dotted contract-volume line, and a tooltip on each bar with the radiation that day.
- **Contract card:** rate, remaining volume, expiry, and the penalty or spot exposure if production misses. A short sentence translates the terms.
- **Settlement ticket:** period header, kWh delivered, rate, gross, fees, net, and a `fixed contract` or `spot` chip. Line items reveal in order; the net is skippable.
- **Payback panel:** capital to date, settled revenue to date, and "payback in about N seasons" labelled an estimate with the radiation record it assumes. When settled output is insufficient it says what will unblock it.
- **Conversion dialog:** field, acres, technology, capital cost, expected annual production as a band, and the payback estimate - all before confirm.
- **Empty state:** "No panels yet. Convert a field to start generating."
- **Primary flow:** notice the solar card -> read radiation and contract position -> settle the year -> read the ticket -> open payback -> plan the season.

## Data and server needs

- Type and expose the per-site energy view: `energySites` are reduced to a count in the observation (`src/farmbench/engine/observe.ts:3891`); the UI needs `id`, `fieldId`, `technology`, `acres`, `capacityKw`, `annualRevenueCents`, `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and `lastSettledConditionFactor` (`src/farmbench/engine/diversified-enterprises.ts:975-1010`).
- Add `settle_energy_contracts` to the guided catalog so a Guided player can reach the contract settlement (`src/farmbench/tools/registry/diversification.ts:262-290`).
- Publish the weather solar band and the anchor gap in the UI weather view; both already exist (`src/farmbench/engine/weather.ts:671-675`; `src/farmbench/engine/observe-views.ts:1827`).
- Provide a conversion preview through the existing `energyConversionQuote` (`src/farmbench/engine/diversified-enterprises.ts:168-200`) with `paybackYears` and `navDeltaCents` (`:783-793`) instead of only the post-commit result.
- Expose the settlement `data` block (`solarMjSeasonTotal`, `kwhGenerated`, `contractedKwh`, `exportKwh`, `exportTariffCentsPerKwh`, `conditionFactor`) to the ticket renderer (`src/farmbench/engine/diversified-enterprises.ts:1013-1030`).
- A season recap needs per-month realized production, which the engine stores only as the last settlement totals; monthly history is engine work.

## Accessibility

- Keyboard path: Enterprise desk -> Solar card -> contract card -> settle dialog -> ticket; Escape returns focus to the card.
- Units always shown: `kW`, `kWh`, `MJ/m²`, currency; numbers in tabular figures.
- Estimates and settled values differ by label and shape, not colour alone (`est.` prefix plus dotted rule versus a solid settled rule).
- Reduced motion: the production strip draws statically and the ticket count-up snaps to the net.
- Plain copy explains `radiation`, `kWh` and `payback` on first use; the glossary currently has none of them (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** sunlight is energy, some days are sunnier, and a contract is a promise about volume.
- **Likely misconception:** "A contract fixes my revenue regardless of the sun" or "capacity means guaranteed output" - the contract line against the production strip and the estimate/settled styling correct both.
- **First success:** a sunny day posts more kWh than a cloudy one on the strip and on the ticket.
- **Teaching order:** radiation -> capacity -> conversion -> contract -> settlement -> payback, one layer at a time.
- **Safe practice:** practice mode with a fixed sunny day and a fixed cloudy day compared side by side before any capital is committed.

## Usability risks

- **Trust risk: a day's production is read as settled before the invoice** - prevention: every daily value carries an estimate label and only the ticket shows settled values; recovery: the ticket history.
- **Payback is taken as a promise** - prevention: "estimate" plus the radiation record it assumes; recovery: the realized record in the recap.
- **A mid-season settlement is read as the full year** - prevention: the ticket states its period in the header; recovery: the season total.
- **A cloudy stretch is blamed on capacity loss** - prevention: the card separates radiation, capacity and availability; recovery: the maintenance log.

## Emotional experience and pacing

- **Before:** curiosity about whether the panels are worth it.
- **During:** a pleasant rhythm of sunny and cloudy days, with a small sting when the contract line is missed.
- **After:** clarity - the invoice is real and the payback is honest, even if slow.
- **Peak and ending:** the peak is the first big sunny settlement; the ending is the recap's realized payback. Remove the slot-machine feeling: no celebration on a spot-rate swing.

## Juice and feedback moments

- **Daily production posts** (level 2): the kWh number settles on the strip and the contract line nudges; reduced motion: final value only; sound: none.
- **Invoice settles** (level 2): ticket lines appear in order and the net counts up, skippable; reduced motion: final net; sound: one soft meter click, opt-in.
- **Payback milestone** (level 3): one quiet marker on the payback bar when settled revenue passes a threshold; reduced motion: static marker; sound: none.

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
- [ ] Settlement posts an invoice ticket with kWh, rate and payment, and states its period.
- [ ] Payback is labelled an estimate with its assumptions, or unavailable when settled output is insufficient.
- [ ] An unavailable radiation record shows an honest unavailable state, never zero production.

## Core dependencies (out of scope)

- Solar radiation generation and its calibration anchor are engine authority (`src/farmbench/engine/weather.ts:355-445`; `src/farmbench/engine/calibrated-weather.ts:28`); the UI displays the record and its band.
- Field-to-energy conversion, contract settlement and payback math are engine authority (`src/farmbench/engine/diversified-enterprises.ts:110-200, 855-1030`); the UI displays results and never recomputes them.
- Panel capacity, maintenance state and contract terms are engine data; the UI cannot invent a kWh or a rate.
- The spot market and contract pricing are engine and market systems; the UI shows what settled.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The solar record is published and unused.** `solarMj` is in the weather view (`src/farmbench/engine/observe-views.ts:1802`) and the protocol (`src/_elysia/app/src/protocol.ts:1160`); no component in `src/_astro/src` references it.
  - **No Solar card exists.** The Enterprise surface is the Market desk, which has only the export slice (`src/_astro/src/components/game/market-desk.tsx:730`); there is no per-site card.
  - **Conversion is a one-shot verb with no aftermath.** `Convert a field to energy` (`src/_astro/src/game/action-catalog.ts:843-847`) opens a form; after it commits nothing shows the site, its capacity or its output.
  - **The settlement is hidden.** `settle_energy_contracts` (`src/farmbench/tools/registry/diversification.ts:262-290`) is not in the guided catalog, so a Guided player cannot collect the contracted year at all.
  - **The payback data is computed then dropped.** `paybackYears` and `navDeltaCents` are returned by `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:783-793`) and no surface displays them.
  - **No estimate/settled styling.** Persisted settled fields exist (`diversified-enterprises.ts:975-1010`) but there is no before/after or band.
  - **The production strip is absent.** There is no monthly kWh bar chart, so a cloudy stretch cannot be read against the contract line.
  - **No contract card.** Remaining volume, expiry and spot exposure are not shown anywhere; only the aggregate export quote is.
  - **Irrigation energy is the only kWh surface.** The Water desk shows today's irrigation passes, kWh and cost (`src/_astro/src/components/game/water-desk.tsx:235-290, 540-544`), which is consumption, not solar generation.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: `solarMj` is still projected (`observe-views.ts:2262`, `protocol.ts:3035`) and still unread in `src/_astro/src`; the energy verb exists in `action-catalog.ts` (line numbers drifted).
