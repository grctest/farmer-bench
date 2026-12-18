# Multi-year climate regime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The strongest current finding is a *supply/demand mismatch inside the dashboard*: the Elysia layer already publishes a typed `ClimateDeskView` with regime id, kind, severity, end year/day and the enabled extreme pack, mounted at `desks.weather.climate` (`src/_elysia/app/src/protocol.ts:2690-2701`; `src/_elysia/app/src/sessions/observation.ts:3568-3593,5367,5382-5385`), but no frontend component reads it. Guided Farm reduces the regime to a one-word `regime {regime}` chip and a wet/dry run chip with `p(wet tomorrow)` (`src/_astro/src/components/game/weather-strip.tsx:106-122`), and the season recap adds only `Regime at close` and a heat-dome row (`src/_astro/src/game/season-recap.ts:429-451`). There is no ribbon, almanac sentence, year detail, persistence/whiplash explanation, regime-fit hint or pin dialog; the only ribbon-like component is `SeasonJourney`, which draws calendar seasons, not climate years (`src/_astro/src/components/game/season-journey.tsx:12-39`).

## What the prompt asks for

- The current year's regime label (wet, dry, heat, cool) and the catalog-backed outlook on a climate desk, with the years behind it.
- Persistence shown as a run, with wet/dry persistence and whiplash suppression explained in plain language.
- The regime's effect on daily temperature and rain visible inside the season, so the label is not decoration.
- Crop and planting-date choices that respond to the regime, with a labelled fit hint and the result carried to yield.
- Advanced regime tools reachable on the public surface to inspect or pin a run, with an explicit "practice only" statement.
- An almanac card with a plain sentence and an outlook *band*, not a point forecast.
- A year detail drawer with regime, source, whiplash note and which daily fields shift.
- Empty and unavailable states: no history, no published next-year outlook, and a pin receipt naming year, regime, seed and "practice run only".
- Keyboard ribbon with arrow keys, words on every chip, 360 px no overflow and 44 px targets.
- A season recap that compares the regime's promise with the farm's result.
- Brief Manual forms and AI-cockpit views with the regime sequence, inputs, tools called and weather deltas.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable only through a generic chip, table row or log; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Current regime label | partial | partial | partial | `src/_astro/src/components/game/weather-strip.tsx:106-110` `regime {regime}` chip with title "Climate regime in force this year"; `src/_astro/src/components/play/weather-card.tsx:110-114` shows only band word; recap `Regime at close` `src/_astro/src/game/season-recap.ts:429-438`. |
| Catalog source / regime id | no | partial | partial | `ClimateDeskView` projects `regimeId`, `kind`, `severity`, ends year/day (`protocol.ts:2690-2701`; `observation.ts:3572-3587`) but no client reads it; `records.ts:20-33` drops `climate` from generic records. |
| Multi-year ribbon with prior years | no | no | no | `src/_astro/src/components/game/season-journey.tsx:12-39` is calendar seasons; `weather-strip.tsx:111-122` shows only today's run streak. |
| Persistence and whiplash explanation | no | no | no | `weather-strip.tsx:113-121` gives `wet run · day N` and `p(wet tomorrow)` but no persistence inputs or whiplash word; no glossary entry (`src/_astro/src/game/glossary.ts` has `harvest-window` at `:103-108` only). |
| Almanac sentence and outlook band | no | no | no | `weather-strip.tsx:54-58` renders an 80 % band for temperature per day, with "band n/p" when absent (`:181-189`); no almanac card or next-year band. |
| Daily weather shifts attributable to regime | partial | partial | partial | `field-desk.tsx:1270-1284` season rain vs regional normal with "(estimate against a regional average, not a forecast)"; `observation.ts:5754-5755` notes regime-aware shifts are not public for later days. |
| Planting planner fit hint | no | no | no | `src/_astro/src/game/crop-plan.ts:641-652` publishes a calendar planting window, not a regime fit; `season-plan.ts` has weather warnings but no fit chip. |
| Advanced regime form / pin | no | partial | partial | No client control; the engine tool exists in `src/farmbench` (out of scope). |
| Empty / unavailable state | partial | n/a | n/a | `weather-strip.tsx:96-101,185-189` "Not published: ..." and "days without a band have uncertainty not published"; `season-recap.ts:437` "Regime at close" becomes "not reported". No "Outlook unavailable" for a next-year pin. |
| Estimate vs settled | yes | partial | partial | `weather-strip.tsx:43-67` `est.` vs `settled` per day, `EST_TITLE` at `:6-7`, header `estimate · seeded` at `:172-175`; recap uses `estimated` vs settled money (`season-recap.tsx:196-211`). |
| Keyboard, words, 360 px | partial | n/a | n/a | `work-window-strip.tsx:47` `aria-label` and `work-window.ts:120-134` plain text offer a pattern; `weather-strip.tsx:50-58` tabular numbers; buttons `src/_astro/src/components/ui/button.tsx:21-31` 24–36 px. |
| Season recap promise vs result | no | no | no | Recap weather rows are rain, gap, regime at close, heat dome (`season-recap.ts:393-452`); decisions are category counts and failure codes (`season-recap.tsx:241-250`; `season-recap.ts:379-385`). |
| Raw codes / ids on player copy | partial | partial | partial | `season-recap.ts:379-385` prints raw failure `code` beside `explainCode`; `weather-strip.tsx:36-40` prints an unknown window code verbatim. |

