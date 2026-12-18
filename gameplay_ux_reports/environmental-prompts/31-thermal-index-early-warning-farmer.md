# Thermal index early warning farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The herd's Grazing panel already prints "Heat index (THI)", "Wind chill", "Heat threshold" and heat/cold danger flags with danger tones (`src/_astro/src/components/game/animals-desk.tsx:1763-1802`), and the Weather strip supplies a labelled 7-day temperature outlook with uncertainty bands (`src/_astro/src/components/game/weather-strip.tsx:172-184`). But there are no named bands (caution/danger/extreme), no one-line "what it means for the herd", no danger card with an enabling response, no advisory inbox with fired/answered state, no "weather-derived vs observed" separation, and no band-calendar recap. The number is visible; the warning system is not.

## What the prompt asks for

- Heat index and wind chill on the herd card with named bands and thresholds in words.
- One-line band meanings in herd terms (intake, milk, condition, water).
- A danger card with the index that fired, threshold crossed, exposed herds and enabling responses (shade, cooling, shelter, bedding, watch).
- Cost and expected index-relief preview before a response is confirmed; disabled options keep a visible reason.
- Advisory inbox carrying full text, fire day and answered/declined state; acknowledge with an optional note.
- A response receipt showing index/band before→after as an estimate and the next-day settled check.
- The index labelled as weather-derived and visually separate from the herd's observed condition.
- A six/seven-day band strip with forecast uncertainty.
- Season view of days per band and what responses bought.
- Accessible 360 px layout, 44 px controls, named gauges, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Heat index and wind chill on herd card | yes | partial | no | Grazing panel rows for THI and wind chill (`src/_astro/src/components/game/animals-desk.tsx:1765-1776`) |
| Named bands (caution/danger/extreme) with tick | no | no | no | THI has tone thresholds but no band name (`animals-desk.tsx:1765-1771`) |
| Threshold shown in words | partial | partial | no | "Heat threshold" is a bare number with no meaning line (`animals-desk.tsx:1777-1780`) |
| Heat/cold danger flags | partial | partial | no | "Heat danger: yes"/"Cold danger: yes" rows with danger tone (`animals-desk.tsx:1781-1786`) |
| Danger card with enabling response | no | no | no | No danger card; actions are a generic available-verb toolbar (`animals-desk.tsx:2317-2337`) |
| Response cost + expected relief preview | no | partial | no | No shade/cool/shelter/bed verbs in the catalog (`src/_astro/src/game/action-catalog.ts`) |
| Advisory inbox with fired/answered state | no | no | no | Alerts block lists messages only; no thermal advisory ('animals-desk.tsx:1831-1851') |
| Index labelled weather-derived vs observed | no | no | no | Grazing panel mixes index rows with condition gauge and herd facts (`animals-desk.tsx:2046-2059`) |
| 7-day index band strip | partial | partial | no | Weather strip has temperature bands, not THI/wind-chill bands (`weather-strip.tsx:172-184`) |
| Response receipt + next-day check | no | no | no | No thermal receipt stage (`src/_astro/src/components/game/action-dialog.tsx:172-219` is generic) |
| Season band calendar | no | no | no | Recap weather block has rain, gap, regime, heat dome (`src/_astro/src/game/season-recap.ts:393-453`) |
| Disabled option with reason | partial | partial | no | Generic action buttons use `title={action.reason}` (`animals-desk.tsx:2326-2328`) |
| Empty state / status wording | partial | partial | no | Grazing panel has "Not published" empty copy (`animals-desk.tsx:1806-1810`) |

## Gaps

- **Bands are tones, not words.** A THI of 72+ is a warning tone and 80+ is danger (`animals-desk.tsx:1765-1771`); the player never sees "caution / danger / extreme" or what each means.
- **No danger card.** The alert block lists messages with severity tone but offers no response (`animals-desk.tsx:1831-1851`).
- **No advisory lifecycle.** There is no fired→answered journal row for thermal warnings; `acknowledgeFinding` exists only for integrity findings, not herd advisories (`src/_astro/src/components/game/integrity-desk.tsx:1287-1292`).
- **No response actions.** The action catalog has no shade/cooling/shelter/bedding verbs; only generic livestock care is available (`src/_astro/src/game/action-catalog.ts`).
- **Weather-derived and observed are mixed.** The index rows sit beside the condition gauge and housing facts on the same herd page (`animals-desk.tsx:2046-2059`).
- **No thermal recap.** Season recap weather rows stop at heat-dome arming (`season-recap.ts:439-451`).
- **AI trace has no advisory domain.** Thermal/bees calls fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).
- **Disabled reasons are hover-only.** `title` tooltips are not a keyboard/screen-reader reason surface (`animals-desk.tsx:2326-2328`).

## Proposed UX

