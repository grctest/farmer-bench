# Lady beetle release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-01-lady-beetle.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models a 1,800¢/acre, 30-day lady beetle release against soybean aphid with a six-release cap and a suppression floor, and the Pest desk lists release records with per-acre totals, but there is no species picker, no target-aware planner, no cap meter and no harvest-quality link.

## What the prompt asks for

- Lady beetles discoverable with a clear target (soybean aphid), 1,800¢/acre, 30 active days and a provisional 0.35 efficacy band.
- A scouting report -> confirmed release flow with per-acre × acres total shown before commitment.
- The living release as ongoing state: field, target, days remaining, expected suppression and the floor.
- The six-release-per-field cap and same-day duplicate enforced and explained, never silent.
- The spray comparison taught: cost, duration, target breadth, residue, pollinator trade-off.
- A harvest-quality result the player can attribute back to the release.
- Guided Farm suggestion card, planner, "Release confirmed" card and expiry reminder.
- Manual: Shop -> Field supplies -> Beneficials, field Pests tab history, More Tools entries, lot picker only when a lot exists.
- AI cockpit: scouting calls, chosen species, per-acre cost, release result and later harvest effect in the timeline.
- Failure paths: no cash, no lot, cap reached, duplicate, wrong target, expired release.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Species metadata (target, price, duration, band) | no | no | no | exists only in the engine (`beneficials.ts:24-32`); not in `DeskViews` (`protocol.ts:931-962`) |
| Target pest identification | partial | partial | partial | pest groups and profile chips (`pest-desk.tsx:675-699`), not tied to a beneficial |
| Release from a scouting report | no | partial | partial | `scout_field` is curated (`action-catalog.ts:115-123`); `release_beneficials` is a specialist form (`field-work.ts:1720-1798`) |
| Per-acre × acres total preview | partial | partial | partial | release records parsed with per-acre and total (`pest-plan.ts:451-501`); no pre-commit preview |
| Active release state | partial | partial | no | active view exists in engine (`beneficials.ts:250-280`); UI shows record fields only (`pest-desk.tsx:573-623`) |
| Days remaining / expiry | partial | partial | no | `untilDay` is a stored field (`beneficials.ts:196-201`); card shows it only if reported (`pest-plan.ts:479-488`) |
| Suppression band labelled provisional | partial | partial | no | parsed from record text (`pest-plan.ts:483-486`); provenance only in catalog registers (`source-register.ts:1455-1466`) |
| Six-release cap meter | no | no | no | cap enforced in `beneficials.ts:151-154`; no UI count |
| Same-day duplicate explanation | no | no | no | refused in `field-work.ts:1744-1758`; `language.ts:5-31` has no `DUPLICATE_RELEASE` copy |
| Spray comparison | no | partial | no | triage wizard compares rows (`pest-triage-wizard.tsx:276-282`) but not duration, breadth, residue or pollinators for beneficials |
| Pollinator / residue note | partial | partial | no | bloom warning only (`pest-triage-wizard.tsx:224-243`) |
| Harvest-quality attribution | no | no | no | harvest attribution exists (`harvest-attribution.ts`); no release link |
| Lot picker when a lot exists | no | no | no | `lotId` accepted (`field-work.ts:1740,1764`); no UI lot picker |
| Guided suggestion / expiry reminder | no | no | no | suggestions only include a pest-scout card (`suggestions.ts:158-170`) |
| AI decision visibility | no | no | partial | tool names in the trace (`decision-trace-panel.tsx:114-150`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No beneficial knowledge reaches the client. `BENEFICIAL_PROFILES` lives in `beneficials.ts:24-57` and `TurnContext` has no beneficial field (`protocol.ts:1191-1219`), so the UI cannot show target chips, price per acre, duration or band without hard-coding them.
- The release verb is a raw form. `release_beneficials` is not in `DEFINITIONS` (`action-catalog.ts:42-1180`) and appears only through the specialist fallback (`action-catalog.ts:1248-1266`); `beneficialId` is free text (`field-work.ts:1732-1738`).
- There is no pre-commit total. The engine charges `field.acres * 1800` (`beneficials.ts:170-172`), but the form does not show acres or the product.
- The cap and duplicate rules are invisible until rejection: `RECORD_CAP_EXCEEDED` (`beneficials.ts:151-154`) and `DUPLICATE_RELEASE` (`field-work.ts:1744-1758`) have no plain-language copy in `language.ts:5-31`.
- The active-release card is a record dump, not a living state: no sorted-by-days table, no status chip, no suppression floor sentence (`pest-desk.tsx:573-623`).
- Scouting collapses its signal. `scout_field` returns separate `weeds`, `insects`, `disease` and `expectedLossPct` (`field-work.ts:969-1005`), but the persisted entry keeps one `pressure` maximum and a `pest`/`weed` focus (`field-work.ts:917-957`), so the desk cannot show an aphid-specific trend.
- No harvest attribution: the suppression factor feeds quality in the engine (`beneficials.ts:335-383`), yet no UI line links a release to the harvest result.
- There are no beneficial product rows in the catalog, so the lot picker should not appear at all; `beneficialInputProductId` exists (`beneficials.ts:68-74`) but nothing in `_astro` mentions it.
- No teaching copy: no hint, tutorial or glossary entry for beneficials (`hints.ts:12` mentions scouting only).

## Proposed UX

- **Aphid pressure card (Guided Farm):** `Soybean aphid - moderate - rising since day 84`, a bar with the severity word, and two verbs: `Scout again` and `Treat`.
- **Treatment planner:** three rows - `Lady beetles`, `Spray`, `Wait` - each with cost, target chips, duration and a band tagged `provisional`. Lady beetles show `1,800¢/ac x 42 ac = 75,600¢`, `30 days`, `targets: soybean aphid`, the floor sentence "some pressure may remain even at full effect", and a provenance line.
- **Release dialog:** field summary, read-only acres, per-acre price, computed total, cap meter `2 of 6 releases used on this field`, expected window with the expiry date, and a lot picker only if a matching lot exists.
- **Active release card:** `Lady beetles - soybean aphid - 18 of 30 days - suppression band 0.35 (provisional) - active`, with `Scout to check` and `Release again` disabled while active today.
- **Cap and duplicate messages:** "This field already has 6 active releases; the nearest expiry is day 212." / "You already released lady beetles here today. The existing release is still active - no charge was made."
- **Expiry reminder:** a calm chip `Expires in 3 days` with `Scout now` / `Release again`.
- **Harvest link:** in the harvest journal line, `Lady beetle release R-14 was active on this field for 26 of 30 days; pest quality 0.72`.
- **Empty state:** "No beneficials active on this field. Scout to see whether a release is worth it."
- **Primary flow:** scout -> pressure card -> planner -> total and cap -> confirm -> badge -> rescout -> expiry decision.

## Data and server needs

- Add a `beneficials` block to `DeskViews` (`protocol.ts:931-962`): published species rows (id, name, target pest ids and names, efficacy band, provenance id, cents/acre, persistence days) from `BENEFICIAL_PROFILES` (`beneficials.ts:24-57`), plus per-field active releases (`id, beneficialId, targetPestIds, daysRemaining, suppression, status`) from `activeBeneficialReleaseView` (`beneficials.ts:250-280`).
- Project the per-field cap count and nearest expiry so the meter is real, not inferred (`beneficials.ts:63,151-154`).
- Expose scouting detail: keep `weeds`, `insects`, `disease`, `expectedLossPct` and pest ids in the scouting record rather than one maximum (`field-work.ts:917-1005`).
- Return preview fields from `release_beneficials`: acres, cents/acre, total, cap before/after, expiry date and suppression before/after (`field-work.ts:1770-1794`).
- Map `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `NO_ACTIVE_CROP` and `DUPLICATE_RELEASE` to plain copy in `language.ts:5-31`.
- Carry a release id into the harvest record so the journal can attribute quality (`harvest-attribution.ts` already groups harvest records).

## Accessibility

- The species picker is a list of cards with full pest names and text labels, keyboard reachable, the chosen card marked with `aria-pressed` and a visible `Selected` word, never colour alone.
- Tables use real headers, right-aligned tabular numbers and units (`¢/acre`, `¢ total`, `days`).
- Efficacy always reads `provisional 0.35` plus a source line, never a bare percentage.
- Pressure-over-time has a data-table alternative; the countdown is a date and days remaining, not only a ring.
- Reduced motion removes badge pulses and bar tweens; the information is unchanged.

## Player mental model and learnability

- **Prerequisites:** the student knows aphids damage crops and that spraying is one response.
- **Likely misconception:** a release wipes out the pest. The card must show the floored suppression and "some pressure may remain".
- **First success:** scout a soybean field with aphids, compare lady beetles with a spray, release, and see the active badge with days remaining.
- **Teaching order:** scouting, reading pressure, comparing treatments, the per-acre total, then the 30-day window and the cap.
- **Safe practice:** the first release is guided after the first scouting report; a staged release in the plan queue can be cancelled without charge.

## Usability risks

- **Confirming without seeing the total** - prevention: the dialog states acres × per-acre price explicitly; recovery: the plan queue allows cancellation before submit.
- **Hitting the six-release cap** - prevention: the meter reads `2 of 6` before confirm; recovery: the refusal lists releases and the nearest expiry.
- **Duplicate same-day release** - prevention: today's release appears in the planner; recovery: the message names the active release and charges nothing.
- **Trusting the band as exact** - prevention: `provisional estimate` plus provenance; recovery: post-release scouting shows the observed change.

## Emotional experience and pacing

- **Before:** curiosity - can I solve this without a spray?
- **During:** deliberate choice-making - scouting, comparing, budgeting.
- **After:** quiet pride if pressure falls, honest reflection if it does not.
- **Peak and ending:** the pressure-drop scouting report is the peak; the harvest-quality line tied to the release is the ending. Remove gambling by setting expectations up front.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge settles onto the field card with `30 days`; reduced motion: instant badge; sound: soft wing flick, opt-in.
- **Pressure falls** (level 2): the aphid bar drops a severity word and the trend arrow flips; reduced motion: instant bar; sound: none.
- **Expiry reminder** (level 1): a calm chip, not an alarm; reduced motion: same; sound: none.

## Open questions

- Do students understand a floored suppression without a chart?
- Is 30 days long enough to see an effect inside one season?
- Should cash-only purchasing be stated up front or only when a lot picker would have appeared?

## Acceptance criteria

- [ ] A student can go from a scouting report to a confirmed release without reading JSON or a tool name.
- [ ] The preview states per-acre price, acres and total before confirmation.
- [ ] Active releases show target, days remaining and suppression band.
- [ ] The cap and same-day duplicate are explained, non-destructive and recoverable.
- [ ] The efficacy band is labelled provisional with provenance.
- [ ] Expired releases remain inspectable in history.
- [ ] The harvest result can be traced back to the release in the journal.

## Core dependencies (out of scope)

- Pest-pressure modelling, suppression arithmetic and the harvest-quality link are core-owned (`beneficials.ts:316-383`); the UI presents the provisional band and observed outcomes.
- Beneficial product rows do not exist in the catalog, so purchasing stays cash-only until real lots exist (`beneficials.ts:68-74`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
  - shop species cards
- **Still open** (this report's own Gaps):
  - No beneficial knowledge reaches the client. `BENEFICIAL_PROFILES` lives in `beneficials.ts:24-57` and `TurnContext` has no beneficial field (`protocol.ts:1191-1219`), so the UI cannot show target chips, price per acre, duration or band without hard-coding them. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - The release verb is a raw form. `release_beneficials` is not in `DEFINITIONS` (`action-catalog.ts:42-1180`) and appears only through the specialist fallback (`action-catalog.ts:1248-1266`); `beneficialId` is free text (`field-work.ts:1732-1738`). - _likely addressed - verify_ (wave: "species verbs")
  - There is no pre-commit total. The engine charges `field.acres * 1800` (`beneficials.ts:170-172`), but the form does not show acres or the product. - still open
  - The cap and duplicate rules are invisible until rejection: `RECORD_CAP_EXCEEDED` (`beneficials.ts:151-154`) and `DUPLICATE_RELEASE` (`field-work.ts:1744-1758`) have no plain-language copy in `language.ts:5-31`. - still open
  - The active-release card is a record dump, not a living state: no sorted-by-days table, no status chip, no suppression floor sentence (`pest-desk.tsx:573-623`). - still open
  - Scouting collapses its signal. `scout_field` returns separate `weeds`, `insects`, `disease` and `expectedLossPct` (`field-work.ts:969-1005`), but the persisted entry keeps one `pressure` maximum and a `pest`/`weed` focus (`field-work.ts:917-957`), so the desk cannot show an aphid-specific trend. - still open
  - No harvest attribution: the suppression factor feeds quality in the engine (`beneficials.ts:335-383`), yet no UI line links a release to the harvest result. - still open
  - There are no beneficial product rows in the catalog, so the lot picker should not appear at all; `beneficialInputProductId` exists (`beneficials.ts:68-74`) but nothing in `_astro` mentions it. - still open
  - No teaching copy: no hint, tutorial or glossary entry for beneficials (`hints.ts:12` mentions scouting only). - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: `beneficialCatalogue`/`beneficialPlanner`/`beneficialComparison` now read the published profiles (`pest-plan.ts:840-960`; `pest-desk.tsx:15-18`) and a `release_beneficials` catalog entry exists (`action-catalog.ts:979`); the tool still takes a free-text `beneficialId` (`field-work.ts:1723-1752`), no `language.ts` copy was found for `RECORD_CAP_EXCEEDED`/`DUPLICATE_RELEASE`, and no harvest-attribution or teaching line was found.
