# Solar radiation generation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/42-solar-radiation-generation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Water desk's "Energy & export" card is a real, honest energy surface: per site it shows capacity in kW, performance ratio, capital, engine annual revenue, decommission liability and last settled kWh, and the export meter shows metered kWh, tariff in ¢/kWh and credit, with a grid-down refusal line (`src/_astro/src/components/game/water-desk.tsx:1282-1407`). The season recap also reports irrigation energy in kWh (`src/_astro/src/game/season-recap.ts:546-558`). But daily solar radiation in `MJ/m²`, a forecast band, the conversion story, contract terms and volume, a settlement ticket and payback are absent: there is no radiation field anywhere in the client, no Build/Settle dialog, and the only catalog verb is "Put ground into solar or wind" (`src/_astro/src/game/action-catalog.ts:1266`).

## What the prompt asks for

- A Solar card with daily radiation in `MJ/m²` and a forecast band, capacity in kW and contract terms on one surface.
- Provenance for the radiation record, stated as a real climate anchor rather than a magic number.
- A visible conversion chain: radiation × capacity × conversion factor → energy, so a cloudy day makes fewer kWh than a sunny one.
- Settlement against a contract with a ticket showing kWh, rate and payment.
- Payback as capital against settled revenue, explicitly labelled an estimate using actual settled output.
- A strict estimate/settled line: forecast production is an estimate; the invoice is final.
- A production strip of daily kWh with a contract volume line, and an empty state.
- Build dialog with capital cost, capacity after and a banded production estimate; contract form with bounded term, rate and volume.
- Conversion-factor detail deliberately withheld until the player asks why a `kW`/`MJ` day makes a given kWh.
- Accessibility: units everywhere, tabular figures, estimate style plus text, 360 px table fallback, focus-trapped settle dialog with Escape and focus return.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Daily radiation with band | no | no | no | No `MJ/m²` field in the client; weather strip covers temperature/precip only (`weather-strip.tsx:43-68`) |
| Capacity in kW | yes | partial | partial | `site.capacityKw` rendered per energy site (`water-desk.tsx:1329-1335`) |
| Performance / conversion visibility | partial | no | no | "Performance ratio" is shown but not explained as radiation × capacity × factor (`water-desk.tsx:1336-1341`) |
| Contract terms and volume | no | partial | no | Generic contract book exists; no energy contract rows (`contract-book.tsx` has no solar/energy fields) |
| Metered kWh and tariff | yes | partial | partial | Export meter shows kWh, ¢/kWh, credit, digester revenue (`water-desk.tsx:1371-1403`) |
| Settled invoice ticket | no | partial | no | No Settle dialog or ticket; generic receipt only (`action-dialog.tsx:1043-1082`) |
| Capital vs revenue | partial | no | no | Capital and "Annual revenue (engine)" shown per site, not reconciled (`water-desk.tsx:1342-1353`) |
| Payback estimate | no | no | no | No payback row anywhere in the recap (`season-recap.ts:546-558`) |
| Estimate vs settled labelling | partial | partial | partial | "Last settled kWh" and "engine annual revenue" are named; estimates elsewhere use `PublishedValue`/`NotPublished` (`water-desk.tsx:1360-1365`; `game-ui.tsx:213`, `:233`) |
| Production strip with contract line | no | no | no | No per-day kWh chart; recap gives irrigation kWh only (`season-recap.ts:557`) |
| Grid-down consequence | partial | no | partial | Export card says settlement is refused until power returns (`water-desk.tsx:1404-1407`) |
| Build/preview of capacity | no | partial | no | Catalog verb "Put ground into solar or wind" with no cost/payback preview (`action-catalog.ts:1266`) |
| Season recap of realized output | partial | no | no | Energy appears only inside irrigation rows (`season-recap.ts:546-558`) |
| Empty state | yes | partial | no | "No energy installations reported. Convert a field from the Shop or the specialist energy tools." (`water-desk.tsx:1290-1294`) |

## Gaps

