# Predatory mite release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-04-predatory-mite.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the prompt frames predatory mites as a 2,000¢/acre, 28-day living control for gray leaf spot, but the engine profile targets corn rootworm, so the disease-control fantasy cannot be wired honestly until the target changes; the dashboard also loses the disease signal before any UI can show it.

## What the prompt asks for

- Mites presented accurately: gray leaf spot (a disease, not an insect), 2,000¢/acre, 28 days, provisional 0.25 efficacy (lowest band).
- The difference between pest control and disease pressure management taught without pretending the mite is a fungicide.
- The lower efficacy made honest: band, suppression floor, more frequent scouting.
- The 28-day window, cap, duplicate rule and expiry visible.
- Comparison with a fungicide on cost, duration, residue and expected effect.
- Release linked to disease severity readings and harvest quality.
- Guided Farm "Leaf spots in Field 4" card under disease pressure, not in the pest list; planner, countdown, expiry reminder.
- Manual: shop beneficials, field Health tab with severity and release history, More Tools entries.
- AI cockpit: disease scouting, chosen beneficial, cost and follow-up severity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mite metadata (target, price, duration, band) | no | no | no | engine profile targets `corn_rootworm` (`beneficials.ts:49-56`); nothing projected (`protocol.ts:931-962`) |
| Gray leaf spot as the target | no | no | no | gray leaf spot exists as a pest profile (`pests.ts:377`); mite target does not match it |
| Disease card separate from pest card | partial | partial | no | pest desk groups by record kind (`pest-desk.tsx:675-699`); no separate disease panel |
| Disease severity and trend | partial | partial | no | `scout_field` computes `disease` (`field-work.ts:969-1005`); persisted entry keeps one `pressure` max and `focus` (`field-work.ts:917-957`) |
| "Living control (disease)" label | no | no | no | no such copy anywhere in `_astro/src` |
| Mite vs fungicide comparison | no | partial | no | triage lists spray values only (`pest-triage-wizard.tsx:150-157,276-282`) |
| 28-day countdown and expiry | partial | partial | no | `untilDay` stored (`beneficials.ts:196-201`); UI shows it only if a field matches (`pest-plan.ts:479-488`) |
| Suppression band provisional + floor | partial | partial | no | free-text band (`pest-plan.ts:483-486`); floor is engine-only (`beneficials.ts:66`) |
| Six-release cap / duplicate | no | no | no | engine-only (`beneficials.ts:151-154`, `field-work.ts:1744-1758`) |
| Scouting reminder before expiry | no | no | no | no reminder code for releases |
| History with observed outcome | no | no | no | record list only (`pest-desk.tsx:573-623`) |
| Harvest-quality link | no | no | no | no release reference in `harvest-attribution.ts` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The target is wrong for the promise. `predatory_mite.targetPestIds` is `['corn_rootworm']` (`beneficials.ts:49-56`), so a release on a field with gray leaf spot would either be refused by `beneficialTargetsCrop` (`beneficials.ts:316-326`) or suppress the wrong guild.
- Disease and pest are not separated in the persisted record: scouting writes one `pressure` maximum and `focus: 'pest'|'weed'` (`field-work.ts:917-957`) although the tool returns distinct `weeds`, `insects`, `disease` and `blightPressure` (`field-work.ts:969-1005`). `groupKindFor` then files it under `pressure`, not `disease` (`pest-plan.ts:86-96`).
- No disease-specific card exists; `pestDeskView` lists crop profiles including disease kinds (`observation.ts:841-882`), but the desk does not split them into an insect list and a disease list.
- The mite is not labelled as a disease control; the name suggests it eats insects, and nothing corrects that.
- The lowest band is not explained: `0.25` with provenance and the `MIN_SUPPRESSION = 0.4` floor (`beneficials.ts:66`) never appear in the UI.
- There is no fungicide comparison row with residue or duration.
- A flat result is not distinguishable: the UI has no `Severity held steady` vs `Severity improved` copy, and the scouting record keeps only the maximum pressure.
- Cap, duplicate, cash and expiry rejections are raw codes (`language.ts:5-31`).
- No scouting reminder is scheduled before the 28-day expiry.

## Proposed UX

- **Disease pressure card (Guided Farm, separate from the insect list):** `Gray leaf spot - moderate - spreading on Field 4`, a severity bar with the word, affected area if reported, and `What can I do?`.
- **Treatment comparison:** two cards side by side - `Predatory mites - living control (disease)` and `Fungicide` - with `¢/acre`, `days`, `band (provisional)`, `residue`, and a `Best when` line: "early, low severity, organic goal".
- **Mite card copy:** `Targets: gray leaf spot (a disease, not an insect)`, `2,000¢/ac`, `28 days`, `band 0.25 provisional - lower than a fungicide`, `some disease pressure may remain at full effect`.
- **Release dialog:** field, acres, `2,000¢/ac x 24 ac = 48,000¢`, cap meter, `Active until day 206 (28 days)`, and `Scout again before day 200 to judge the effect`.
- **Active card:** `Predatory mites - gray leaf spot - 12 of 28 days - band 0.25 - active`, with `Scout to check`.
- **Follow-up result:** `Severity improved` or `Severity held steady` as distinct labels, with the before/after numbers, never rounded up to a win.
- **History:** expired rows keep the observed severity change and a `Release again` action.
- **Empty state:** "No mites active. They target disease, last 28 days, and work best with regular scouting."

