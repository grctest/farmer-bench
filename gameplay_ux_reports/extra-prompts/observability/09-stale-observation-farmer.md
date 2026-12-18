# Field imagery freshness and confidence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/09-stale-observation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a player-facing imagery experience - the engine already dates each reading, computes freshness on the correct boundary and raises stale alerts that name a refresh tool, and the dashboard has analogues for every ingredient (sensor expiry and noise on the field desk, a sensor-confidence meter on the water desk, stale wildlife scouting chips, and "Stale on day N" advisory rows with confidence and a next step). But there is no imagery card, freshness badge, valid-until line, prescription panel, revisit band, sensor picker, field-map overlay or AI readings table, and no imagery action in the action catalog (`src/_astro/src/components/game/field-desk.tsx:1586-1671`; `src/_astro/src/components/game/water-desk.tsx:1712-1768`; `src/_astro/src/game/pest-plan.ts:1155-1194`; `src/_astro/src/components/game/info-desk.tsx:327-354`). The gap is presentation, not core simulation.

## What the prompt asks for

- Every imagery reading shows when it was taken and the day it stops being valid.
- A reading is stale only after its valid-until day - never before and never only on that exact day.
- A stale or unusable reading names the tool that refreshes it or applies its prescription.
- An installed sensor's noise level is reflected in the reading's confidence, not hidden.
- A fresh reading still supports the prescription action it was bought for.
- A field with no reading says so instead of showing an empty chart.
- A Field Imagery card on the field drawer with freshness badge, valid-until line, prescription button, sensor confidence meter and an inbox alert.
- A field-map overlay that dims fields whose latest reading is stale.
- A Manual imagery order form with field picker and revisit band, a prescription form, and a sensor picker of installed sensors.
- An AI job view listing each reading's ordered day, valid-until day, freshness, sensor, confidence and the named refresh or apply tool.
- An order preview showing cost, days to capture and implied valid-until day, with the button reading "Order scan - $85, valid to day 134".
- A receipt that keeps the old dates visible until the new reading lands.
- Dismissing the alert hides it until the next expiry, never the reading.

## Current UX support

Legend: yes = a working player-facing imagery surface exists; partial = an analogous surface or generic row exists but not the described experience; no = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reading shows taken and valid-until days | no | partial | no | No imagery card exists; advisory rows show "Stale on day N" (`src/_astro/src/components/game/info-desk.tsx:333-337`), and sensor rows show "last read" plus days left (`src/_astro/src/components/game/field-desk.tsx:1603-1635`) |
| Stale only after valid-until | partial | partial | no | Sensor expiry is `daysLeft < 0` (`src/_astro/src/game/sensor-plan.ts:136-156`) and wildlife chips carry a published `stale` flag (`src/_astro/src/game/pest-plan.ts:1155-1194`); imagery specifically is not rendered |
| Stale reading names the next tool | partial | no | no | Generic alert rows show an enabling-tool chip (`src/_astro/src/components/game/journal-panel.tsx:765-776`); no imagery alert is paired with a reading card |
| Sensor noise reaches confidence | partial | partial | no | Field sensors print `noise ×N` (`src/_astro/src/components/game/field-desk.tsx:1612-1616`); the water desk has a confidence gauge (`src/_astro/src/components/game/water-desk.tsx:1737-1754`) |
| Fresh reading supports prescription | no | no | no | No imagery tool is in the action catalog; "imagery" appears only inside a sensor-kind regex (`src/_astro/src/game/water-plan.ts:843`) |
| No-reading empty state | partial | no | no | The field desk says "No sensor on this field" (`src/_astro/src/components/game/field-desk.tsx:1590-1594`), not "No imagery - order a scan" |
| Imagery card on the field drawer | no | no | no | The field drawer shows a Sensors section only (`src/_astro/src/components/game/field-desk.tsx:1586-1671`) |
| Freshness badge | partial | no | no | Wildlife chips render "Stale"/"Fresh" badges (`src/_astro/src/components/game/field-desk.tsx:1531-1537`); no imagery badge |
| Field-map stale overlay | no | no | no | The board has no imagery signal; it flags herd bedding staleness only (`src/_astro/src/components/game/farm-board.tsx:201`) |
| Order form with revisit band | no | no | no | No imagery order action exists in the catalog; the buy-sensor button is the only scan-adjacent control (`src/_astro/src/components/game/field-desk.tsx:1653-1669`) |
| Confidence meter | partial | no | no | `MetricGauge` on the water desk shows confidence percent with an "estimate, not truth" note (`src/_astro/src/components/game/water-desk.tsx:1737-1767`) |
| Sensor picker from installed context | partial | no | no | The buy/replace sensor control is gated on action availability with a reason (`src/_astro/src/components/game/field-desk.tsx:1653-1669`) |
| AI job view of readings | no | no | no | `RunDetail` shows day logs and catalog provenance only (`src/_astro/src/islands/RunDetail.tsx:603-632`) |
| Preview, order button and receipt | no | no | no | No imagery preview or receipt surface exists; the generic action dialog receipt carries detail lines and cash before/after (`src/_astro/src/components/game/action-dialog.tsx:984-1022`) |
| Dismiss alert until next expiry | no | no | no | No per-alert dismiss scoped to an expiry exists in the journal alerts tab (`src/_astro/src/components/game/journal-panel.tsx:741-791`) |