- **No radiation resource on screen.** The card starts at capacity and settled kWh; the sun's daily record and its band are absent, so a cloudy day cannot be seen as a cause (`water-desk.tsx:1329-1366`).
- **Conversion is opaque.** A "Performance ratio" number is displayed with no one-line explanation of how `MJ/m²` and kW become kWh (`water-desk.tsx:1336-1341`).
- **No production strip.** There is no daily kWh series, so the core learning beat — sunny day posts more than cloudy — cannot happen (`water-desk.tsx:1282-1407`).
- **No contract on the card.** Terms, rate, remaining volume and expiry are not projected into the energy surface, even though a generic contract book exists.
- **No settlement ticket.** The export meter shows a credit but no period, kWh, rate, gross, fees and net, and no in-dialog receipt (`water-desk.tsx:1380-1403`; `action-dialog.tsx:1043-1082`).
- **No payback.** Capital and annual revenue are side by side but never compared as an estimate with assumptions (`water-desk.tsx:1342-1353`).
- **Capital conversion is a blind verb.** The only build action is the generic "Put ground into solar or wind" with no capital cost, capacity-after or banded estimate in its preview (`action-catalog.ts:1266`).
- **The AI trace has no energy domain.** Convert/settle calls fall into `other` or `market`, so the cockpit cannot group them (`decision-trace.ts:5-103`).
- **Ids on the surface.** Energy sites and lots are printed in monospace ids (`water-desk.tsx:1303`, `:1311-1315`; `entity-options.ts:154`).

## Proposed UX

- **Solar card on the Water desk's Energy & export panel**, not a new desk. Keep capacity, performance ratio, capital and last settled kWh; add radiation today as `16.2 MJ/m² (est. 13-19)` with a one-line scale and provenance, plus a 7-day band. If the engine does not publish radiation, show "Radiation not published" rather than a zero or a guess.
- **Production strip.** A month bar chart of daily kWh with a dotted contract-volume line, falling back to a simple table at 360 px with the contract line as a row. Sunny and cloudy days differ visibly; missing records render as a labelled gap, not 0 kWh.
- **Conversion explainer (withheld).** A small "why this many kWh?" expander reveals the factor with one sentence; keep decision surfaces calm and the factor one layer down, as the prompt specifies.
- **Contract card.** Reuse the **contract book** component with rate, remaining volume, expiry and fixed/spot marking, and a shortfall warning when the band sits under the committed volume.
- **Settle flow through the action dialog.** The Review step repeats the period, kWh delivered, rate and expected payment; Confirm is named and the **receipt stage** keeps period, kWh, rate, gross, fees, net and a Done that returns to the card (`action-dialog.tsx:115`, `:1043-1082`). Settlement refusal when the grid is down is already supported in the card copy and must be repeated in the dialog (`water-desk.tsx:1404-1407`).
- **Build flow through the action dialog.** Field picker with acres and current use, a panel-spec select showing kW per unit, capital cost, capacity after and a banded production estimate in one block before Confirm.
- **Payback panel.** Capital to date vs settled revenue to date, with "payback in about N seasons" tagged estimate and its assumptions; an honest unavailable state until enough settled output exists.
- **Season recap.** Add realized production and revenue by month to the inputs block alongside the existing irrigation kWh row (`season-recap.ts:546-558`).
- **Empty state.** Existing no-installations copy already works (`water-desk.tsx:1290-1294`).
- **Reused building blocks:** the **action dialog** stages Build and Settle with a review and receipt (`action-dialog.tsx:115`, `:476-506`, `:1043-1082`); the **schema-driven form** bounds acres, term, rate and volume with units (`schema-form.tsx:441-455`); the **contract book** supplies terms without duplicating them in a new panel; the **Water desk** Energy & export card remains the single home for capacity and settled kWh (`water-desk.tsx:1282-1407`); the **season recap** carries realized output (`season-recap.ts:546-558`); the **AI cockpit** needs an energy domain to group conversion/settlement calls (`decision-trace.ts:94-103`).

## Data and server needs

- Daily solar radiation with a forecast band and a provenance/anchor string; no such field is published today.
- Conversion factor and a per-day kWh estimate with uncertainty, explicitly marked as an estimate.
- Contract terms: term, rate, fixed/spot flag, committed volume, remaining volume, expiry and shortfall penalty.
- Settlement ticket rows: period, kWh delivered, rate, gross, fees, net and posting day; the current slice exposes only a credit (`water-desk.tsx:491-497`).
- Capital-to-date, settled revenue-to-date and the assumptions used for a payback estimate.
- Redaction/privacy: buyer and contract counterparty ids stay behind the desk; show rate, period and channel. Replace id-bearing labels with names + metadata (`entity-options.ts:154`).

## Accessibility

