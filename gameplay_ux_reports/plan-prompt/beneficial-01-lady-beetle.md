# Lady beetle release - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/beneficial-01-lady-beetle.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - lady beetles are a real release option with the prompt's numbers (1,800¢/acre, 30 days, 0.35 efficacy, soybean aphid) in the Pest desk planner and in the Crop protection compare drawer, and the release now previews and receipts through the generic action dialog; since the previous report the engine's per-field release view has been projected end to end into the protocol (`beneficials.ts:242-275` → `observe.ts:1290-1298` → `protocol.ts:3181-3190`), the planner now shows a per-species cap badge and a coverage marker on its target chips (`pest-desk.tsx:751-776`), the desk lists releases expiring within seven days (`pest-desk.tsx:704-721`), and the release dialog gained Review and Receipt stages (`action-dialog.tsx:470-560`). Still missing: the active-release card cannot name the species, field, days remaining or band; the cap badge counts releases farm-wide while the engine caps per field; the 0.35 band has no provisional tag, provenance or floor; the lot picker offers every inventory lot, and a matching beneficial lot is consumed *in addition to* the cash charge even when the player never picks it; there is no duplicate or wrong-target pre-check, no expiry date before commitment, no release history and no harvest link. The AI cockpit still shows the release tool name only.

## What the prompt asks for