## Gaps

- **A published desk view with no surface.** `ClimateDeskView` carries `regimeId`, `kind`, `severity`, `endsYearIndex`, `endsDay`, `enabledExtremePack` and a `truncated` flag (`protocol.ts:2690-2701`), and `observation.ts:3568-3593` builds it and mounts it at `desks.weather.climate` (`:5367,5382-5385`). A grep of the client shows no reader. The "regime desk" the prompt asks for is half-built on the server and invisible to the player.
- **One word instead of a run.** `weather-strip.tsx:106-110` gives `regime {regime}` and `:111-122` gives a single streak; there is no sequence of years, no `year 2 of 3`, and no connector for a whiplash year.
- **Persistence is unteachable.** The client has no persistence inputs, no suppression note and no glossary term. `observation.ts:5754-5755` explicitly says regime-aware shifts for later days are not public, so a client cannot legitimately reconstruct them; the only honest move is to publish them or say "not published".
- **No fit hint.** `crop-plan.ts:641-652` exposes a catalog planting window; `season-plan.ts:332-336` has generic heat/cold warnings. Nothing attaches a `good/neutral/poor` estimate to a crop-and-window choice with a reason.
- **No pin path.** There is no client control for inspecting or pinning a run, and therefore no receipt that says "practice run only". `records.ts:20-33` drops the `climate` key from generic records, so even record browsing cannot reach it.
- **The recap cannot compare promise with result.** `season-recap.ts:405-438` gives realized rain, a gap estimate and the regime at close, but no "the run promised wetter; the farm used X" line.
- **Forecast honesty is good but not the requested band.** Day cells show an 80 % p10–p90 band and label `band n/p` when absent (`weather-strip.tsx:54-58,181-189`), but there is no next-year outlook band and no "Outlook unavailable" state.
- **Truncation risk.** `ClimateDeskView.truncated` (`protocol.ts:2701`) is produced by `exceedsDeskLimit` (`observation.ts:3589-3591`), but no UI shows "showing N of M" — if many extremes are enabled the player sees nothing about them.
- **Target sizes.** All relevant controls are `size="sm"` or chips at `text-[10px]` (`weather-strip.tsx:8,105`; `button.tsx:21-31`), well below 44 px.

## Proposed UX

