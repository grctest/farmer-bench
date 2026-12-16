# Drought heat at bloom - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/34-drought-heat-at-bloom-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Weather strip already publishes the climate regime, the heat-dome arming counter and the heat-spike probability, and the apiary hive index folds drought and smoke into its forage value, but the Apiary desk has no regime banner, no per-crop bloom-heat row, no contract heat risk, no harvest dialog and no season chart, and the drought gauge lives only on the water desk.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/34-drought-heat-at-bloom-farmer.e2e.ts` · 9 expected · 5 unexpected · 0 flaky · 199 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The regime is visible with drought severity before hives are committed | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-2027a-before-hives-are-committed-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-2027a-before-hives-are-committed-/error-context.md) |
| The heat dome shows its hot-day counter and forecast uncertainty | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-420b3-r-and-forecast-uncertainty-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-420b3-r-and-forecast-uncertainty-/error-context.md) |
| A dry regime visibly reduces nectar, with the desiccation floor explained | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Engine forage index') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Engine forage index') resolv… (artifact: ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-bd8e9-esiccation-floor-explained-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-bd8e9-esiccation-floor-explained-/error-context.md) |
| Each flowering crop shows its heat threshold and whether heat kill occurred | gap holds | gap: no bloom heat row exists on the field card; no crop heat threshold or blasted/at-risk/safe result is rendered - results stage 4 has per-crop rules (corn 32 °C for 1 hot day, sorghum 38 °C, sunflower 36 °C) but only a crop-side alert reaches the player [assertion: Error: expect(locator).toBeVisible() failed] |
| Heat-scaled pollination appears on contracts only where the engine publishes it;… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv… (artifact: ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-f5359-n-honest-unavailable-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-f5359-n-honest-unavailable-state-/error-context.md) |
| Harvest reflects drought-depressed nectar | gap holds | gap: the harvest action has no drought-depressed honey estimate; the apiary only publishes a total honey weight, and results stage 6 finds drought lowers stores before harvest while the harvest itself never reads drought (F34-01 leaves heat out of grade entirely) [assertion: Error: expect(locator).toBeVisible() failed] |
| Hive, site, feed amount, frames and regime are bounded controls with units; the dome… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-1493b-unter-is-text-not-an-input-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-34-d-1493b-unter-is-text-not-an-input-/error-context.md) |
| The bloom heat row shows each crop's threshold and result, with a reason on… | gap holds | gap: no bloom heat row exists; nothing shows a crop threshold, a blasted/spared result or a "below threshold - no heat kill" reason, and F34-05 adds that the apiary has no heat alert at all [assertion: Error: expect(locator).toBeVisible() failed] |
| The hedge preview shows the desiccation estimate, contract risk and cost before… | gap holds | gap: there is no hedge preview combining a desiccation estimate, contract risk and cost, and no settled receipt to compare it with; results stage 7 finds a hedging reward not proven because the severity ladder (F34-02) and the missing ET0 uplift (F34-03) misprice the hedge [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the banner, dome card and hive cards have no horizontal overflow, with 44 px… | gap holds | gap: the shared button height is 32 px (h-8), below the 44 px target the prompt promises for Feed, Move and Harvest [assertion: Error: every action target is at least 44 px tall] |
| Axe reports no serious or critical violations with the harvest dialog open | gap holds | gap: there is no harvest dialog to open, so axe can only run over the Apiary desk [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The regime is visible with drought severity before hives are committed` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.
- **New truth** - `The heat dome shows its hot-day counter and forecast uncertainty` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.
- **New truth** - `A dry regime visibly reduces nectar, with the desiccation floor explained` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Engine forage index') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Engine forage index') resolv….
- **New truth** - `Heat-scaled pollination appears on contracts only where the engine publishes it;…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv….
- **New truth** - `Hive, site, feed amount, frames and regime are bounded controls with units; the dome…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.



### Notes

- 3 tests fail at `getByLabel('Weather strip')` because the strip `<div class="pt-1 font-sans" aria-label="Weather strip">` is in the DOM but `hidden` (43 retries, 20 s timeout) inside the collapsed `Run details` `<details>` (farm-summary.tsx:267), so it never appears in the ARIA snapshot.
- 2 tests fail on strict-mode ambiguity: `getByText('Engine forage index')` matches the card title plus `<p>These are the settled day values the engine forag…</p>`, and `getByText('Pollination overlap')` matches the card title plus `<p>No pollination overlap is published. Weather risk…</p>`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The dry-hot regime, drought severity and heat outlook with uncertainty visible before hives are committed.
- A hot-day counter against its threshold (5 hot days arms the dome), so the event is a building threat rather than a surprise.
- Nectar desiccation shown as a flow that falls toward a floor, never a flat constant or a silent zero.
- Per-crop flowering heat thresholds (35 °C for corn) and whether the bloom was blasted or spared, with a reason on below-threshold days.
- Heat-scaled pollination on active contracts before settlement, or an honest unavailable state.
- Drought-depressed nectar reflected in extractable honey, grade and cash.
- A recap comparing held, moved, fed and harvested-early hives.
- Move/feed/harvest previews showing destination heat exposure, days of cover and desiccation, with receipts keeping the settled values.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Regime and drought severity before hives | partial | partial | no | regime chip `weather-strip.tsx:105-113`; drought gauge only on the water desk `water-desk.tsx:686-693` |
| Heat dome counter against threshold | yes | yes | no | `weather-strip.tsx:120-131` shows armed, hot streak N/required and trigger °C |
| Heat-spike probability with uplift | yes | yes | no | `weather-strip.tsx:132-140` probability and min-max uplift |
| Apiary-aware heat readout | no | no | no | the Forage tab lists raw weather only `apiary-desk.tsx:576-621`; no dome or drought row |
| Nectar desiccation toward a floor | partial | no | no | drought factor engine-only `apiary-quality.ts:106-111`; folded into `forageIndex` `398-444`; "drought" named only in the note `apiary-desk.tsx:649-652` |
| Per-crop bloom heat threshold and result | no | partial | no | crop flowering heat alert `observe-alerts.ts:1349-1352`; apiary has no bloom-heat row |
| Contract heat-scaled pollination | partial | partial | no | settlement risk shown when published `apiary-desk.tsx:695-704`; honest unavailable otherwise |
| Harvest dialog with drought-depressed estimate | partial | partial | no | generic harvest form `registry-apiary-harvest.ts:62-235`; no estimate or grade preview |
| Season chart hot days vs honey | no | no | no | no apiary section in `season-recap.tsx:119-159` |
| Regime effect preview before committing hives | no | partial | no | regime is scenario setup; place/move has no exposure preview `apiary-desk.tsx:806-814` |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- The heat dome is legible on the Weather strip (`weather-strip.tsx:120-131`) but is not tied to the apiary: no hive card, contract card or Forage tab repeats it, so a beekeeper never sees what the dome means for bees.
- Drought reaches the apiary only as a hidden multiplier inside the forage index (`apiary-quality.ts:398-444` via `droughtDesiccationFactor` `106-111`); the hive card shows a percent with no desiccation story, and the Forage tab has no drought row.
- The drought gauge exists on `water-desk.tsx:686-693` and `irrigation-pass-wizard.tsx:462-466`, not on the Apiary desk; a player planning hives must remember it from another desk.
- No bloom-heat row: `BLOOM_CROPS` (`apiary-quality.ts:824-831`) and the field flowering heat alert (`observe-alerts.ts:1349-1352`) exist, but no apiary surface shows threshold versus today's peak per crop.
- The pollination tab shows overlap and settlement risk only when the engine publishes them (`apiary-desk.tsx:695-704`); there is no heat-risk word or expected-settlement range.
- Harvest has no dialog with the drought-depressed estimate, grade or capacity; only the generic `manage_bees` form.
- Place and move are quick-action buttons without destination heat or bloom exposure (`apiary-desk.tsx:806-814`).
- No season chart or hedge comparison.

## Proposed UX

- Add a **Regime banner** at the top of the Apiary desk: regime name, a drought gauge with a tone, and one line `What this means for nectar: flow toward the floor, not zero`, with a link to the water desk's fuller gauge.
- Add a **Heat card** beside it: `3 of 5 hot days`, today's max with its forecast band, and an `arming / armed / broken` state; the counter is read-only text, never an input, and the armed state lists the hedges still available (Move, Feed, Harvest early).
- Add a **Bloom heat row** per flowering crop: crop name, its threshold (35 °C for corn), today's peak, and `blasted / at risk / safe` with the reason, including the explicit `below threshold - no heat kill` line.
- **Hive card:** add a nectar-flow estimate with a `desiccated` badge and the floor note `lowest flow, not zero`; stores and days of cover sit beside it.
- **Move/Feed/Harvest previews:** the move preview shows heat and bloom exposure at the destination and the settle day; feed shows days of cover bought; harvest shows the drought-depressed estimate, grade and capacity, with the estimate labelled until the ticket settles.
- **Contract card:** bloom stage, heat risk word, and an expected-settlement range when the engine publishes a factor, otherwise `not published`.
- **Season chart:** daily honey bars against hot days and drought severity, plus a hedge tally (held, moved, fed, harvested early).
- Empty state: "No flowering crops yet. A heat event only matters at bloom."
- Receipts: move shows heat exposure before → after and the settle day; harvest keeps the estimate, grade and settled kg; a hot day receipt names the count and any bloom result.

## Data and server needs

- Publish the drought severity with its desiccation factor alongside the apiary row (`apiary-quality.ts:106-111`), not only the composed forage index.
- Publish the heat-dome counter, armed state and trigger on the apiary desk projection, or expose the weather `heatDome` block (`weather-strip.tsx:120-131`) through the desk context.
- Publish per-crop bloom heat thresholds and today's peak with a `blasted / at risk / safe` result (`observe-alerts.ts:1349-1352` is the field analogue).
- Publish contract heat-scaled efficacy and an expected-settlement range when the engine has them; otherwise nothing.
- Publish the harvest estimate breakdown: honey kg, grade, extraction and storage capacity, desiccation factor (`apiary-quality.ts:916-950`).
- Publish destination heat/bloom exposure for a move preview.
- Publish the daily honey series and hedge outcomes for the season chart.
- Keep climate mutation, drought zeroing, flowering heat curves and settlement engine-owned.

## Accessibility

- Heat risk is icon + text + threshold number, never red alone.
- Temperatures in °C, rainfall in mm, honey in kg, money with currency, all tabular.
- Forecast uncertainty is a range or band, never a bare point value.
- The dome counter reads as text: "3 of 5 hot days"; reduced motion: the card does not pulse and heat shimmer is off by default.
- Keyboard path: regime → dome → hive → action dialog → confirm.
- At 360 px the banner, dome card and hive cards stack with no horizontal overflow; Feed, Move and Harvest are 44 px targets.
- Axe clean on the Weather strip and hive card with the harvest dialog open; the bloom heat row's name includes the crop and threshold.

## Player mental model and learnability

- **Prerequisites:** heat and drought stress plants and bees, and flowering is when pollination happens.
- **Likely misconception:** "Hot, sunny weather is good for bees and pollination." Extreme heat at anthesis can blast pollen and dry nectar; the bloom heat row shows the threshold and the result.
- **First success:** shielding one hive from a heat dome and seeing its nectar hold while another falls.
- **Teaching order:** drought gauge → nectar desiccation → hot-day counter → bloom heat threshold → contract risk → hedging.
- **Safe practice:** Practice mode with a mild regime; moves are previewed with stress and reversible.

## Usability risks

- **Heat-dome panic: the counter reads as certain loss** - prevention: show what arming changes and what the player can still do; recovery: the hedge card lists available actions.
- **Trust risk: a below-threshold day is blamed for bloom loss** - prevention: the row says "below threshold - no heat kill"; recovery: the journal records the actual cause.
- **Drought is mistaken for no nectar at all** - prevention: show the desiccation floor and the remaining flow; recovery: the chart separates floor days from no-bloom days.
- **Moving hives during extreme heat** - prevention: the move preview shows destination heat stress and the time of day; recovery: the queue offers the next cool window.
- **A move is disabled with no reason** - prevention: "heat stress 14:00-18:00 at the destination"; recovery: the next cool window is offered.
- **The desiccation floor is read as zero nectar** - prevention: show the floor value with "lowest flow", never 0 kg; recovery: the chart separates floor days from no-bloom days.

## Emotional experience and pacing

- **Before:** unease as the forecast climbs.
- **During:** focus and a little pressure as the dome counter rises.
- **After:** relief if hedged; a fair, inspected loss if not.
- **Peak and ending:** the peak is the dome breaking after a hedge; the ending is the season chart showing whether hedging paid. Remove helplessness - there must always be a next action.

## Juice and feedback moments

- **Heat dome arms** (level 2): the heat card's counter locks and the sky tint deepens one step; reduced motion: counter text only; sound: a low, dry wind, opt-in.
- **Bloom heat hit** (level 2): the crop row stamps "blasted" and the pollination chip greys; reduced motion: static stamp; sound: none.
- **First rain after the drought** (level 3, milestone): the drought gauge eases and the hive flow number climbs; reduced motion: final values; sound: soft rain, opt-in.

## Open questions

- Is the hot-day threshold best shown as a counter, a forecast bar, or both?
- How early should the heat dome be forecast for hedges to be meaningful?
- Should a below-threshold heat day still warn, and how loudly?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The regime is visible with drought severity before hives are committed.
- [ ] The heat dome shows its hot-day counter and forecast uncertainty.
- [ ] A dry regime visibly reduces nectar, with the desiccation floor explained.
- [ ] Each flowering crop shows its heat threshold and whether heat kill occurred.
- [ ] Heat-scaled pollination appears on contracts only where the engine publishes it; otherwise an honest unavailable state.
- [ ] Harvest reflects drought-depressed nectar.
- [ ] Hive, site, feed amount, frames and regime are bounded controls with units; the dome counter is text, not an input.
- [ ] The bloom heat row shows each crop's threshold and result, with a reason on below-threshold days.
- [ ] The hedge preview shows the desiccation estimate, contract risk and cost before commitment, and receipts keep the settled values.
- [ ] At 360 px the banner, dome card and hive cards have no horizontal overflow, with 44 px action targets.
- [ ] Axe reports no serious or critical violations with the harvest dialog open.

## Core dependencies (out of scope)

- Climate regime mutation, drought zeroing, flowering heat curves and calibrated extremes are engine-owned.
- Whether heat reaches apiary honey and pollination settlement is engine wiring; the UI shows the published values or an unavailable state.
- Honey grade and settlement remain engine authority.