## Data and server needs

- Keep disease and pest signals separate in the scouting record: persist `weeds`, `insects`, `disease`, `blightPressure` and pest ids instead of one maximum (`field-work.ts:917-1005`).
- Add a `beneficials` block to `DeskViews` (`protocol.ts:931-962`) with species rows and per-field releases from `BENEFICIAL_PROFILES` and `activeBeneficialReleaseView` (`beneficials.ts:24-57,250-280`).
- Project the disease profile per field with severity and trend, not only the pest profile chips (`observation.ts:841-882`).
- Return the mismatch reason from `release_beneficials` (target ids, crop, field) rather than `{fieldId, beneficialId}` alone (`field-work.ts:1795`).
- Surface the suppression floor and provenance id (`beneficials.ts:66,230-245`) so the UI can label them.
- Map `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED` and `DUPLICATE_RELEASE` in `language.ts:5-31`.

## Accessibility

- Disease and pest panels are distinguished by headings and words, not colour alone.
- The band reads `provisional 0.25` with a source line and a short floor explanation.
- Tables have real headers and tabular numbers with units; severity bars carry text values.
- Charts of severity over time have data-table alternatives.
- Reduced motion removes pulses and bar animations without changing meaning.

## Player mental model and learnability

- **Prerequisites:** the student knows leaf spots signal a disease and that fungicides are one response.
- **Likely misconception:** beneficials are insects that eat pests. The disease card must be visually and verbally separate from the insect list.
- **First success:** see a gray leaf spot reading, compare mites with a fungicide, release, and watch severity stabilize.
- **Teaching order:** disease versus pest, the lower provisional band, the per-acre total, the 28-day window and extra scouting.
- **Safe practice:** the first use is guided and explicitly framed as a lower-efficacy option, with the organic journey linked.

## Usability risks

- **Expecting mites to eat aphids** - prevention: the release is offered from the disease card and labelled `Living control (disease)`; recovery: the comparison explains the target.
- **Rounding a flat result up to a win** - prevention: `Severity held steady` and `Severity improved` are distinct; recovery: history keeps the observed change.
- **Disappointment at low efficacy** - prevention: the band and floor are shown with provenance; recovery: a scouting reminder is scheduled before expiry.
- **Trusting the name over the target** - prevention: the target line names gray leaf spot explicitly; recovery: the post-release severity reading shows whether it moved.

## Emotional experience and pacing

- **Before:** concern - spots are spreading.
- **During:** careful, patient management with modest expectations.
- **After:** honest calm - stabilized is a result, not a failure.
- **Peak and ending:** the follow-up severity reading is the peak; the harvest-quality link is the ending. Remove hype - never sell the mite as a fungicide.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge appears with the 28-day expiry date; reduced motion: instant badge; sound: none.
- **Severity follow-up** (level 2): the severity bar updates with an explicit steady/improved label; reduced motion: instant bar; sound: none.
- **Comparison with fungicide** (level 1): cost, duration, band and residue line up side by side; reduced motion: same table; sound: none.

## Open questions

- Will students accept a lower-efficacy living control, or always pick the fungicide?
- Does the disease-versus-pest distinction land without a tutorial sentence?
- Is 28 days right for a disease that moves slowly?

## Acceptance criteria

- [ ] A student can tell that predatory mites target gray leaf spot, a disease, and not insects.
- [ ] The band is shown as provisional and lower than the chemical alternative, with provenance.
- [ ] Total cost and the 28-day expiry are visible before confirmation.
- [ ] Active releases and expired history are both inspectable.
- [ ] Cap, duplicate and cash errors are specific and non-destructive.
- [ ] The follow-up result distinguishes stable from improved.
- [ ] The release is linked to the harvest outcome in the journal.

## Core dependencies (out of scope)

- The predatory-mite profile must target gray leaf spot instead of corn rootworm, which is an engine/calibration change (`beneficials.ts:49-56`); until then the UI can only present a release that does not do what the prompt promises.
- Disease-pressure modelling, suppression and harvest settlement are core-owned (`beneficials.ts:335-383`); the UI presents the provisional band and observed severity.
- Cash-only purchasing is a catalog limitation; a lot picker appears only when real beneficial lots exist (`beneficials.ts:68-74`).