- Lady beetles discoverable as field care with a clear target (soybean aphid), 1,800¢/acre, a 30-day window and a provisional 0.35 efficacy band with provenance.
- A few guided steps from scouting report to confirmed release, with per-acre × acres stated before commitment.
- The release as ongoing state: active releases on the field, target, days remaining, expected suppression and a floor below which suppression never drops.
- The six-release-per-field cap and the same-day duplicate rule enforced and explained without silent punishment.
- The spray comparison taught on cost, duration, target breadth, residue and pollinator trade-offs.
- A harvest-quality result the player can attribute back to the release.
- A staged dialog: pressure-showing field picker, read-only acres, an optional lot only when a beneficial lot exists, the total in one sentence, a per-field cap meter and an exact expiry date.
- Pressure card with severity words and a trend; beneficial cards with target chips and a "provisional estimate" tag; an active table sorted by days remaining; an empty state.
- Before commitment: total, cap, band with provenance and the spray alternative. After: ledger line, active row, field badge, journal entry, the next scouting change and a harvest delta.
- Rejected releases post no cash and no inventory and leave earlier releases intact; expiry is deterministic and visible; expired rows stay in history.
- An in-dialog receipt (species, field, total, expiry, release id, or "nothing charged") and a deal line such as "40 ac x 1,800¢ = 72,000¢ - covers soybean aphid - expires day 214".
- Unlock at the first scouting report; the first release fully guided; later releases add fields, overlapping species and cap management.
- Failure paths for no cash, no lot, cap, duplicate, wrong target and expired, each specific and non-destructive with a next action.
- Batch staging in the plan queue, a crew duty, and AI tool calls carrying cost and later scouting.
- Accessibility: text-labelled cards, real table headers, tabular units, provisional always paired with a source, data-table alternatives, reduced motion, Escape with a discard guard, 360 px without overflow, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Species offered with target, price, duration, efficacy | partial | partial | no | planner row `pest-desk.tsx:739-758`; catalogue `pest-plan.ts:840-876`; profile `beneficials.ts:22-29` |
| Target shown as a pest name | partial | partial | no | chips print raw ids `pest-desk.tsx:759-776`; names exist in `pests.ts:354-367` |
| Provisional tag, provenance and suppression floor | no | no | no | bare percentage `pest-desk.tsx:746-750`; floor `beneficials.ts:62-63`; provenance `beneficials.ts:231-240` unused in the UI |
| Per-acre × acres total before commitment | partial | partial | no | rate only in planner `pest-desk.tsx:746-750`; total in compare card `pest-desk.tsx:1429-1453,1348-1355`; dry-run `costCents` row `outcome-banner.tsx:596-609` |
| Field picker with pressure and read-only acres | no | no | no | field options are ids only `entity-options.ts:175-176`; missing acres become 0 `entity-choices.ts:59` |
| Optional lot only when a beneficial lot exists | no | no | no | every inventory lot offered `entity-options.ts:352-372`; `lotId` optional `action-fields.ts:337` |
| Active-release table: species, target, days left, band, status | no | partial | no | card `pest-desk.tsx:664-702`; record carries five fields `field-state.ts:282-289`; per-field view unrendered `protocol.ts:3181-3190` |
| Six-release cap per field, explained | partial | partial | no | farm-wide badges `pest-desk.tsx:648-657,724-737,751-757`; engine cap per field `beneficials.ts:148-154` |
| Same-day duplicate prevented before submit | no | partial | no | tool refusal `field-work.ts:1745-1758`; copy `language.ts:56`; no inline check |
| Expiry visible and expired rows kept | partial | partial | no | 7-day list `pest-desk.tsx:704-721`; engine alert `observe-alerts.ts:1145-1163`; no history table |
| Spray comparison with cost, duration, breadth | partial | no | no | `protectionCompare` `pest-plan.ts:1378-1442` rendered `pest-desk.tsx:1574-1604`; lady beetle wins for aphids `pest-desk.tsx:1425-1428` |
| Beneficial-versus-beneficial comparison | no | no | no | fixed wasp-versus-lacewing prose only `pest-plan.ts:939-966` |
| Harvest result traceable to the release | partial | partial | no | `harvest-attribution.ts:180-214`; release records hold no harvest link `field-state.ts:282-289` |
| Guided suggestion card from scouting | partial | no | no | generic scout suggestion `suggestions.ts:162-181`; objective `tutorial.ts:154-160` |
| AI release call with cost and later scouting beside it | no | no | partial | tool names only `decision-trace-panel.tsx:86-103`; `RunDetail.tsx:88-92` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The active-release card is still nearly anonymous. `BeneficialRelease` holds only id, beneficialId, releasedYearIndex, releasedDay and untilDay (`field-state.ts:282-289`), and the entity record has no field reference, so the card can only print a `BEN-n` id, "Targets: lady_beetle" and "expires day N" (`pest-desk.tsx:664-702`). It has slots for status, band, duration and total (`pest-desk.tsx:671-700`) but the release record carries none of them, so they never render.
- (fixed) The engine's per-field view with `targetPestIds`, `daysRemaining` and `suppression` (`beneficials.ts:242-275`) is now projected through `observe.ts:1290-1298` and `protocol.ts:3181-3190` into `desks.beneficials.releases` (`observation.ts:3537-3566,3854-3869`). It is still not consumed: `beneficialCatalogue` reads only profiles, cap and tool (`pest-plan.ts:840-876`), so no card shows days remaining.
- The cap is still farm-wide. The header badge divides all release records by the cap (`pest-desk.tsx:648-657`), the planner repeats it (`pest-desk.tsx:724-737`) and the per-species badge counts matching releases on every field (`pest-desk.tsx:751-757`; `pest-plan.ts:902-925`), while the engine counts active releases on the chosen field (`beneficials.ts:148-154`). A player can be told "6 of 6" for lady beetles when the field they are about to treat has none.
- (new) The cap copy claims field scope it does not have: "Cap reached for this field" is rendered from the farm-wide per-species count (`pest-desk.tsx:777-781`).
- (new) The coverage marker cannot light. Planner chips show "· released" only when a release's targets intersect the profile's pest ids (`pest-plan.ts:910-916`), but a release record's targets are its species link (`pest-plan.ts:610-628`; `records.ts:170-186`), e.g. `lady_beetle`, never `soybean_aphid`. Every chip stays neutral even with an active lady-beetle release.
- (new) The "Plan a release" rows are inert: they are plain `div`s with no action, button or field selection (`pest-desk.tsx:739-784`), so nothing can actually be planned from the panel that promises it.
- The efficacy band has no provisional tag, source line or floor. The planner prints `35% efficacy` as settled (`pest-desk.tsx:746-750`); provenance is only computed engine-side (`beneficials.ts:231-240`) and appears as a raw `provenanceId` row after a release (`field-work.ts:1783`). `MIN_SUPPRESSION` (`beneficials.ts:62-63`) has no UI copy, and for the current bands (1 − efficacy = 0.6 to 0.75) the 0.4 floor never binds, so copy promising "never below 40%" would overstate the suppression actually delivered.
- The lot picker is dishonest. `lotId` lists every inventory lot (`entity-options.ts:352-372`), and a release with an unrelated lot fails only at the tool with `INSUFFICIENT_INVENTORY` (`beneficials.ts:155-164`; `language.ts:658-659`).
- (new) A beneficial lot is auto-consumed *and* cash is charged. When no lot is picked, `releaseBeneficials` still finds the first `beneficial:lady_beetle` lot and decrements it (`beneficials.ts:155-167,198`) while posting the full cash cost (`beneficials.ts:168-197`); the form never says a lot will be taken. The prompt expects "cash or lot charged", not both.
- Missing acreage still reads as zero: `fieldChoices` uses `numberIn(record, ['acres']) ?? 0` (`entity-choices.ts:59`), so the triage preview can say 0 ac for a field with an unknown acreage; the release form itself shows no acres at all.
- The same-day duplicate is only a post-submit refusal (`field-work.ts:1745-1758`), never an inline warning that the existing release is still active.
- (fixed in part) The release dialog is no longer a bare form: Review runs a dry run and Receipt shows the settled cost line (`action-dialog.tsx:470-560,984-1008`). But the total only appears inside the Review details as `costCents` (`outcome-banner.tsx:596-609`), not in the form, and the expiry date is still absent before commitment.
- (fixed in part) Expiry is no longer only a three-day engine alert: the desk lists releases expiring within seven days (`pest-desk.tsx:704-721`). There is still no countdown, no "expiring" status and no expired history row with a re-release action; the engine alert remains three days and offers only an `enablingTool` string (`observe-alerts.ts:1145-1163`).
- (new) The release window can be silently truncated. `untilDay` is clamped to day 365 (`beneficials.ts:183`) and releases do not cross the year (`beneficials.ts:73-84`), yet the planner always prints "30 d" (`pest-desk.tsx:746-750`); a late-season release gets fewer days with no warning and no expiry date on screen.
- The guided flow is still a generic "Scout the field" suggestion (`suggestions.ts:162-181`) plus a tutorial objective (`tutorial.ts:154-160`), not an "Aphids in Field 3 → compare → release" card; the first release is not specially guided.
- No harvest-quality attribution back to the release: `attributeLosses` only sums factors on linked pest/disease/weed/alert records (`harvest-attribution.ts:10-12,180-214`), and a beneficial record matches neither the stress kind nor a field link.
- (new) Discovery is split: the release lives in the action catalog under the `animals` verb (`action-catalog.ts:1015-1025`), there is no Shop → Field supplies → Beneficials surface, and the More Tools Pests group (`office-dialog.tsx:162-167`) is the only index entry.