## Gaps

- No imagery card, badge, prescription panel, confidence meter or order form exists in the dashboard. The only imagery token is a sensor-kind regex (`src/_astro/src/game/water-plan.ts:843`), and the field drawer's detail section is sensors-only (`src/_astro/src/components/game/field-desk.tsx:1586-1671`).
- Imagery readings, their ordered and valid-until days and their confidence are published by the engine but no screen consumes them; the closest dated surface is the advisory "Stale on day N" row (`src/_astro/src/components/game/info-desk.tsx:333-337`) and the sensor "days left" line (`src/_astro/src/components/game/field-desk.tsx:1629-1635`).
- No imagery action is in the action catalog, so there is no schema-driven order form, field picker, revisit band or prescription verb to open from a card.
- The stale alert is a generic journal row (`src/_astro/src/components/game/journal-panel.tsx:741-791`); it is not scoped to a reading, has no "until next expiry" dismiss state, and is not paired with the refresh action beside the data.
- Sensor expiry is recomputed in the client from record fields (`src/_astro/src/game/sensor-plan.ts:136-156`); an imagery card must not repeat that pattern for the valid-until boundary - it must consume an engine-published state.
- The field map has no imagery or stale-reading overlay (`src/_astro/src/components/game/farm-board.tsx:201`); there is no way to notice staleness while planning across fields.
- The AI cockpit has no readings table and no per-reading confidence or named next tool (`src/_astro/src/islands/RunDetail.tsx:603-632`).
- "Imagery" is unexplained in player language; the glossary defines a wildlife observation as "noisy, ages, and goes stale after 30 days" (`src/_astro/src/game/glossary.ts:320`) but nothing equivalent exists for a scan.

## Proposed UX

Reuse the field drawer, field map, Journal/inbox, Shop, Records, action dialog, schema-driven forms and entity pickers; add no new desk. The imagery card is a new section inside the existing field drawer.

