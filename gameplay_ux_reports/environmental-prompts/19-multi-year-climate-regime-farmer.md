# Multi-year climate regime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine persists a catalog-backed multi-year regime with duration, severity, wet/dry persistence and whiplash suppression, and `get_climate` can report it, but Guided Farm shows only a raw one-word chip; there is no ribbon, almanac sentence, year detail, regime-fit hint, pin dialog or regime recap.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/19-multi-year-climate-regime-farmer.e2e.ts` · 11 expected · 3 unexpected · 0 flaky · 58 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The climate desk shows the current regime label, prior years and the catalog source | UNEXPECTED FAIL | Error: the regime record is published · expect(received).toMatch(expected) · Expected pattern: /"regimeId"\|"kind"/ · Received string: "{\"turnId\":\"0819685b-0539-407c-a471-e10d440c79b0\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_climate\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-19-m-2588c-ars-and-the-catalog-source-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-19-m-2588c-ars-and-the-catalog-source-/error-context.md) |
| Persistence and whiplash are explained in plain language at the year detail | UNEXPECTED FAIL | Error: the regime carries its end boundary · expect(received).toMatch(expected) · Expected pattern: /endsYearIndex\|endsDay/ · Received string: "{\"turnId\":\"28dd26fc-9303-4a06-a36d-285738fd7f6d\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_climate\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-19-m-83666-anguage-at-the-year-detail-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-19-m-83666-anguage-at-the-year-detail-/error-context.md) |
| The outlook is shown as an uncertain band, never a point forecast | gap holds | gap: the 7-day weather outlook carries an 80% band, but no regime outlook exists - next year has no band and no confidence word, and the UI must not run the generator to invent one (C-01: no planning tool or forward outlook consumes the regime) [assertion: Error: expect(locator).toBeVisible() failed] |
| The planting planner shows a regime-fit estimate with its reason | gap holds | gap: harvest readiness reasons cover stage, GDD and moisture only; no crop or action hint mentions the regime, so there is no fit chip (good / neutral / poor) with a reason (C-01: no crop/planting surface consumes the regime) [assertion: Error: expect(locator).toBeVisible() failed] |
| The advanced regime form is reachable in Manual and the cockpit | gap holds | gap: get_climate is only a generated specialist form in the All-tools index and is read-only; no pin tool is registered and `climateRegimeSequence` has no tool wrapper, so neither Manual nor a cockpit can pin or inspect a run (C-02: the multi-year helpers have no production caller) [assertion: Error: expect(locator).toBeVisible() failed] |
| An unpublished outlook shows an honest unavailable state | gap holds | gap: no climate surface owns an outlook at all, so no surface can say the outlook is unavailable with its reason [assertion: Error: expect(locator).toBeVisible() failed] |
| Pinning a regime ends in an in-dialog receipt naming the year, regime, seed and that… | gap holds | gap: get_climate is read-only and no pin action exists, so no receipt can name the year, regime, seed or the practice-run-only scope [assertion: Error: expect(locator).toBeVisible() failed] |
| The pin dialog bounds the year to the run's years, lists regimes from the catalog with… | gap holds | gap: there is no pin dialog - no bounded whole-number year input, no catalog regime picker with one-line meanings and no seed field prefilled from the run [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing outlook reads "Outlook unavailable" with its reason, distinct from a neutral… | gap holds | gap: no outlook is rendered at all, so its unavailable state cannot be shown distinctly from a neutral regime (the distinction the prompt asks for) [assertion: Error: expect(locator).toBeVisible() failed] |
| The ribbon at 360 px has no horizontal overflow, the pin dialog is axe serious/critical… | gap holds | gap: there is no regime ribbon and no pin dialog, so neither their 360 px fit nor their accessible names can be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: the same seed reproduces the same regime sequence | UNEXPECTED FAIL | Error: get_climate publishes the regime record · expect(received).toBeDefined() · Received: undefined · 275 \| const regimeA = await climateOf(first.sessionId); (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-19-m-5ef35-s-the-same-regime-sequence-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-19-m-5ef35-s-the-same-regime-sequence-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The climate desk shows the current regime label, prior years and the catalog source` fails before its gap marker: Error: the regime record is published · expect(received).toMatch(expected) · Expected pattern: /"regimeId"|"kind"/ · Received string: "{\"turnId\":\"0819685b-0539-407c-a471-e10d440c79b0\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_climate\"}]}".
- **New truth** - `Persistence and whiplash are explained in plain language at the year detail` fails before its gap marker: Error: the regime carries its end boundary · expect(received).toMatch(expected) · Expected pattern: /endsYearIndex|endsDay/ · Received string: "{\"turnId\":\"28dd26fc-9303-4a06-a36d-285738fd7f6d\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_climate\"}]}".
- **New truth** - `A test names the behaviour: the same seed reproduces the same regime sequence` fails before its gap marker: Error: get_climate publishes the regime record · expect(received).toBeDefined() · Received: undefined · 275 | const regimeA = await climateOf(first.sessionId);.



### Notes
- 3 tests share one cause: `get_climate` returns no `details`, so no regime record exists - `/"regimeId"|"kind"/` and `/endsYearIndex|endsDay/` never match, and `results[0]?.details?.regime` is `undefined` (`expect(regimeA, 'get_climate publishes the regime record').toBeDefined()` received `undefined`); each turn returned results `[{"ok":true,"name":"get_climate"}]`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Read the baseline: this year's regime label (wet, dry, heat, cool), the catalog-backed outlook and the years behind it on the climate desk.
- See persistence: the regime advances as a run with wet/dry persistence and whiplash suppression, not a fresh random label each spring.
- Connect baseline to weather: the regime's effect on daily temperature and rain is visible inside the season, so the label is not decoration.
- Plan against it: crop and planting-window choices respond to the regime with an expected-fit chip and the result carried to yield.
- Use advanced controls: a regime form where the player can inspect or pin a run, bounded to the run's years and prefilled with the seed, on the practice run only.
- Learn whiplash: a wet-to-dry flip is explained as a damped swing and what it means for next year's plan.
- Score the run: the season recap compares the regime's promise with the farm's result.
- Three modes: a climate desk in Guided Farm, brief reads/forms in Manual, and a cockpit view of the sequence, inputs, calls and weather deltas.
- Robust states: an empty ribbon before history exists and "Outlook unavailable" rather than an invented outlook.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Current regime label | partial | partial | partial | The strip renders `regime {regime}` from `forecastBand.regime` with no catalog name or meaning (`src/_astro/src/components/game/weather-strip.tsx:86,98-102`); `get_climate` exposes the regime, history and definition only as a generated specialist form (`src/farmbench/tools/registry/advanced-systems.ts:2776-2806`; `src/_astro/src/game/action-catalog.ts:2657-2680`) |
| Prior years and history | no | partial | partial | `get_climate` returns `state.climate.history` (`advanced-systems.ts:2798-2803`); history is capped at 12 (`src/farmbench/engine/weather.ts:1239-1243`); no component reads it and the cockpit log renders tool JSON as raw text (`src/_astro/src/components/ai/log-panel.tsx:23,60`) |
| Persistence as a run | no | no | no | `advanceClimateState` keeps an active regime until its end year/day and rolls successors (`weather.ts:1222-1274`); `climateRegimeSequence` exists with no tool wrapper (`weather.ts:1051-1074`) |
| Whiplash explanation | no | no | no | Suppression rewrites the candidate to neutral silently (`weather.ts:1250-1268`; `src/farmbench/engine/calibrated-weather.ts:88-128`); no notice, journal line or glossary entry (`src/_astro/src/game/glossary.ts:323-327` is the flood-window entry, the nearest weather term) |
| Regime connected to daily weather | partial | no | no | Today's high/low/rain sit in the HUD (`src/_astro/src/components/game/farm-summary.tsx:236-245`); the 7-day outlook reuses the regime label but the regime-aware temperature/solar shifts are not public (`src/_elysia/app/src/sessions/observation.ts:4745-4756`); per-field rain vs regional normal is a text estimate (`src/_astro/src/components/game/field-desk.tsx:1269-1283`) |
| Regime-fit hint while planting | no | no | no | Harvest readiness reasons cover stage, GDD and moisture (`src/_astro/src/game/crop-plan.ts:758-900`); no crop or action hint mentions the regime |
| Pin / inspect a run | no | no | no | `get_climate` is read-only (`advanced-systems.ts:2776-2786`); no pin tool is registered and no dialog bounds a year input |
| Season recap scores the run | partial | no | no | One row "Regime at close" (`src/_astro/src/game/season-recap.ts:391-400`); no promise-vs-result comparison |
| Empty and unavailable states | no | n/a | n/a | No climate surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The regime is a chip without a story.** `regime wet` is a raw lower-case kind inside Run details (`weather-strip.tsx:98-102`; `farm-summary.tsx:271-273,366-368`); the catalog's name ("Multi-year wet") and multipliers (`src/farmbench/catalog/data/climate/regimes.json:3-88`) never reach the player.
- **The engine already builds a climate view and the client never sees it.** `climateView` carries regime id, kind, severity and end date (`src/farmbench/engine/observe-views.ts:4531-4544`), but `TurnContext` has no climate field (`src/_elysia/app/src/protocol.ts:4144-4216`).
- **History is invisible.** The persisted history (`weather.ts:1239-1243`) is exactly the ribbon data; only `get_climate` in the All-tools list can return it.
- **Whiplash is silent by design.** The suppression is correct but unexplained (`weather.ts:1250-1268`), so a student sees a "neutral" year after a dry run and learns nothing.
- **No persistence model for the player.** Nothing states that a wet regime lasts 1-3 years (`regimes.json:16-31`) or that next year may inherit this one.
- **No fit feedback at planting.** The planner never connects a heat regime to an early planting window (`crop-plan.ts:758-900`).
- **No pin, so no safe practice.** `climateRegimeSequence` (`weather.ts:1051-1074`) is unreachable; students cannot replay a hypothesis.
- **Recap is one line.** No regime days, no "did the baseline hold, flip or whiplash", no farm result beside it (`season-recap.ts:391-400`).

## Proposed UX

- **One Climate card, not a desk of panels.** Place it on the Crop desk beside the season plan with three disclosure layers: today's sentence, the ribbon, then the year detail drawer.
- **Almanac sentence first:** `A wet run, year 2 of 3: more rain days and softer heat. Baseline, not a forecast - daily weather still varies inside it.` with a `catalog: Multi-year wet` source line and an `Outlook: unavailable` chip when next year is not published. Never a point forecast.
- **Regime ribbon:** one chip per year from the bounded history plus the active year, each chip carrying an icon, the word (Wet / Dry / Heat / Cool / Neutral) and a whiplash wave connector; the current year is outlined and labelled "now", not merely brighter.
- **Year detail drawer:** opened from a chip; shows the regime name, the years it covers (`Ends year 3, day 365`), the persistence inputs in plain words ("a dry run tends to be followed by a dry year"), the whiplash note when the connector is bent, and which daily weather fields it shifts (rain, temperature, growing-season length) as catalog multipliers.
- **Whiplash copy:** `The run turned wet after three dry years. The swing was damped by whiplash suppression, so this year is neutral rather than a hard flip.` Triggered from the first suppressed transition in history.
- **Planting planner hint:** a small estimate chip on the crop plan row - `good fit`, `neutral` or `poor fit` - with one reason (`heat regime: early window risks flowering heat`) labelled `estimate`, never a yield number until the engine publishes one.
- **Regime-change journal line** on the year roll: the old kind, the new kind, whether it was damped, and what to check next.
- **Manual pin dialog** (advanced form only): year is a bounded whole-number input from the run's first year to now, defaulted to now; the regime is a picker from the catalog with one-line meanings; the seed is prefilled and says "same sequence as the current run"; the footer states `This changes the practice run only`. Ends on an in-dialog receipt: year, regime, seed, `practice run only`, with `Inspect another year` and `Done`.
- **Empty state:** `No regime history yet. The first year is drawn from the catalog; the ribbon fills as years turn.` **Unavailable state:** `Outlook unavailable - the engine has not published next year's regime.`
- **Primary flow:** glance at the HUD/Almanac sentence -> open the ribbon -> read a past year -> see the whiplash note -> check the fit chip at planting -> confirm -> journal at the year roll -> recap.
- **Progressive disclosure:** sentence and current chip in year one; history and persistence when a second year begins; fit chip after the second planting; pin and multi-year comparison later.

## Data and server needs

- Add a bounded `TurnContext` climate projection from the existing `climateView` (`observe-views.ts:4531-4544`): regime id, kind, catalog name, severity, start/end year and day, plus the last 12 history records and `lastUpdateYearIndex/Day`.
- Ship the matching catalog definition (name, min/max years, precipitation multiplier, temperature delta, growing-season shift) from `regimes.json` so the almanac and multipliers are data, not UI constants.
- Publish the next year's outlook as a band or an explicit `unavailable`; the regime draw is deterministic per year (`weather.ts:978-1029`) but the UI must not run the generator to invent it.
- Emit a journal notice when `advanceClimateState` rolls or suppresses a regime, with the reason (`weather.ts:1250-1268`).
- Either register a Manual-only pin tool that accepts year, regime and seed for a practice run, or mark pinning unavailable with that reason; `climateRegimeSequence` (`weather.ts:1051-1074`) is not exposed today.
- Surface the seed only as the existing redacted display; `redactSeeds` stays unchanged even though the sequence is seed-derived.
- Recap rows: regime days by kind, the damped transitions, regime at close (already available) and one farm-result line.

## Accessibility

- Keyboard path: Climate card -> ribbon (arrow keys move between chips, Home/End jump) -> year detail -> planting hint; focus returns to the chip that opened the drawer.
- Each chip's accessible name is its visible text plus state: `Year 3, wet, whiplash, now`; the wavy connector is described in words, never only as a bend.
- Regime is never colour alone: icon + word on every chip; the current year gets an outline and the word "now".
- Rain and temperature multipliers use tabular figures with units (`×1.35 rain`, `-0.5 °C`); the fit chip is labelled `estimate` in text.
- Reduced motion: chips appear in place, the connector is static, no sliding ribbon; nothing depends on animation.
- At 360 px the ribbon scrolls inside its own row with the current chip kept in view, no page-level horizontal overflow, chips at least 44 px tall.
- First-use tooltips define "regime", "persistence" and "whiplash"; the drawer is axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** weather changes year to year; a run of similar years is different from a single forecast; crops have windows.
- **Likely misconception:** "The label tells me this year's weather." The almanac calls it a baseline with an outlook band, and the season's daily values sit beside it.
- **First success:** reading the ribbon and correctly predicting that a wet run means more rain days and a softer heat peak.
- **Teaching order:** label -> one almanac sentence -> ribbon history -> persistence -> whiplash -> planning hint -> recap.
- **Safe practice:** a practice run with the pin dialog; the dialog and the receipt both say the real run is untouched, and the real year detail is one click from the receipt.

## Usability risks

- **The regime label is read as a forecast** - prevention: the sentence says "baseline, not a forecast" and shows an outlook band only when published; recovery: the season's daily weather is shown beside the label.
- **A whiplash year looks like a bug** - prevention: the bent connector, the word "whiplash" and the journal line; recovery: the year detail lists the suppression inputs and the two prior years.
- **The fit hint is taken as advice** - prevention: it is an estimate chip with a reason, never a yield promise; recovery: the recap compares the hint with the result.
- **Trust risk: the sequence changes on reload** - prevention: the year detail always shows the seed display and the catalog source; recovery: the same seed reproduces the same ribbon, and a test asserts it.
- **A missing outlook is read as "normal year"** - prevention: "Outlook unavailable" renders distinctly with its reason; recovery: the current regime and history still stand.
- **The pin dialog silently changes the real run** - prevention: "practice run only" sits next to the button and the receipt repeats it; recovery: the real run's year detail is one click away.

## Emotional experience and pacing

- **Before:** curiosity - what kind of run is this?
- **During:** a slow strategic hum while plans are matched to the baseline and a year turns.
- **After:** perspective - this season is one line in a longer story.
- **Peak and ending:** the peak is a whiplash year that rewards a flexible plan; the ending is the multi-year recap. Remove the feeling that one bad year is the whole game.

## Juice and feedback moments

- **New year ribbon chip** (level 2): the chip settles with its word and icon and the connector draws once; reduced motion: the chip appears with the word; sound: one soft calendar tick, opt-in.
- **Whiplash transition** (level 3, milestone - once per transition): the ribbon bends and the almanac sentence rewrites; reduced motion: static connector plus the journal line; sound: a low weather swell, opt-in.
- **Fit chip warms** (level 2): the chip changes from neutral to good with a short reason line; reduced motion: static chip; sound: none.
- **Decision surfaces stay level 1:** the year detail drawer and pin dialog never animate while a choice is pending.

## Open questions

- Does a student read a ribbon faster than a small table of years?
- Should the planning hint show expected yield impact, or only a fit word, to avoid false precision?
- How should a regime shift mid-season be announced without feeling like a rug pull?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The climate card shows the current regime label, prior years and the catalog source.
- [ ] Persistence and whiplash are explained in plain language at the year detail.
- [ ] The outlook is shown as an uncertain band, never a point forecast.
- [ ] The planting planner shows a regime-fit estimate with its reason.
- [ ] The advanced regime form is reachable in Manual and the cockpit.
- [ ] An unpublished outlook shows an honest unavailable state.
- [ ] Pinning a regime ends in an in-dialog receipt naming the year, regime, seed and that only the practice run changed.
- [ ] The pin dialog bounds the year to the run's years, lists regimes from the catalog with their meaning, and prefills the seed.
- [ ] A missing outlook reads "Outlook unavailable" with its reason, distinct from a neutral regime.
- [ ] The ribbon at 360 px has no horizontal overflow, the pin dialog is axe serious/critical clean, and each chip's accessible name is its visible text.
- [ ] A test names the behaviour: the same seed reproduces the same regime sequence.

## Core dependencies (out of scope)

- The regime catalog, sequence generator, persistence and whiplash suppression are engine authority (`weather.ts:978-1274`; `calibrated-weather.ts:88-128`).
- Applying a regime to daily weather - temperature, rain, growing-season shift - is engine physics; the UI never recomputes it.
- Any planning advice the engine does not publish stays unavailable rather than being invented by the UI.
