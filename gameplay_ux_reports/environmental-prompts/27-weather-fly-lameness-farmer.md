# Weather fly lameness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/27-weather-fly-lameness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd observation publishes a fly-risk band and the engine runs real fly, lameness and hygiene penalties with paid relief, but the dashboard shows none of the pressure meters, footbath membership or relief countdown, and the footbath verb is not in the guided catalog.

## What the prompt asks for

- A health card with the month's heat/wet profile, fly and lameness pressure as two meters with thresholds, and a condition trend.
- Fly-strike and lameness penalties shown as separate named lines with their drivers, never one mystery health drop.
- Shearing, footbath and barn hygiene each with relief, cost and duration, and each changing the herd state when done.
- The heat recovery share from shearing explained, so the player sees what shearing buys in a hot month.
- Body-condition drift attributed to managed or unmanaged pressure with a visible trend.
- A footbath dialog that lists every herd opted into the programme before confirming, with a warning that opting in starts the whole programme.
- Warnings for pressure near threshold, relief expiring within three days, a wet month with no footbath scheduled, and falling condition.
- A season recap comparing a managed and an unmanaged stretch.
- Husbandry, footbath and shearing work orders with a crew and phase, plus scheduling ahead.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Health card with heat/wet profile and two pressure meters | no | no | no | `observe-views.ts:3673-3682` publishes `flyRiskBand` (off/managed/high); no component consumes it; `animals-desk.tsx:711-721` shows a text health tab only |
| Separate fly and lameness penalty lines with drivers | partial | partial | no | `livestock-husbandry.ts:547-561` builds lameness notices, and `herd-plan.ts:133-151` shows flags and health %, but nothing separates fly from lameness |
| Shear / footbath / hygiene with relief, cost, duration | partial | partial | no | `action-catalog.ts:374-382` exposes `husbandry-shear`; `animal-care.ts:1850-1895` registers `dip_footbath` (21-day stamp, 1,000 c); neither relief nor duration is previewed in the UI |
| Heat recovery share explained | no | no | no | The shearing relief is engine-side only; `herd-plan.ts` has no shearing row and no heat-recovery text |
| Condition trend attributed | partial | partial | no | `herd-plan.ts:486-522` shows the condition band and a body-condition score note, but no 30-day trend or driver attribution; `animal-care.ts:911` can start a trend buffer server-side |
| Footbath dialog lists programme membership | no | partial | no | `registry-livestock-parasites.ts:191-226` rotates the chemical and stamps the programme; no UI lists the herds in the programme |
| Warnings: near threshold, relief expiring, wet month unscheduled, condition falling | no | no | no | No fly or lameness alert exists in `observe-alerts.ts`; only generic herd alerts are surfaced (`animals-desk.tsx:460-480`) |
| Season recap: managed vs unmanaged | no | no | no | `season-recap.ts:295-303` has no health or husbandry section |
| Work orders for shearing, footbath, cleaning | no | partial | no | `workforce-panel.tsx` and `worker-task-wizard.tsx` offer generic chores; no shearing or footbath work order is surfaced |

Legend: yes = the requirement is fully served today; partial = some raw capability exists but not the player-facing experience; no = nothing in the dashboard serves it.

## Gaps

- `flyRiskBand` is computed per herd (`observe-views.ts:3674-3682`) from `isFlySeason` (`livestock-husbandry.ts:839`) and a 90-day fly window (`:833`), but no dashboard module reads it; the player learns nothing from a field the engine already publishes.
- The lameness score is computed nightly (`livestock-husbandry.ts:2131-2140`) with a cull threshold of 2 (`:2124`) and a 0.25 health penalty (`:2128`), yet the herd page shows only a single health percentage.
- `dip_footbath` exists as a tool (`animal-care.ts:1850`) but is absent from `action-catalog.ts`, so it appears only under "More tools" with a generated form; a student will never find it from the Animals desk.
- No relief countdown: the 21-day footbath stamp and the 90-day fly window are engine constants with no countdown in the UI.
- The footbath programme membership (`parasiteProgramme.footbathRotationId`) is never listed, so the prompt's "dipping opts more herds in than intended" risk is fully live.
- No barn hygiene band is displayed; hygiene is handled through housing and predation tooling with no player-facing current band.
- Condition drift has no trend: `herd-plan.ts:486-522` reads one score, and the 14-entry trend buffer (`animal-care.ts:911`) is not projected.
- No season recap of managed versus unmanaged pressure, so the year's lesson is never closed.