- **Field Imagery card** on the field drawer, above Sensors: a procedural thumbnail strip (no art dependency), field and crop, "Taken day 120 - valid until day 127", a freshness badge and a confidence chip.
- **Freshness badge**: icon plus word plus day count - "Fresh", "Expires today", "Stale - 2 days past valid-until". The boundary is engine truth; on the exact valid-until day it reads "Expires today", never "Stale", and the day after it reads "Stale".
- **Prescription panel**: what the reading supports ("Variable-rate irrigation: 3 zones"), the expected effect and cost, and the apply control. When the reading is stale or missing, the control is disabled with a plain reason and a refresh shortcut - the reason sits beside it, never invisible.
- **Confidence meter**: a labelled bar - High / Medium / Low - with the sensor's noise in words ("probe noise ×1.8 - readings can swing about 8%") and a link to a better sensor in the Shop. A missing sensor says "sensor not installed", never "Low".
- **Sensor picker** in the order form: installed sensors with noise and cost per scan, drawn from the served context, never free-text identifiers.
- **Revisit band**: bounded options ("3 days - $60, valid to day 130", "7 days - $85, valid to day 134") that default to the shortest useful band and preview cost and valid-until day.
- **Order button as the deal**: "Order scan - $85, valid to day 134", so price and expiry are read together.
- **Receipt**: after ordering, show the new taken and valid-until days, sensor, confidence and cost, with the old reading's dates still visible until the new reading lands; the same summary goes to the inbox.
- **Stale overlay**: a field whose latest reading is stale gets a dimmed hatch and a "stale scan" chip on the farm map, tapping through to the card.
- **Empty state**: "No imagery for this field. Order a scan to see crop stress and prescriptions." with the order action.
- **Alert dismiss** hides only the alert until the next expiry; the card keeps its stale badge and the inbox history re-shows it.
- **Manual**: imagery order form with field picker, revisit band and sensor picker, plus the prescription form; raw tool output stays behind a details disclosure.
- **AI cockpit**: a readings table - field, ordered day, valid-until, freshness, sensor, confidence, named next tool - plus the alert state. Level 0-1 only.
- **Primary flow** - badge -> card -> dates and confidence -> apply or refresh -> preview -> receipt -> alert clears.

## Data and server needs

- Publish a typed imagery view from the existing read-only imagery status tool: orders with field, product, ordered day, valid-until day, freshness state, confidence, advice and alerts, instead of leaving it only in a tool result.
- Keep the date arithmetic and the comparison boundary in the engine; the UI must not re-derive "stale" from record fields the way sensor expiry is computed in `src/_astro/src/game/sensor-plan.ts:136-156`.
- Expose revisit bands and their cost/valid-until implications, and installed sensors with noise and cost, for the order form's bounded pickers.
- Carry the imagery alert's enabling tool and expiry through the inbox so dismiss can be scoped to the next expiry rather than the alert row generically.
- Surface confidence as a labelled qualitative band plus the underlying noise in plain words; the protocol already carries a `confidence` field for other provenance (`src/_elysia/app/src/protocol.ts:3445`; `src/_elysia/app/src/sessions/observation.ts:5690-5696`), so the vocabulary is familiar.
- Keep validity, sensor noise and confidence engine outputs; no seed, personal data or raw identifiers in any projection.

## Accessibility

- The card and its actions are keyboard reachable; the field picker supports typed search.
- Freshness and confidence use icon plus text plus number, never colour alone; the badge's accessible name reads "Stale - 2 days past valid-until", matching its visible text.
- Dates and day counts use tabular figures with units.
- Reduced motion removes the thumbnail cross-fade; the new reading simply appears.
- "Revisit band" is explained as "how long this scan stays useful" on first use.
- At 360 px the imagery card stacks thumbnail, dates, badge and actions in one column with no horizontal overflow, and the prescription and refresh buttons keep 44 px targets.
- Axe reports no serious or critical violations with the confidence meter present; names match visible content and no identifier appears in a control name where a human label is shown.

## Player mental model and learnability

- **Prerequisites:** the player knows a reading can go out of date and that sensors vary in quality.
- **Likely misconception:** "A scan is good forever." The valid-until line and stale badge teach that imagery has a short life, and the revisit band explains why.
- **First success:** refreshing an expired scan and applying the prescription it unlocks.
- **Teaching order:** fresh reading -> valid-until date -> stale alert -> refresh -> confidence -> sensor choice.
- **Safe practice:** practice mode; ordering a scan costs in-game money but never changes the field.

