# Field-microclimate farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/21-field-microclimate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine assigns, persists and applies per-field microclimate profiles (frost pocket, elevation, hail multiplier, drydown) and projects them with a per-field forecast band, but the Field desk shows only a generic fact list and a stand card: there is no microclimate profile card, morning compare, hail swath card, drydown chart or moisture/frost harvest planner.

## What the prompt asks for

- Show each field's microclimate traits in plain terms: frost-pocket offset, relative elevation, hail risk multiplier and drydown rate.
- Resolve one regional forecast into per-field weather and show where the fields diverged and why.
- Explain frost: a cold night changes a field's minimum by pocket offset and elevation, with the stand risk attached.
- Explain hail: the same swath damages fields differently by multiplier, and the card attributes the difference.
- Explain drydown: grain moisture after rain falls at each field's rate, so harvest windows differ.
- Sequence the harvest by moisture and frost risk, with yield and moisture settling accordingly.
- Three modes: a Field desk Microclimate tab; Manual field/climate forms and the harvest frost gate; an AI cockpit with the calls, per-field returns and rejected calls.
- Accessibility: keyboard path, sign-and-word temperature differences, units, reduced motion, plain copy for "frost pocket" and "drydown".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field profile in plain words | no | partial | partial | The observation carries the profile with an `explicit` flag (`src/farmbench/engine/observe.ts:1117-1122`; built at `src/farmbench/engine/observe-views.ts:3169-3181`), and `get_field_microclimate` returns it (`src/farmbench/tools/registry/observability.ts:2369-2455`), but the nested values never render: live metrics keep top-level scalars only (`src/_astro/src/game/record-context.ts:52-62`) and the field desk flattens nested keys only into regex hints (`src/_astro/src/components/game/field-desk.tsx:98-129`, `159-229`) |
| Morning compare of two fields | no | no | no | No component compares per-field temperatures; `turnContext.fields` is a flat list (`src/_elysia/app/src/protocol.ts:1199`) |
| Hail swath card with per-field damage | partial | partial | no | `hailDamagePct` and `hailReplantRecommended` are observed (`src/farmbench/engine/observe.ts:1128`, `1148`), the swath is geometric (`src/farmbench/engine/spatial/weather-field.ts:156`), and the multiplier feeds grid hail (`src/farmbench/engine/spatial/grid-tick.ts:1320-1322`); the only Guided trace is an alert sentence (`src/_astro/src/game/crop-plan.ts:365-389`) and no frontend reads the damage field |
| Drydown chart per field | no | no | no | Drydown settles harvest moisture (`src/farmbench/engine/harvest-moisture.ts:21-45`, `285`) but no chart exists; the harvest readiness block shows a moisture reason only (`src/_astro/src/game/crop-plan.ts:338-344`) |
| Per-field forecast band | partial | partial | no | `FieldStandCard` renders the engine band with an `estimate` label and units (`src/_astro/src/components/game/field-stand-card.tsx:69-95`, `133-154`, `238-240`) from `weatherOutlook` (`src/farmbench/engine/observe.ts:970-989`) |
| Harvest planner by moisture and frost risk | no | partial | no | Harvest readiness is one selected field (`src/_astro/src/components/game/crop-desk.tsx:1095-1110`); the field list is not sortable by moisture or frost gate |
| Frost gate blocks with a reason | no | partial | no | The engine can gate harvest on frost, but the Guided form has no gate row; the generic form shows schema fields only (`src/_astro/src/game/action-catalog.ts:154-161`) |
| Season recap field comparison | no | no | no | `buildSeasonRecap` has no field section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No microclimate surface owns one |
| Accessibility: sign + word, units, reduced motion, plain copy | no | no | no | No surface; glossary has no `frost pocket` or `drydown` entry (`src/_astro/src/game/glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The profile is authored but never spoken.** The catalog defines five siting profiles from sheltered low ground to exposed ridge (`src/farmbench/engine/weather.ts:712-770`), identity assigns one per field (`weather.ts:807-840`), and `fieldWeather` applies elevation and frost-pocket offsets to every field read (`weather.ts:848-904`). The only place a player could see the numbers is a raw JSON expander in the inbox after calling a tool.
- **The regional-to-field divergence is hidden.** `weatherOutlook` already carries `settled` versus `forecast` plus a band (`observe.ts:970-989`), and `FieldStandCard` draws the band, but it never names the regional reference or the offset that caused the gap, so the "why" is missing.
- **Hail has no card.** Damage percent, replant recommendation, multiplier and swath geometry all exist; none is shown together, and the multiplier is the whole answer to "why was that field hit harder".
- **Drydown has no shape.** The player sees a single moisture reason at harvest, not a trajectory toward equilibrium, so they cannot plan which field to cut first.
- **The planner is a formality.** One field at a time, no sortable moisture/frost table, no grade difference, no lock with a next-safe-window.
- **No recap lesson.** Nothing compares fields under the same regional weather after the season.
- **Empty and unavailable states are undefined.** The prompt's honest `profile is implicit` and `drydown unavailable` states have no home.

## Proposed UX

- **Microclimate tab on the Field desk**, beside the existing record details. Tabs: `Profile`, `This morning`, `Hail`, `Drydown`. The tab strip reuses the herd-page tab pattern with roving tabindex (`src/_astro/src/components/game/animals-desk.tsx:645-674`).
- **Profile card:** four rows with icon + plain sentence + estimate tag - `Frost pocket: 1.8 °C colder on still nights (estimate)`, `Elevation: +12 m`, `Hail risk: 1.4x the regional swath (estimate)`, `Drydown: 1.1%/day faster than the county (estimate)`. An `implicit` profile says `Not set for this field - showing the engine default` rather than inventing values.
- **Morning compare strip:** two or three field thermometers for the same dawn, a dashed regional reference line, and an offset label under each gap (`2.4 °C below the regional low - low ground`). Values carry sign and the word `colder`, not colour alone.
- **Hail swath card:** swath outline on the small field sketch, fields crossed, and a table `Field | Damage | Multiplier | Response` with `1.4x` shown and `multiplier unavailable` when unpublished. The response cell links to `Replant this field` in `FieldStandCard`.
- **Drydown chart:** moisture on the y-axis, days on the x-axis, one line per field, dashed equilibrium line and a shaded harvest-safe band. The table under it lists `field | today | projected | window`.
- **Harvest planner:** a sortable field table by moisture, frost risk or expected grade, each row with a lock icon and its reason (`Frost gate closed: 2 °C below threshold; next safe window day 271`). Confirm opens the harvest action with the field, moisture and gate in the preview.
- **Recap section** `Your fields under one sky`: yield and moisture per field, the same regional weather, and which field's siting paid off.
- **Empty state:** `No field has a distinct microclimate yet. Profiles appear once fields are placed.` with a link to the map.
- **Primary flow:** open Profile -> read the morning compare -> check the hail card after a storm -> sort the planner by moisture -> harvest the safe field -> recap.

## Data and server needs

- The data is already in `TurnContext.fields` (`microclimate`, `weatherOutlook`, `hailDamagePct`, `hailReplantRecommended` - `src/farmbench/engine/observe.ts:970-989`, `1117-1122`, `1128`, `1148`). A typed `FieldMicroclimateView` on the protocol (`src/_elysia/app/src/protocol.ts:931-962`) would keep components from re-parsing `unknown[]`.
- Add the regional reference (today's regional `tMinC/tMaxC/precipMm`) beside each field's settled values so the offset is attributable; the regional read already exists in the engine (`weatherForStateRead`, used at `src/farmbench/tools/registry/foundation.ts:304-309`).
- Publish the drydown projection as a short trajectory (today, +N days, equilibrium) rather than only the rate; the moisture engine already settles it (`src/farmbench/engine/harvest-moisture.ts:21-45`).
- Project the frost gate on the harvest tool result so the lock reason and next safe estimate are engine values, not UI guesses.
- Expose the swath mask per field for the hail sketch; `hailSwathForDay` returns geometry (`src/farmbench/engine/spatial/weather-field.ts:156-203`) but it is not in the observation.
- Reject calls already carry codes; the cockpit needs the per-field returned values in the transcript, which today shows only tool names and errors (`src/_astro/src/components/game/decision-trace-panel.tsx:163-238`).

## Accessibility

- Keyboard path: Field desk -> Microclimate tab -> profile row -> compare -> planner -> confirm; focus returns to the tab.
- Temperature differences use sign and words (`-2.4 °C, colder`), the frost gate uses a lock icon plus text, and hail uses `x` with tabular figures.
- The drydown chart has a table equivalent and a text summary; lines are not the only encoding.
- Reduced motion: drydown lines appear in full and the hail swath does not shake (`src/_astro/src/styles/global.css:216-220`).
- Plain copy: `frost pocket` = "low ground where cold air settles", `drydown` = "how fast grain loses moisture after rain"; both belong in the glossary (`src/_astro/src/game/glossary.ts` has neither).

## Player mental model and learnability

- **Prerequisites:** fields differ by position and soil, and frost and hail hit unevenly.
- **Likely misconception:** the regional forecast is the field forecast. The compare strip shows one forecast with two thermometers and names the offset.
- **First success:** predicting which field frosts first and seeing the compare strip confirm it.
- **Teaching order:** profile -> morning difference -> frost -> hail -> drydown -> harvest sequencing -> recap.
- **Safe practice:** practice sessions (`SessionView.practice`, `src/_elysia/app/src/protocol.ts:580-586`); a harvest can be previewed across fields, and a frost-blocked order is never forced.

## Usability risks

- **The regional number is taken as the field number** - prevention: every per-field figure shows the offset that produced it; recovery: the compare lists the regional reference.
- **Hail damage seems random** - prevention: the swath card shows multiplier and path; recovery: the field history keeps each swath.
- **Harvest order is chosen by habit** - prevention: the planner sorts by moisture and frost risk and shows the grade difference; recovery: the recap compares the order taken with the best possible.
- **Trust risk: profiles are model values** - prevention: each is tagged `estimate` with its source; unavailable multipliers are stated, not filled in.

## Emotional experience and pacing

- **Before:** familiarity - these fields have personalities.
- **During:** alertness on a frost night or before a hail forecast.
- **After:** satisfaction from a field-specific call, or an honest lesson from a wrong one.
- **Peak and ending:** the peak is the dawn compare after a cold night; the ending is the recap's field table. Remove the feeling that weather is unfair: each difference has a named cause.

## Juice and feedback moments

- **Dawn compare resolves** (level 2): thermometers settle at different heights and offset labels appear; reduced motion: final heights; sound: quiet morning birdsong, opt-in.
- **Hail swath crosses** (level 2): the path draws and each hit field's damage stamp lands; reduced motion: stamps only; sound: a muffled hail burst, opt-in.
- **Drydown crosses the safe band** (level 3): the field line enters the harvest band and the planner row unlocks; reduced motion: final line and row; sound: a soft grain rustle, opt-in.
- Decision surfaces (profile rows, planner confirm) stay at level 1 (`src/_astro/src/game/juice.ts:8-22`).

## Open questions

- Is a multiplier (`1.4x`) the clearest hail language, or a risk word plus the last damage?
- Should the morning compare be a strip of thermometers or a small table?
- How much drydown physics should be visible before it stops being farm intuition?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's frost offset, elevation, hail multiplier and drydown rate are visible in plain words.
- [ ] A regional forecast visibly resolves into different per-field values with the cause named.
- [ ] The same hail swath damages fields differently and the card attributes it.
- [ ] The drydown chart shows per-field trajectories toward equilibrium.
- [ ] The harvest planner sequences fields by moisture and frost risk, and the frost gate blocks with a reason.
- [ ] Any profile value the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- Per-field weather resolution, frost offsets, elevation, hail damage and drydown are engine systems; the UI displays their output (`src/farmbench/engine/weather.ts:848-970`, `src/farmbench/engine/spatial/weather-field.ts`).
- Field locations and identity come from the engine (`weather.ts:791-840`).
- Harvest moisture, grade and yield settlement remain engine authority (`src/farmbench/engine/harvest-moisture.ts`).
- A per-field swath mask in the observation needs an engine projection; the UI must not recompute the geometry.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The profile is authored but never spoken.** The catalog defines five siting profiles from sheltered low ground to exposed ridge (`src/farmbench/engine/weather.ts:712-770`), identity assigns one per field (`weather.ts:807-840`), and `fieldWeather` applies elevation and frost-pocket offsets to every field read (`weather.ts:848-904`). The only place a player could see the numbers is a raw JSON expander in the inbox after calling a tool.
  - **The regional-to-field divergence is hidden.** `weatherOutlook` already carries `settled` versus `forecast` plus a band (`observe.ts:970-989`), and `FieldStandCard` draws the band, but it never names the regional reference or the offset that caused the gap, so the "why" is missing.
  - **Hail has no card.** Damage percent, replant recommendation, multiplier and swath geometry all exist; none is shown together, and the multiplier is the whole answer to "why was that field hit harder".
  - **Drydown has no shape.** The player sees a single moisture reason at harvest, not a trajectory toward equilibrium, so they cannot plan which field to cut first.
  - **The planner is a formality.** One field at a time, no sortable moisture/frost table, no grade difference, no lock with a next-safe-window.
  - **No recap lesson.** Nothing compares fields under the same regional weather after the season.
  - **Empty and unavailable states are undefined.** The prompt's honest `profile is implicit` and `drydown unavailable` states have no home.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