- **Turn the existing Weather strip climate chips into an Almanac card inside the current Farm summary**, not a new desk. Replace `regime {regime}` (`weather-strip.tsx:106-110`) with a two-line card: `A wet run, year 2 of 3 — more rain days and softer heat` plus `Source: catalog run for seed <short seed> · outlook band p10–p90 unpublished`. Keep the chip as the collapsed form and open the card on click.
- **Regime ribbon in its own row.** One chip per year with word + icon (`Wet / Dry / Heat / Cool`), a wavy connector marked "whiplash — damped swing" and the current year outlined rather than merely brighter. Arrow-key navigation with each chip announced as `Year 3, wet, whiplash yes`. The row scrolls inside itself at 360 px with the current chip kept in view.
- **Year detail drawer.** Reuse an evidence drawer (`src/_astro/src/components/common/evidence-drawer.tsx`) to show regime, its source, persistence inputs, the whiplash note and exactly which daily fields shift (`rain`, `temperature`) — all read from the now-unused `ClimateDeskView`.
- **Planting planner hint.** Extend the existing crop plan window display (`crop-plan.ts:641-652`) with a small `good / neutral / poor` chip and one reason line, e.g. `Heat regime: early window risks flowering heat`, tagged `estimate`. Never present it as advice.
- **Advanced regime form.** Add a "Pin a run" entry to More Tools / Records using schema-driven forms: year bounded from the run's first year to the current year and defaulted to this year; regime picker from the catalog with a one-line meaning per option; seed prefilled with a "same sequence as" note; and a confirmation line `Practice run only — the scored run is unchanged`.
- **Pin receipt.** End on a receipt inside the dialog with year, regime, seed and "practice run only", plus a one-click `View the real run's year detail`. The scored run's record is never modified.
- **Unavailable states.** `Outlook unavailable — the engine published no next-year outlook for this seed` renders distinctly from a neutral regime; a past year shows its record, not a re-pin button.
- **Recap `Climate` block.** `The run promised a wet year; 118 of 140 days had rain; the plan used an early corn window and finished +4% against the plan.` Use settled numbers and label the projection as an estimate.
- **Primary flow:** Farm summary → open Almanac → read ribbon → open a year drawer → choose a crop/window with the fit chip → optionally pin a practice run → read the receipt → compare in the recap.

## Data and server needs

- Expose the already-built `ClimateDeskView` to the client view model; add a typed `regime`, `priorYears`, `persistenceInputs`, `whiplash` and `outlookBand` to the observation rather than leaving them behind `desks.weather.climate` (`protocol.ts:2690-2701`; `observation.ts:3568-3593`).
- Project an `outlookBand` with p10/p50/p90 and a `basis` of settled/engine-band/seeded-outlook, reusing `WeatherDayBandView` (`protocol.ts:3678-3706`). A missing outlook must be an explicit unavailable state, not a neutral regime.
- Keep the seed and catalog hash on the receipt for reproducibility, but follow the seed redaction rule in `preview-details.ts:8,30` (any `/seed/i` key is dropped from previews) — show the short seed only in a dedicated, opted-in detail.
- Project the regime-fit hint with its reason from engine advice; if the engine publishes no such advice, leave it unavailable rather than computing a fit client-side.
- Give the pin action a typed preview/receipt so `previewDetails` (`preview-details.ts:20-64`) and `receiptLinesFromDetails` (`src/_astro/src/game/settlement-preview.ts:31-50`) can label it as an estimate and keep it inside the 40-key/4-depth caps.
- Add a decision record for pin/inspect with `practiceOnly: true` so the recap can show it without contaminating scoring; keep it inside the 14-field record cap (`records.ts:167,216-232`) or as a typed view.
- Respect `ClimateDeskView.truncated` (`protocol.ts:2701`) with a visible "showing N of M" line.
- Redaction: regime/seed are run provenance; keep to the allowlist in `src/_elysia/app/src/redact.ts:26-45`.

## Accessibility

- Keyboard path: Almanac card → ribbon (Arrow keys, Home/End) → year drawer → planner hint → pin dialog → receipt. `WorkspaceTabs` provides the roving-tabindex pattern (`workspace-tabs.tsx:34-90`); `useFocusTrap` wraps the dialog and restores focus (`src/_astro/src/hooks/use-focus-trap.ts:7-59`).
- Names match visible content: each ribbon chip's accessible name is `Year 3, wet, whiplash yes`, not a colour or an id; the whiplash connector is described in words.
- Regime is never colour alone: every chip carries its word and an icon; the outlook carries a band and a confidence word, not a point number.
- Tabular figures for streak days, p(wet tomorrow) and band endpoints (`weather-strip.tsx:50-58,118-120`); label `est.` consistently.
- Reduced motion: the ribbon updates in place; `global.css:216-236` disables `.fb-rise`, `.fb-stamp` and `animate-*`.
- 360 px: the ribbon scrolls inside its own row with the current chip in view and no horizontal page overflow; every chip is ≥44 px tall (current chips are `text-[10px]` at `weather-strip.tsx:8`).
- Axe: not run in this static pass. Check the new dialog for labelled year/regime/seed controls, the drawer's focus return, and that a missing outlook is announced as text.
- Plain copy: add glossary entries for regime, persistence and whiplash; `glossary.ts` currently has none.

## Player mental model and learnability