## Usability risks

- **A stale reading is used as if fresh** - prevention: the badge and a disabled prescription explain the expiry with its reason beside the control; recovery: refresh from the card.
- **The stale alert fires too early or too late** - prevention: the valid-until day is always visible and the boundary is the engine's; recovery: the alert history shows when it fired and why.
- **Low confidence looks like a precise number** - prevention: the meter is qualitative plus a plain explanation; recovery: inspect the sensor and rescan.
- **Trust risk: a prescription is applied from a noisy reading** - prevention: a warning and a better-sensor suggestion before applying; recovery: the field history shows the outcome and the reading's confidence at the time.
- **A missing sensor reads as low confidence** - prevention: the meter says "sensor not installed" and links to the Shop, never "Low"; recovery: install a sensor and rescan.
- **Dismissing the alert hides the reading** - prevention: dismiss hides only the alert until the next expiry while the card keeps its stale badge; recovery: the inbox history re-shows it.

## Emotional experience and pacing

- **Before:** the slight uncertainty of holding old information.
- **During:** clarity - dates, confidence and one next action.
- **After:** confidence when the reading is fresh; patience when it is not.
- **Peak and ending:** the peak is spotting a stale scan before a wasted spray; the ending is the field drawer with a fresh reading and a clean alert list. Remove the fear of acting on old data.

## Juice and feedback moments

Guided Farm uses level 2 for routine freshness changes and level 3 only for the earned first successful prescription; Manual stays at level 1; the AI readings table is level 0-1 and evidence views are level 0.

- **Fresh scan arrives** (level 2): the thumbnail settles in and the dates tick to their final values; reduced motion: instant values; sound: soft shutter, opt-in.
- **Stale alert** (level 2): the badge flips with a calm amber note; reduced motion: static badge; sound: none.
- **Prescription applied** (level 3, earned): the field overlay updates and the reading stamps "used"; reduced motion: static stamp; sound: quiet chime, opt-in. Manual and cockpit show the same state at level 1 and 0.

## Open questions

- How long should imagery stay valid for a student to still remember why they ordered it?
- Should confidence be a word, a number, or both, and does the sensor noise explanation help or add jargon?
- Is a dimmed map overlay enough to notice staleness, or does every field need an inbox alert?
- Should the prescription remain visible on a stale reading as "last known advice", or be replaced entirely by the refresh action?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reading shows its ordered day and valid-until day.
- [ ] A reading is flagged stale only after its valid-until day, never before or only on that day; "Expires today" is distinct from "Stale".
- [ ] A stale or unusable reading names the refresh or prescription tool with its reason beside any disabled control.
- [ ] Sensor noise reaches the reading's confidence for an installed sensor.
- [ ] A field with no reading shows an order action instead of an empty chart.
- [ ] Applying a prescription from a low-confidence reading warns first.
- [ ] Field and sensor are pickers from the served context; the revisit band is bounded, defaulted and previews its cost and valid-until day.
- [ ] After ordering, a receipt shows the new taken and valid-until days, the sensor, the confidence and the cost, keeping the old dates until the new reading lands.
- [ ] A missing sensor reads "sensor not installed", not "low confidence", and links to the sensor Shop.
- [ ] At 360 px the imagery card has no horizontal overflow and its actions keep 44 px targets.
- [ ] Axe reports no serious or critical violations; freshness and confidence are readable as text, not colour alone.

## Core dependencies (out of scope)

- Validity arithmetic and the comparison boundary are engine-owned; the UI must not re-derive them.
- Imagery order bands, revisit timing and the alert filter are engine simulation.
- Sensor noise and confidence are engine model outputs, including the prescription tool's rejection of an expired reading.
- If a stale alert never names an enabling tool, that is an engine observation fix, not a UI guess.
- Surfacing imagery readings, advice and alerts in the served context requires a server projection change; the card cannot invent dates or confidence from the sensor rows.
