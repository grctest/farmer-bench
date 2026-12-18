# IPM threshold-scout farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/40-ipm-scout-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — a capable Pest desk, but not a scouting-and-threshold story.** The Pest desk already reads pressure against a threshold with words ("at or above"/"below"), shows a ThresholdMeter and ResistanceSegments, carries degree-day and leaf-wetness profile facts labelled "advisory forecast, not a loss estimate", publishes beneficial releases and wildlife scouting with a confidence percentage and stale flags, and a three-step triage wizard compares Spray / Beneficial / Wait with cost/ac, efficacy, max loss, resistance and weather (`src/_astro/src/components/game/pest-desk.tsx:140-153`, `445-450`, `1043-1066`, `1558-1563`; `src/_astro/src/components/game/pest-triage-wizard.tsx:136-170`, `277-291`). What is missing is the specific teaching loop: no scouting walk sheet with zone counts and a noise range, no threshold drawer with the three drivers as separate rows, no visible "you saved $X by not spraying" correction, and no season comparison of threshold/calendar/no-treatment programmes. The player can see pressure; they cannot yet feel vindicated for restraint.

## What the prompt asks for

- A Pest desk with field pest card, scouting walk sheet, threshold detail drawer, spray decision dialog, resistance strip, beneficials card, mechanical weed card and season comparison.
- Scout on a rhythm: walk fields or pay for a focused visit, seeing freshness, noise and zone scope of each record.
- Read the threshold honestly from degree-days, leaf-wetness infection pressure, crop stage and crop value — advice, not a guarantee.
- Spend only when it pays: spray cost vs expected loss avoided vs resistance cost of the pass.
- Rotate modes, avoid under-dosing, watch resistance build; release beneficials and run weeder/hoe passes.
- Season comparison: threshold discipline vs calendar spraying vs no treatment, in money and resistance.
- Pickers with context; rate bounded by label; zone counts whole numbers; pest/weed focus segmented control defaulting to the open field.
- In-dialog receipt with settled pressure, cost, resistance strip change and work-order state, plus "Scout again".
- Keyboard field card → threshold drawer or spray dialog, non-colour pressure bands, chart text summaries, tabular units, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form or a flat fact; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pest desk / field pest card | yes | yes | no | Desk with records, selected detail and pressure/treatment section `src/_astro/src/components/game/pest-desk.tsx:307-446`. |
| Pressure vs threshold with bands | yes | partial | no | `pressureOutlook` "at or above/below the threshold" `pest-desk.tsx:140-153`; `ThresholdMeter` `445`; `thresholdStatus` `src/_astro/src/game/pest-plan.ts:147`. |
| Scouting walk sheet / zone counts / noise range | partial | partial | no | `scout_field` `src/_astro/src/game/action-catalog.ts:245-249`; wildlife confidence `pest-desk.tsx:1064-1066`; no zone/noise walk sheet. |
| Paid focused visit | partial | partial | no | `scout_wildlife` "Pay for a vertebrate-pest scouting visit" `src/_astro/src/game/action-catalog.ts:1077-1082`. |
| Threshold drivers (GDD / wetness / value / stage) separate | partial | partial | no | Profile tooltip with degree-day, share and leaf-wetness "advisory, not a loss estimate" `pest-desk.tsx:1558-1563`; break-even from crop value `1541`. |
| Spray dialog with label, PHI/REI, WPS, resistance, net benefit | partial | partial | no | Triage wizard review with cost/efficacy/max loss/resistance/weather `pest-triage-wizard.tsx:136-170`, `247-273`; `spray_field` `action-catalog.ts:239`. |
| Resistance strip / history / advice | yes | partial | no | `resistanceRisk`, `resistanceHistory`, `resistanceAdvice` `src/_astro/src/game/pest-plan.ts:230`, `338`, `404`; `ResistanceSegments` `pest-desk.tsx:446`. |
| Beneficials: guild, persistence, expiry, ending sprays | partial | partial | no | `beneficialRelease`, `beneficialPlanner`, `beneficialComparison` `src/_astro/src/game/pest-plan.ts:632`, `892`, `928`; `release_beneficials` `action-catalog.ts:1021`. |
| Mechanical weed/weede passes | yes | partial | no | `weed-weeder`/`weed-hoe` `src/_astro/src/game/action-catalog.ts:203-221`; `weedPassPlan` `src/_astro/src/game/field-ops-plan.ts:105`. |
| Season comparison of three programmes | no | no | no | No threshold/calendar/no-treatment comparison; `beneficialComparison` compares beneficials only. |
| In-dialog receipt with "Scout again" | partial | partial | no | Shared receipt `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no pest-specific settled pressure line. |
| AI pest view with pressure deltas and codes | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / tabular / 360 px | partial | partial | n/a | Native controls, `ThresholdMeter`/`ResistanceSegments` with words, chart text summaries; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No scouting walk sheet.** `scout_field` is a generic action (`action-catalog.ts:245-249`); there is no zone-row sheet with counts, a noise range and a "record" action, so the prompt's first success (a fresh, noisy count) has no surface.
- **Noise is barely visible.** Only wildlife chips carry `confidencePct` (`pest-desk.tsx:1064-1066`); a pest count itself is presented as a flat fact via `pressureOutlook`, which a student could read as exact.
- **No threshold drawer with three drivers.** Degree-day, leaf-wetness and crop-value facts exist (`pest-desk.tsx:1541`, `1558-1563`) but live in a profile tooltip/advisory line, not as separate inspectable rows beside a treat-or-wait verdict.
- **No "money saved by restraint" surface.** The triage wizard lists a Wait option (`pest-triage-wizard.tsx:279`) but never converts "below threshold" into a visible saved-cost figure, so restraint is not vindicated.
- **No season programme comparison.** Nothing lays threshold/calendar/no-treatment on the same axes; the closest comparison is among beneficials (`pest-plan.ts:928`).
- **Beneficial/pest confusion has no correction.** Releases are listed (`pest-desk.tsx:165-168`) but the scouting sheet has no icon-and-name labelling of beneficials beside counts.
- **IDs in the UI.** Pest/problem ids appear as raw text in the wizard (`pest-triage-wizard.tsx:244`).

## Proposed UX

Reuse the Pest desk, triage wizard, spray action and crop/weed context; add a **field pest card** workflow inside the desk, not a new desk.

- **Field pest card (always visible):** crop/stage, pressure band with word + number + threshold line, scouting age and author, resistance chips, active-beneficial badge and one enabling verb — reusing `pest-desk.tsx:307-446`.
- **Scouting walk sheet:** a new step before the wizard with zone rows (count, noise range, confidence word, notes) and a Record action; the paid-visit button states its fee and what it sharpens (`scout_wildlife` context). Stale records are labelled "stale — may have moved" beside the band.
- **Threshold drawer:** promote the advisory facts into three separate rows — degree-days (with accrued share), leaf-wetness infection-pressure hours, crop value/stage susceptibility — plus a plain treat-or-wait sentence labelled "advice from current counts, not a forecast" (`pest-desk.tsx:1558-1563`).
- **Spray decision dialog:** reuse the triage wizard's review (`pest-triage-wizard.tsx:277-291`) but show label limits, rate against range, PHI/REI, WPS/applicator state, coverage expectation and the resistance increment; a "net benefit" line shows spray cost vs expected loss avoided, and a below-threshold pass displays a **negative** net-benefit before confirm.
- **Resistance strip:** keep history/advice (`pest-plan.ts:338`, `404`) but distinguish observed streak from a labelled projection and name a rotation option on a same-mode warning.
- **Beneficials card:** target guild, efficacy, persistence remaining, cost and which sprays end the release (`pest-plan.ts:632`, `892`).
- **Season comparison:** add a three-column card — threshold discipline, calendar, no treatment — with cost, grade, cash and resistance on the same axes; a short "what this teaches" line.
- **Receipt:** reuse the shared receipt (`action-dialog.tsx:492-506`, `1129`) with settled pressure, cost, resistance change and work-order state, "Scout again".
- **Mode fit:** Guided Farm at juice 2 (saved crop at harvest at 3); Manual at level 1; AI cockpit at 0–1 with scouting call, pressure delta and rejection code.

## Data and server needs

- Publish zone counts with a noise range/confidence word and scouting age/author; keep the current "advisory, not a loss estimate" marker on degree-day facts.
- Publish the three threshold drivers separately with a treat-or-wait verdict; publish expected loss avoided and spray cost so net benefit can be shown honestly.
- Publish beneficial target guild, persistence and which sprays end a release; publish resistance history vs projection.
- Publish season programme outcomes for threshold/calendar/no-treatment from engine records, never recomputed.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects seeds; counts, pressure and costs survive redaction.

## Accessibility

Full keyboard path: map → Pest desk → field card → threshold drawer or spray dialog → confirm, focus trapped and restored (`action-dialog.tsx:166`); zone rows focusable in order. Pressure never relies on colour: band name, number and icon travel together (the desk already words pressure at `pest-desk.tsx:140-153`). Units counts/zone, degree-days, %, $/acre with tabular figures; charts have a text summary and data-table toggle. Reduced motion removes the meter transition; settled number unchanged (`global.css:216`). At 360 px card, drawer and dialog stack with no overflow, zone rows and buttons are 44 px targets, axe-clean on the spray dialog and threshold drawer, and the pressure marker's accessible name matches its visible band and number.

## Player mental model and learnability

- **Prerequisites:** insects feed on plants, some insects help, a spray costs money and carries a label.
- **Likely misconception:** any bug justifies a spray, and a treated field is safe. The threshold meter and resistance strip must show that treating below the line costs money without saving yield.
- **First success:** scouting a field and getting "below threshold — no spray needed", with money saved shown.
- **Teaching order:** scout → read threshold → one justified spray → rotate a mode → release a beneficial → compare the season.
- **Safe practice:** practice mode with a forgiving field; first spray previewed; paid visit comparable against a free walk.

## Usability risks

- **Noisy count read as exact pressure** - prevention: every row shows a range and confidence word; recovery: a fresh visit narrows it.
- **Threshold meter trusted as a promise** - prevention: "advice from current counts", show drivers; recovery: season comparison shows cases where treating still lost.
- **Beneficial mistaken for pest** - prevention: label beneficials with icon and name on the sheet; recovery: list active releases beside counts.
- **Resistance ignored because the spray worked** - prevention: strip updates after every pass and warns on same-mode streak; recovery: warning names a rotation.
- **Stale count read as current** - prevention: age chip and author on the card, "stale — may have moved"; recovery: walk or book a visit.
- **Control disabled with no reason** - prevention: blocked spray stays visible with label/WPS/rate row named; recovery: fix path linked.

## Emotional experience and pacing

- **Before:** alert, curious, slightly anxious after a windy week.
- **During:** the focus of diagnosis — counting, comparing, deciding.
- **After:** quiet pride when restraint is vindicated; resolve when treatment was justified.
- **Peak and ending:** saved crop at harvest is the peak; comparison card with a low resistance profile is the ending. Remove the feeling that a bug count is a verdict: the player should feel informed, not scolded.

## Juice and feedback moments

- **Threshold band settles** (level 1): marker steps to its band with band name and reason; reduced motion: static marker; sound: none.
- **Scouting record saved** (level 1): history row slides in, age chip resets; reduced motion: row appears; sound: soft pencil tick, opt-in.
- **Justified spray completes** (level 2): pressure falls to settled value, cost posts, resistance chip advances; reduced motion: final values; sound: short spray hiss, opt-in.
- **Season comparison opens** (level 3): three columns settle, resistance profile draws; reduced motion: final columns; sound: quiet harvest swell, opt-in.

## Open questions

- Does the student need raw counts, or is a band plus a noise word enough — when only wildlife chips currently carry confidence?
- Is a paid focused visit a meaningful choice when `scout_wildlife` is the only explicit paid visit?
- How early should resistance appear before it feels like a slow lesson, given the strip currently only describes history?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Each scouting record shows age, author and noise range; stale records marked.
- [ ] Threshold drawer shows degree-day, leaf-wetness and crop-value drivers separately.
- [ ] A spray preview shows label limits, rate, PHI/REI, WPS state and resistance increment.
- [ ] A beneficial release shows target guild, persistence and ending sprays.
- [ ] Resistance strip distinguishes observed history from projection.
- [ ] Season comparison shows all three programmes on the same axes.
- [ ] Pressure/threshold/resistance come from engine values; unpublished values show unavailable.
- [ ] No raw tool name, engine id or JSON on card or dialog; entities are named.
- [ ] Rate and zone counts bounded, unit-labelled and defaulted; out-of-label rate explained at the field.
- [ ] A spray ends in an in-dialog receipt; a test names it: below-threshold spray shows a negative net-benefit line before confirm.

## Core dependencies (out of scope)

- Degree-day accumulation, infection pressure, economic-threshold arithmetic, pest damage and resistance modelling are engine models; the UI displays outputs.
- Label constraints, WPS rules, coverage efficacy and product economics are engine rule sets.
- Beneficial suppression, weed seedbank effects, yield/grade loss and cash settlement are engine authority.
- Values the engine does not publish keep an honest unavailable state instead of a computed estimate.