## Proposed UX

- **Pest-pressure card**: `🐞 Soybean aphid · Field 3 · pressure 0.32 · above threshold 0.18` with a severity word, the trend only when a prior scouting exists, and one `What can I do?` button that opens the planner with the field preselected.
- **Beneficial card** for lady beetles: name, target chip `Soybean aphid`, `1,800¢/acre`, `30 days`, `0.35 efficacy · provisional estimate` with a provenance line (`beneficial-lady-beetle-release-band`), a suppression floor sentence that matches the actual 0.65 residual, and a `Why this one` line when the field shows its target.
- **Release dialog**: field summary (`Field 3 · soybean · 40 ac`), read-only acres, `1,800¢/acre x 40 ac = 72,000¢` as one live sentence, `2 of 6 releases used on this field · next expires day 209`, `Covers soybean aphid · expires day 214 (30 days, or day 365 late-season)`, then an optional lot section that appears only when a `beneficial:lady_beetle` lot exists, labelled with quantity and stating whether it replaces cash or is taken as well.
- **Cap and duplicate pre-checks**: the Release button disabled with a visible reason and alternative (`This field has 6 active releases; the earliest expires day 209` / `You released lady beetles here today - the existing release is still active`), never a silent refusal.
- **Active-release table** on the field, fed by `desks.beneficials.releases`: species, target, released, expires, days left, suppression with floor note, status chip (active / expiring / expired) and `Scout to check`; expired rows stay greyed with `Release again`.
- **Plan tray batch**: each field row shows acres, total and cap count with a running grand total, then one submit.
- **Receipt**: `Lady beetles · Field 3 · 72,000¢ charged · expires day 214 · release BEN-12` or `Nothing charged - duplicate release`.
- **Spray comparison** beside the release: cost/acre, duration, target breadth, residue note and pollinator warning when the field is in bloom with hives nearby.
- **Empty state**: "No beneficials active on this field. Scout to see whether a release is worth it."
- Primary flow: scouting card → planner → lady beetle card → field → total and cap → confirm → receipt → active table → later scouting shows the pressure change and the harvest note links back.

