# Lady beetle release - gameplay UX prompt

> Adapted from `prompts/plan-prompt/beneficial-01-lady-beetle.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I scouted my beans, saw aphids, and sent in lady beetles instead of reaching for a spray." The player feels like a thoughtful grower who reads the field, picks a living treatment and watches the harvest reward the choice.

## Goals

- Make the lady beetle discoverable as a field-care option with a clear target (soybean aphid), a 1,800¢ per-acre price, a 30-day active window and a provisional 0.35 efficacy band.
- Let the player go from a scouting report to a confirmed release in a few guided steps, with the per-acre × acres total shown before commitment.
- Show the living release as an ongoing state: active releases on the field, target pest, days remaining, expected suppression and a floor below which suppression never drops.
- Enforce and explain the six-release-per-field cap and the same-day duplicate rule without punishing the player silently.
- Teach the comparison with spraying: cost, duration, target breadth, residue and pollinator trade-offs.
- End with a harvest-quality result the player can attribute back to the release.

## Where it appears

- **Guided Farm:** a "Aphids in Field 3" suggestion card generated from scouting; a treatment planner comparing lady beetles with sprays; a "Release confirmed" card with days remaining; an expiry reminder.
- **Manual:** Shop → Field supplies → Beneficials; field detail → Pests tab with the release history; More Tools index entries for scout field and release beneficials; inventory lot picker when a beneficial lot exists.
- **AI cockpit:** the model's scouting calls, chosen beneficial, per-acre cost, release result and the later harvest-quality effect in the run timeline.

## Core loop

1. The player scouts a field and sees aphid pressure with a severity label.
2. They open the treatment planner and compare lady beetles with available sprays: cost, target, duration, efficacy band and side effects.
3. They pick lady beetles, choose the field and review the cost preview (1,800¢ × acres), the active-release count against the cap and the expected 30-day window.
4. They confirm; the field shows an active release badge with days remaining and suppression.
5. They scout again later to see pressure fall, or get an expiry reminder and decide whether to re-release.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field → Pests tab, Guided Farm card | Field | Pressure report by pest with severity and treatment links |
| Open treatment planner | Scouting report → "Treat" | Field preselected | Side-by-side options with cost and duration |
| Release lady beetles | Planner → "Release" | Field, acres (read-only), optional source lot | Dated release written; cash or lot charged; active badge appears |
| View active releases | Field → Pests tab | None | Species, target, days remaining, suppression band, release id |
| Compare with spray | Planner | None | Toggle between beneficial and chemical view |
| Cancel a planned release | Plan queue before submit | Planned action | Nothing is charged |

- Release is a staged dialog: the field is a picker showing its pest pressure, acres are read-only from the field record, and the optional source lot appears only when a beneficial lot exists - the total is computed and stated ("1,800¢/acre x 40 ac = 72,000¢"), the cap meter reads "2 of 6 releases used", and the window shows an exact expiry date, not just "30 days".

## Screens and panels

- **Pest pressure card:** each pest with a bar, a plain label (light / moderate / heavy), the trend arrow versus last scouting and a "What can I do?" action.
- **Beneficial picker:** cards for each available species with target pest chips, price per acre, duration, efficacy band with a "provisional estimate" tag and a short provenance line.
- **Release dialog:** field summary, acreage, per-acre price, computed total, cap meter ("2 of 6 releases used on this field"), expected window, and an optional lot picker that appears only when a beneficial lot exists.
- **Active releases panel:** a table sorted by days remaining: species, target, released on, expires on, suppression band, and a status chip (active / expiring / expired).
- **Empty state:** "No beneficials active on this field. Scout to see whether a release is worth it."

## Feedback and consequences

- **Before commitment:** total cost (per-acre price multiplied by acres, stated explicitly), the cap count, the expected suppression band with provenance, and what a spray would cost instead.
- **After commitment:** a ledger line, an active-release row, a field badge and a journal entry. The next scouting report shows the pressure change; the harvest summary shows the quality or yield delta.
- A rejected release posts no cash and no inventory and leaves the previous releases intact.
- Expiry is deterministic and visible: an "expires in N days" chip, then an "expired" row kept in history so the player can learn from it.
- Suppression is driven by the strongest active release and is floored, so the UI never promises elimination; it shows a minimum residual pressure in plain language.
- **In-dialog receipt:** the release ends with a receipt - species, field, total charged, expiry date and release id kept in the history - and a rejected release shows a receipt of nothing charged.
- **Deal visible before commitment:** the dialog reads "40 ac x 1,800¢ = 72,000¢ - covers soybean aphid - expires day 214", with the suppression band tagged "provisional estimate", so the total, the target and the window are on screen before the button.

## Progression and unlocks

- Unlocks with the first scouting report that finds a target pest. The first release is fully guided; later releases add choices (multiple fields, overlapping species, cap management).
- As the player grows different crops, more beneficial species appear in the picker with different targets, teaching that biological control is crop- and pest-specific.

## Failure and recovery

- **Not enough cash:** show the shortfall and the per-acre total; offer to scout a smaller field or sell something.
- **No lot available:** explain that the release is cash-only in this run instead of showing a dead lot picker.
- **Release cap reached:** "This field already has 6 releases. Wait for one to expire or use a different field." with a link to the release list.
- **Duplicate release:** "You already released lady beetles on this field today. The existing release is still active." and no charge.
- **Wrong target:** the picker greys out species whose target is not present, with a one-line reason.
- **Expired release:** stays in history labelled expired; the next action is "Scout again" or "Release again".

## Workers and automation

- Releases can be staged in the plan queue and executed as a batch, so a crew duty or AI turn can carry several fields in one round.
- In the crew panel, a "release beneficials" duty shows the field, species and cost when scheduled.
- In the AI cockpit, each release is a visible tool call with its cost, and the model's later scouting results are linked beside it so a viewer can judge the decision.

## Accessibility and comfort

- The beneficial picker is a list of cards with text labels, not colour-coded tiles; each card is keyboard reachable and the chosen one is marked with text.
- Tables use real headers and right-aligned, tabular numbers with units (¢/acre, ¢ total, days).
- Efficacy is always paired with the word "provisional" and a source line, never shown as a bare percentage.
- Charts of pressure over time have a data table alternative.
- Reduced motion removes badge pulses and bar animations.
- Escape closes the planner and release dialogs with a discard guard, and focus returns to the scouting card.
- At 360 px the beneficial cards, cap meter and table rows stack with no horizontal overflow; each card and the Release button keep 44 px targets, and axe is clean with the release dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows aphids damage crops and that spraying is one response to a pest.
- **Likely misconception:** a beneficial release wipes out the pest. Suppression is floored, so the active-release panel must show a minimum residual pressure instead of promising elimination.
- **First success:** scout a soybean field with aphids, compare lady beetles with a spray, release on one acre-set and see the active badge.
- **Teaching order:** scouting, reading pressure, comparing treatments, the 1,800¢ per-acre total, then the 30-day window and cap.
- **Safe practice:** the first release is fully guided after the first scouting report, and a planned release in the plan queue can be cancelled without charge.

## Usability risks

- **Confirming without seeing the total** - prevention: the dialog states acres times per-acre price explicitly; recovery: the plan queue allows cancellation before submit.
- **Hitting the six-release cap** - prevention: the cap meter reads "2 of 6 releases used" before confirm; recovery: the refusal links to the release list and nearest expiry.
- **Duplicate same-day release** - prevention: existing releases appear in the picker; recovery: the duplicate message names the active release and charges nothing.
- **Trusting the efficacy band as exact** - prevention: the band is tagged "provisional estimate" with a provenance line; recovery: post-release scouting shows the observed change.
- **A missing acres value read as zero** - prevention: if the field record has no acreage the dialog says "acres not available" and blocks Release; recovery: the field card links to the field detail.
- **A greyed species with no reason** - prevention: each disabled card carries its one-line cause ("no soybean aphid in this field") and a scout action; recovery: "Scout again" refreshes the picker.
- **The cap meter read as remaining budget** - prevention: it says "2 of 6 releases used" with the nearest expiry date; recovery: the release list shows which one expires first.

## Emotional experience and pacing

- **Before:** curiosity - can I solve this without a spray?
- **During:** deliberate choice-making - scouting, comparing, budgeting.
- **After:** quiet pride if pressure falls, honest reflection if it does not.
- **Peak and ending:** the pressure-drop scouting report is the peak; the harvest-quality delta linked back to the release is the ending. Remove gambling - the provisional band must set expectations.

## Juice and feedback moments

- **Release confirm** (level 2): the release badge pulses onto the field with days remaining; reduced motion: instant badge; sound: soft wing flick, opt-in.
- **Pressure falls** (level 2): the pest bar drops a severity label; reduced motion: instant bar; sound: none.
- **Expiry reminder** (level 1): a calm chip, "expires in N days", not alarm; reduced motion: same; sound: none.

## Open questions

- Do students understand a floored suppression without a chart?
- Is the lady beetle's 30-day window long enough for a student to see the effect in one season?
- Should cash-only purchasing be stated up front or only when a lot picker would have shown?

## Acceptance criteria

- [ ] A student can go from a scouting report to a confirmed release without reading JSON or a tool name.
- [ ] The release preview states the per-acre price, the acres and the total before confirmation.
- [ ] Active releases are visible with target pest, days remaining and suppression band.
- [ ] The six-release cap and same-day duplicate are explained, non-destructive and recoverable.
- [ ] The efficacy band is labelled provisional with its provenance.
- [ ] Expired releases remain inspectable in history.
- [ ] The harvest result can be traced back to the release in the journal.
- [ ] The release dialog states the per-acre price, the acres and the computed total as one sentence, and the total updates when the field changes.
- [ ] The cap meter and the exact expiry date are visible before confirmation, and a refused release charges nothing.
- [ ] The suppression band is always labelled "provisional estimate" with its provenance, and the card never promises elimination.
- [ ] A field with a missing acreage or an unbound lot is explained, not silently released or read as 0.
- [ ] At 360 px the planner and release dialog do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Pest-pressure modelling, suppression arithmetic and the harvest-quality link live in the core. The UI can only present the profile's provisional band and the observed outcomes.
- A catalog product row for beneficials would be needed for true inventory-based purchasing; until then the UI must be honest that the release is cash-only rather than showing an empty lot picker.