- Keyboard path: Water desk → Energy & export → solar card → contract card → Settle dialog → ticket, with focus trapped in the dialog and returned to the card; the shared dialog already handles Escape before the receipt stage (`action-dialog.tsx:264-285`).
- Units always shown: kW, kWh, `MJ/m²`, ¢/kWh, currency; numbers use tabular figures (`water-desk.tsx:1329-1366`).
- Estimates use a distinct style and the text label "estimate"; settled values are named as settled; colour is never the only difference.
- `MJ/m²` renders with a superscript while its accessible name says "megajoules per square metre"; the dialog is a live region on completion.
- Reduced motion: production strip draws statically, ticket count-up snaps. Plain-language tooltips for radiation, kWh and payback.
- At 360 px the strip becomes a table with no horizontal overflow; the solar card and settle dialog are axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** sunlight is energy and some days are sunnier than others; a contract sets a price, not the weather.
- **Likely misconception:** "A contract fixes revenue regardless of the sun" or "capacity guarantees output." The production strip against the contract line and the estimate/settled split correct both.
- **First success:** seeing a sunny day post more kWh than a cloudy one on the strip and the ticket.
- **Teaching order:** radiation → capacity → conversion → contract → settlement → payback.
- **Safe practice:** Practice mode with a fixed sunny and a fixed cloudy day compared side by side.

## Usability risks

- **Production read as settled before the invoice** - prevention: estimate label on every day, settled only on the ticket; recovery: ticket history.
- **Payback taken as a promise** - prevention: "estimate" plus the radiation record it assumes; recovery: realized recap.
- **Mid-season settlement read as a full year** - prevention: period in the dialog title and ticket header; recovery: monthly recap totals.
- **Cloudy stretch blamed on capacity loss** - prevention: separate radiation, capacity and availability rows; recovery: maintenance log.
- **Unavailable radiation drawn as zero** - prevention: labelled gap and "unavailable", never 0 kWh; recovery: the day fills when published.
- **Trust risk: tariff read as final** - prevention: fixed/spot label and estimate tag until settlement; recovery: ticket reconciles rate and net.
- **Settle pressed on the wrong period** - prevention: period in the title and deal block, Settle disabled until confirmed; recovery: ticket states period and recap totals by month.

## Emotional experience and pacing

- **Before:** curiosity about whether the panels are worth it.
- **During:** a pleasant sunny/cloudy rhythm with a small sting when the contract line is missed.
- **After:** clarity — the invoice is real and payback is honest, even if slow.
- **Peak and ending:** the first big sunny settlement; the recap's realized payback. Remove slot-machine feelings: no celebration on a spot-rate swing.

## Juice and feedback moments

- **Daily production posts** (level 2): kWh settles on the strip and the contract line nudges; reduced motion: final value; sound: none.
- **Invoice settles** (level 2): ticket lines appear in order and net counts, skippable; reduced motion: final net; sound: one soft meter click, opt-in.
- **Payback milestone** (level 3, earned): one quiet marker on the payback bar; reduced motion: static marker; sound: none.

## Open questions

- Does a student understand `MJ/m²` better than a relative "sun index", or worse?
- Should a contract be negotiable in year one, or is spot selling enough?
- How is a mid-season settlement framed so it does not read as an annual result?
- Is payback the right framing for a student, or "money back after N seasons"?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Solar card shows radiation with a band, capacity and contract terms, or honest unavailable states.
- [ ] A cloudy day visibly produces less than a sunny day and conversion changes real state.
- [ ] Settlement posts a ticket with period, kWh, rate and payment.
- [ ] Payback is tagged an estimate with assumptions, or unavailable when settled output is thin.
- [ ] Unavailable radiation shows a labelled gap, never zero production.
- [ ] Build and Settle each show the deal before commitment and Settle ends in a ticket.
- [ ] Every number is bounded and unit-labelled (`kW`, `kWh`, `MJ/m²`, currency) with tabular figures.
- [ ] The settle dialog is keyboard complete with Escape and focus return, and the ticket is a live region.
- [ ] Solar card and production strip have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: a cloudy day produces less than a sunny day and settlement decreases remaining volume.

## Core dependencies (out of scope)

- Solar radiation generation and its climate anchor are engine authority; the UI displays the record and band.
- Field-to-energy conversion, contract settlement and payback math are engine authority; the UI never recomputes a kWh or a rate.
- Panel capacity and maintenance state are engine data; the UI cannot invent production.
- Spot-market and contract pricing are engine/market systems; the UI shows what settled.
- Publishing radiation, conversion factor, contract volume and payback inputs to the observation is engine/server work, not a presentation change.