## Data and server needs

- Render `desks.beneficials.releases` (`protocol.ts:3181-3190`): fieldId, id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool. The data is already served; only the UI is missing.
- Carry cost, acres, per-acre rate and expiry on the release record or its entity projection (`field-state.ts:282-289`; the tool already returns cost, acres, release id and suppression at `field-work.ts:1771-1795`).
- Publish a per-field active count and nearest expiry instead of a farm-wide list, or compute it from the served releases.
- Expose pest ids present per field and the scouting day so target coverage and staleness can be computed honestly (`protocol.ts:3621-3639` has neither).
- Filter `lotId` options to `beneficial:<id>` lots, or hide the picker when none exist, and state whether the lot replaces cash.
- Publish the provisional band and provenance id (`beneficials.ts:231-240`) on the catalogue profile (`observe.ts:363-374`).
- Link harvest lots to the releases active on their field at harvest attribution, or publish a per-field release history the journal can reference.
- AI cockpit: per-call result fields (cost, release id, suppression after) in the decision trace and a field-scoped pressure series for the later scouting comparison.

## Accessibility

- The beneficial picker should be a list of cards with text labels, and the selected species marked with text, not a colour ring; today species are chosen in a generic select (`entity-options.ts:234-240`).
- Tables use real headers and right-aligned tabular numbers with units: ¢/acre, ¢ total, days, %.
- Efficacy is always paired with the word "provisional" and the source line; never a bare percentage (`pest-desk.tsx:746-750` is the violation).
- The pressure meter already has `role="progressbar"` with `aria-valuetext` (`pest-desk.tsx:1696-1714`); any pressure chart needs a data-table alternative.
- Reduced motion removes badge pulses and bar tweens; the expiry chip is static.
- Escape closes the planner and release dialogs with a discard guard (`action-dialog.tsx:262-271`), and focus returns to the scouting card.
- At 360 px the cards, cap meter and table rows stack without horizontal overflow; each card and the Release button keep a 44 px target; axe clean with the release dialog open. This was not runtime-verified in this audit.

## Player mental model and learnability

- **Prerequisites:** the student knows aphids damage crops and that spraying is one response to a pest.
- **Likely misconception:** a beneficial release wipes out the pest. Suppression is floored and capped by efficacy (`beneficials.ts:277-299`), so the active-release panel must show residual pressure in plain words, not just an efficacy number.
- **First success:** scout a soybean field with aphids, compare lady beetles with a spray, release on one field and see the active badge with days remaining.
- **Teaching order:** scouting, reading pressure, comparing treatments, the 1,800¢/acre total, then the 30-day window and cap.
- **Safe practice:** the first release is guided after the first scouting report, and a planned release in the plan tray can be cancelled without charge.

## Usability risks