## Proposed UX

- **Health card (Animals desk, above the herd board):** "March · mild and wet" with two meters: Fly pressure (Off / Managed / High) and Lameness pressure (Low / Watch / High), each with a threshold tick and the driver named ("wet ground, stale footbath"). A condition trend arrow with "30-day: falling 4 pts - lameness" sits beside them.
- **Husbandry panel:** three rows - Shear, Footbath, Barn hygiene - each showing now-status, last done, relief left ("Fly relief 62 of 90 days"), cost and a start button. Relief expiry under three days turns the row amber with "renew".
- **Footbath dialog:** solution picker, cost, and a herd membership list with every herd that will be opted in, default none, plus the plain warning "Opting a herd in starts the whole programme for it." Confirm lists the exact herds.
- **Shearing dialog:** crew, cost, hours, and one line of explanation: "Relief for the hot months, not a permanent cure: heat recovery 0.85x for 90 days."
- **Barn hygiene panel:** current band, what raised or lowered it, cleaning cost and the effect on lameness and disease pressure.
- **Penalty event card:** "Day 41: fly-strike penalty -2 health on Ewe flock (fly pressure high, no control since day 12)." Each event names the pressure, the size and the herd.
- **Season recap addition:** managed days versus unmanaged days, dips done, lame-free days and the condition delta.
- **Empty state:** "No seasonal pressure yet. The health card lights up when the first hot or wet month arrives."

Primary flow: month turns warm and wet -> health card meters rise -> husbandry panel -> shear -> preview relief, cost and duration -> confirm -> fly meter falls and the relief countdown starts. Secondary: wet month -> footbath -> membership list -> confirm -> lameness pressure falls for 21 days.

## Data and server needs

- Project `flyRiskBand` (`observe-views.ts:3681`), a lameness band, `lastFootbathOrdinal`, `flyControlDay`, programme membership and the condition trend buffer into `TurnContext.herds`.
- Add `lamenessScore` and `flyReliefDaysLeft` to the herd observation from the existing engine helpers (`livestock-husbandry.ts:2131`, `:833`).
- Add `dip_footbath` and fly control to `action-catalog.ts` with herd prefill so they surface in the guided list.
- Extend the footbath preview (`PreviewResult`, `protocol.ts:1221-1228`) with the herds affected, cost and relief duration.
- Add a husbandry block to the season recap (`season-recap.ts:295-303`).
- Expose barn hygiene band and its drivers through the housing or predation projection.

## Accessibility

- Keyboard path: health card -> husbandry panel -> action dialog -> confirm; focus returns to the pressure meter.
- Pressure and condition use words and icons, not only color; meters carry numeric threshold labels.
- Body condition score, cost and hours use tabular figures; estimates are labeled.
- Reduced motion: meters snap to their values; fly and dust particles are decorative and default off.
- Plain words: "fly-strike", "footbath", "hygiene band" and "body condition" get one glossary line each.

## Player mental model and learnability

- **Prerequisites:** hot weather brings flies, wet ground is hard on feet, and clean dry shelter helps.
- **Likely misconception:** that a footbath treats one herd, or that relief is permanent. Students will underestimate both the programme scope and the decay of shearing relief; the membership list and the relief countdown correct both.
- **First success:** shearing in a hot month and watching the fly meter fall with the relief shown.
- **Teaching order:** month signal -> pressure meters -> shearing -> footbath -> hygiene -> condition, learned through one season.
- **Safe practice:** practice mode with a small herd; actions are previewed and programme membership can be reviewed before more herds are added.