- **Prerequisites:** weather varies year to year; a run of similar years is different from a single forecast.
- **Likely misconception:** the label tells me this year's weather. The almanac says it shifts a baseline and shows daily weather inside it; the outlook band makes uncertainty visible.
- **First success:** reading the ribbon and correctly predicting that a wet run means more rain days, then seeing the year detail name the source.
- **Teaching order:** label → almanac sentence → ribbon history → persistence → whiplash → planning hint → pin receipt.
- **Safe practice:** Practice mode only; pinning changes the practice run and the receipt repeats that the scored run is untouched.

## Usability risks

- **The regime label is read as a forecast** - prevention: call it a baseline with an outlook band and first-use copy (`weather-strip.tsx:108-122` currently only gives a streak); recovery: the season shows daily weather inside it and the recap compares.
- **A whiplash year looks like a bug** - prevention: draw the connector and print `damped swing` in the journal; recovery: the year drawer shows persistence inputs.
- **The fit hint is taken as advice** - prevention: label it an estimate with reasons; recovery: the recap compares hint with result.
- **A missing outlook reads "normal year"** - prevention: render `Outlook unavailable` distinctly and name the reason; recovery: the current regime and history still stand.
- **Trust risk — a sequence that changes on reload** - prevention: show the seed and catalog source and keep output reproducible (`preview-details.ts:8,30` redacts seed only in generic previews); recovery: the sequence view is deterministic.
- **The pin dialog silently changes the real run** - prevention: state `practice run only` next to the button (`action-dialog.tsx:787-797` has the acknowledgement pattern) and repeat it on the receipt; recovery: real-run year detail is one click away.
- **A disabled pin option with no visible reason** - prevention: a passed year stays listed with `already passed — view its record` and the default skips it; recovery: the drawer offers the record.

## Emotional experience and pacing

- **Before:** curiosity — what kind of run is this?
- **During:** a slow strategic hum as the player matches plans to the baseline and watches a year turn.
- **After:** perspective — the season is one line in a longer story, not a verdict.
- **Peak and ending:** the peak is a whiplash year that rewards a flexible plan; the ending is the multi-year recap. Remove the feeling that a single bad year is the whole game.

## Juice and feedback moments

- **New year ribbon chip** (level 2): the chip settles in with its regime word and the connector draws; reduced motion: chip appears with the word; sound: one soft calendar tick, opt-in.
- **Whiplash transition** (level 3, earned): the ribbon bends and the almanac rewrites its sentence; reduced motion: static connector plus the journal line; sound: a low weather swell, opt-in.
- **Plan fits the regime** (level 2): the fit chip warms and a short reason appears; reduced motion: static chip; sound: none.
- **Pin confirmed** (level 1): a quiet receipt states "practice run only"; reduced motion: unchanged; sound: none.

## Open questions

- Does a student read a ribbon faster than a small table of years with a whiplash column?
- Should the planning hint show expected yield impact or only a fit word, to avoid false precision?
- How should a mid-season regime shift be announced without feeling like a rug pull?
- Will exposing the unused `ClimateDeskView` change benchmark fidelity, or is it presentation-only evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name, a raw regime id or a tool code.
- [ ] Every irreversible or practice-affecting action has a preview and a confirmation, and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable from the receipt.
- [ ] The climate surface shows the current regime label, prior years and the catalog source.
- [ ] Persistence and whiplash are explained in plain language in the year detail.
- [ ] The outlook is shown as an uncertain band, never a point forecast; a missing outlook reads "Outlook unavailable".
- [ ] The planting planner shows a regime-fit estimate with its reason.
- [ ] The advanced regime form uses a bounded year, a catalog picker and a prefilled seed, and states "practice run only".
- [ ] Pinning ends in an in-dialog receipt naming year, regime, seed and that only the practice run changed.
- [ ] The recap compares the regime's promise with the farm's result.
- [ ] At 360 px the ribbon scrolls without page overflow, chips are 44 px, and arrow keys move between them.
- [ ] Axe reports no serious/critical violations with the pin dialog open.
- [ ] A test names the behaviour: the same seed reproduces the same regime sequence, and a missing outlook is never rendered as a neutral regime.

## Core dependencies (out of scope)

- The regime catalog, sequence generator, persistence and whiplash suppression are engine authority (`src/farmbench/engine/weather.ts:740-812`); the UI displays them.
- Applying a regime to daily weather is engine physics; the UI never recomputes it.
- Any planning advice the engine does not publish stays unavailable rather than being invented by the UI.
- Pinning a regime for practice is an engine tool behaviour; the UI supplies a form and a receipt, not a new simulation.