- **Confirming without seeing the total** - prevention: the dialog states acres times per-acre price as one sentence that updates with the field; recovery: the plan tray allows cancellation before submit.
- **Hitting the six-release cap** - prevention: a per-field meter reads "2 of 6 releases used" with the nearest expiry before confirm; recovery: the refusal links to the release list and the nearest expiry.
- **Duplicate same-day release** - prevention: existing releases appear in the picker and disable the button with the reason; recovery: the duplicate message names the active release and charges nothing.
- **Trusting the efficacy band as exact** - prevention: the band is tagged "provisional estimate" with provenance and the floor explained; recovery: post-release scouting shows the observed change beside the release.
- **A missing acres value read as zero** - prevention: if the field record has no acreage the dialog says "acres not available" and blocks Release; recovery: the field card links to the field detail.
- **A greyed species with no reason** - prevention: each disabled card carries its one-line cause ("no soybean aphid in this field") and a scout action; recovery: "Scout again" refreshes the picker.
- **Paying twice** - prevention: the lot section says whether a lot replaces or adds to the cash charge; recovery: the receipt itemises both cash and lot movement.
- **The cap meter read as remaining budget** - prevention: it says "2 of 6 releases used on this field" with the nearest expiry date; recovery: the release list shows which one expires first.

## Emotional experience and pacing

- **Before:** curiosity - can I solve this without a spray?
- **During:** deliberate choice-making - scouting, comparing, budgeting, with the total always visible.
- **After:** quiet pride if pressure falls, honest reflection if it does not; the outcome is shown, never rounded up.
- **Peak and ending:** the pressure-drop scouting report is the peak; the harvest-quality delta linked back to the release is the ending. Remove gambling - the provisional band must set expectations before the buy.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge pulses onto the field row with days remaining; reduced motion: instant badge; sound: a soft wing flick, opt-in.
- **Pressure falls** (level 2): the pest bar drops a severity label and the release row marks `observed ↓`; reduced motion: instant bar; sound: none.
- **Expiry reminder** (level 1): a calm chip, "expires in N days", with Scout / Release again; reduced motion: the same chip; sound: none.

## Open questions

- Do students understand a floored suppression without a chart, especially when the floor is not the binding limit for any current species?
- Is the lady beetle's 30-day window long enough for a student to see the effect in one season, and what should the UI say when the window is cut at day 365?
- Should cash-only purchasing be stated up front, or should the dialog always explain what a beneficial lot would change?

## Acceptance criteria

- [ ] A student can go from a scouting report to a confirmed release without reading JSON or a tool name.
- [ ] The release preview states the per-acre price, the acres and the total before confirmation, and the total updates when the field changes.
- [ ] Active releases are visible with species, field, target pest, days remaining and suppression band, read from the served per-field view.
- [ ] The six-release cap and same-day duplicate are explained, non-destructive and recoverable, and the cap is counted per field.
- [ ] The efficacy band is labelled provisional with its provenance and the suppression floor is explained without overstating it.
- [ ] Expired releases remain inspectable in history with the observed outcome and a re-release action.
- [ ] The harvest result can be traced back to the release in the journal.
- [ ] A field with a missing acreage or an unbound lot is explained, not silently released or read as 0.
- [ ] The receipt states the species, field, total charged, expiry and release id, or "nothing charged".
- [ ] A beneficial lot is never taken without the dialog saying so, and never in addition to cash without disclosure.
- [ ] At 360 px the planner and release dialog do not overflow horizontally, and axe is clean with the dialog open.
- [ ] A test fails if the release card prints a raw species id as a target, if the cap copy says "this field" while counting farm-wide, or if a lot picker lists non-beneficial lots.

## Core dependencies (out of scope)

- Pest-pressure modelling, suppression arithmetic and the harvest-quality link live in the core; the UI can only present the profile's provisional band and the observed outcomes.
- A catalog product row for beneficials would be needed for true inventory-based purchasing; until then the UI must state that the release is cash-based and explain when a beneficial lot is taken.