## Usability risks

- **Dipping opts more herds into the programme than intended** - prevention: the dialog lists every herd to be opted in, default none; recovery: the membership panel allows review before the next dip.
- **The penalty is blamed on the wrong pressure** - prevention: separate fly and lameness lines with their sources; recovery: the event card shows each and links to the herd record.
- **Relief expiry is missed** - prevention: a countdown and a warning three days before; recovery: the schedule action is on the card.
- **A condition drop is read as random** - prevention: the condition strip names its driver; recovery: the history shows managed versus unmanaged periods.

## Emotional experience and pacing

- **Before:** seasonal awareness - the calendar says what is coming.
- **During:** purposeful maintenance, with a spike of decision when a penalty is near.
- **After:** quiet satisfaction when condition holds, and an honest reckoning when a month was missed.
- **Peak and ending:** the peak is the hot month survived with the herd in good condition; the ending is the year's health recap. Remove guilt-tripping: show the cost of a miss as a lesson, not a scolding.

## Juice and feedback moments

- **Pressure meter crosses a threshold** (level 1): the meter steps and the threshold label turns to "near" with the driver named; reduced motion: label changes in place; sound: none.
- **Shearing completes** (level 2): the fleece badge clears and the fly meter eases; reduced motion: badges and final values; sound: soft clippers, opt-in.
- **Wet month ends** (level 3): the recap counts the lame-free days and the dips done, once; reduced motion: static recap; sound: a low, steady tone, opt-in.

## Open questions

- Should the pressure meters be one combined herd-health score or always two?
- How long should shearing relief last before it feels like a chore rather than a strategy?
- Is the footbath better taught as a herd action or a farm-wide programme?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Fly pressure and lameness pressure appear as separate named lines with their drivers.
- [ ] Shearing shows its heat and fly relief and how long it lasts before confirmation.
- [ ] The footbath dialog lists every herd that will be opted into the programme before it is confirmed.
- [ ] Barn hygiene shows its band and the effect of cleaning.
- [ ] A penalty event names its pressure, its size and the herd.
- [ ] Condition drift is attributed to managed or unmanaged pressure.

## Core dependencies (out of scope)

- The husbandry penalties, shearing relief, heat recovery share, hygiene effects and condition drift are engine calibration (`livestock-husbandry.ts`); the UI displays them.
- The nightly herd pass owns pressure, penalties and condition; the UI previews and reports.
- Weather decides the hot and wet months; the UI attributes them.
- The programme membership rules and the fly window are engine constants; the UI shows their consequences, not their math.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `flyRiskBand` is computed per herd (`observe-views.ts:3674-3682`) from `isFlySeason` (`livestock-husbandry.ts:839`) and a 90-day fly window (`:833`), but no dashboard module reads it; the player learns nothing from a field the engine already publishes.
  - The lameness score is computed nightly (`livestock-husbandry.ts:2131-2140`) with a cull threshold of 2 (`:2124`) and a 0.25 health penalty (`:2128`), yet the herd page shows only a single health percentage.
  - `dip_footbath` exists as a tool (`animal-care.ts:1850`) but is absent from `action-catalog.ts`, so it appears only under "More tools" with a generated form; a student will never find it from the Animals desk.
  - No relief countdown: the 21-day footbath stamp and the 90-day fly window are engine constants with no countdown in the UI.
  - The footbath programme membership (`parasiteProgramme.footbathRotationId`) is never listed, so the prompt's "dipping opts more herds in than intended" risk is fully live.
  - No barn hygiene band is displayed; hygiene is handled through housing and predation tooling with no player-facing current band.
  - Condition drift has no trend: `herd-plan.ts:486-522` reads one score, and the 14-entry trend buffer (`animal-care.ts:911`) is not projected.
  - No season recap of managed versus unmanaged pressure, so the year's lesson is never closed.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