- **Thermal card** on the Animals desk: two gauges (heat, cold) with a threshold tick, named bands and today's value; the active one emphasized. A one-line legend: "Danger: intake falls, milk can drop, watch water." Use `MetricGauge` with a text value and band name (`src/_astro/src/components/common/game-ui.tsx`).
- **Danger card** in the advisory inbox: which index fired, the threshold crossed, exposed herds, and at least one enabling response — or a plain reason none exists. Responses (shade, cooling, shelter, bedding, watch) take a herd picker and option select with expected relief and cost previewed; "already housed" stays disabled with its reason beside it.
- **Separation:** the thermal card is explicitly labelled "derived from today's weather"; the herd condition gauge is labelled "observed". A short "what it means for the herd" line sits under each band.
- **Advisory inbox row:** full text, fire day, answered/declined with an optional note. **Acknowledge** (Noted) is a single control; unanswered rows sort first and never truncate silently.
- **Receipt:** response receipt shows index and band before → after as an estimate with the next-day settled check; the advisory is marked answered in the same dialog stage.
- **Band strip:** seven days with a band range and uncertainty hatch, under the Weather strip heading so there is one weather source.
- **Season view:** days per band and the outcome of responses, with "response bought X band relief" only where the engine publishes it.
- **Empty state.** "No thermal danger today. Indices are shown on the herd card."

## Data and server needs

- Typed herd projection for `thi`, `windChillC`, `thermalThreshold`, `heatDanger`, `coldDanger`, plus named band and one-line meaning.
- Advisory records with id, index, band, fire day, affected herds and answered/declined state; a response preview with cost and expected relief.
- Seven-day index forecast bands (not just temperature bands), labeled estimate.
- Response outcome for the receipt and next-day settled check.
- Redaction: advisories carry no model prompts or private operator notes; an acknowledgement note is player-authored and local.

## Accessibility

- Keyboard path: thermal card → danger card → response → confirm; focus returns to gauge. Tab arrow navigation already exists on the herd page (`animals-desk.tsx:1961-1979`).
- Bands use names and icons and the gauge carries a text value; each gauge's accessible name includes value and band.
- °C, THI plain number with band name, km/h and cost with tabular figures.
- Reduced motion: gauges snap; shimmer/snow decorative and off.
- 360 px: gauges and danger card stack with no horizontal overflow; response/acknowledge ≥44 px; axe-clean with danger card open.

## Player mental model and learnability

- **Prerequisites:** heat and cold stress animals; shade, wind and bedding change how they feel.
- **Likely misconception:** an index is a herd health score. The card separates weather-derived index from observed response.
- **First success:** responding to a flag and seeing the gauge fall a band with the herd holding.
- **Teaching order:** heat gauge → band meaning → response → cold gauge → danger flags.
- **Safe practice:** Practice mode; warnings can be acknowledged without cost.

## Usability risks

- **Flag with no action beside it** - prevention: every flag card carries an enabling response or says why none exists; recovery: inbox keeps the flag until answered.
- **Index read as certain** - prevention: label it weather-derived and show tomorrow as a band; recovery: strip shows range.
- **Heat and cold collide in one message** - prevention: separate cards per index; recovery: inbox lists each with its day.
- **Warning lost in a long list** - prevention: danger advisories sort first, never truncated silently; recovery: "open all" from card.
- **Disabled response with no reason** - prevention: "already housed" or "no crew until 16:00" written beside it; recovery: card shows remaining options.
- **Trust risk: unanswered read as answered** - prevention: row keeps "unanswered" until explicit answer; recovery: journal timeline shows fired → answered.

## Emotional experience and pacing

- **Before:** calm attention to a warm or cold morning.
- **During:** clear, answerable tension when the flag fires.
- **After:** relief when the band eases; fair accounting when it did not.
- **Peak and ending:** the response that keeps the herd safe; the ending is the band calendar. Remove alarm fatigue — few, actionable warnings.

## Juice and feedback moments

- **Index crosses threshold** (level 1): gauge steps into the named band with tick passing; reduced motion: band name changes in place; sound: none.
- **Danger flag fires** (level 2): card appears once with herds and responses; reduced motion: static card; sound: low note, opt-in.
- **Response takes effect** (level 2): gauge eases, exposure strip updates; reduced motion: final values; sound: none.
- **Season band calendar** (level 3, milestone): band days fill and count; reduced motion: static; sound: calm tone, opt-in.

## Open questions

- Raw number, band or both for a student audience?
- How many warnings per week before fatigue?
- Does wind-chill need a different cadence from heat?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Heat and cold indices appear with named bands and thresholds.
- [ ] Each band has a one-line meaning in herd terms.
- [ ] A danger flag has an enabling response or a stated reason none exists.
- [ ] Every warning records fired and answered state.
- [ ] Index is visually/verbally distinct from observed herd condition.
- [ ] Herd and response option are pickers; in-place option disabled with reason.
- [ ] 360 px, no overflow, 44 px controls, axe-clean with danger card open.

## Core dependencies (out of scope)

- Heat/cold index formulas, danger thresholds and herd effects are engine calibration; the UI displays them.
- The nightly herd pass owns condition and production outcomes after a warning; the UI reports them.
- Weather generation decides the days that drive indices; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
