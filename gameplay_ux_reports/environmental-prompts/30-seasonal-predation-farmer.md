# Seasonal predation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/30-seasonal-predation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models seeded seasonal predator bands, priced controls, guardian dogs, barn hygiene, introduction multipliers and attributed nightly losses, and the herd page publishes the band with the measured protection and recovery steps, but there is no predation card, calendar strip, shelter or control dialog, nightly loss list or year recap, and `manage_predation` is absent from the guided catalog.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/30-seasonal-predation-farmer.e2e.ts` · 10 expected · 3 unexpected · 0 flaky · 71 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The predation card shows the season, band, exposure and shelter status together | UNEXPECTED FAIL | Error: the herd read carries a predation band · expect(received).toMatch(expected) · Expected pattern: /predation\|predator/i · Received string: "{\"turnId\":\"aa63a580-e749-4863-8e59-1511eeff5a2e\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-30-s-8ca62-nd-shelter-status-together-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-30-s-8ca62-nd-shelter-status-together-/error-context.md) |
| An introduction event names its multiplier and the herds it affects | gap holds | gap: the hygiene/carcass introduction multiplier is applied invisibly and PREDATION_EVENT notices appear only in the generic journal/inbox - no card names what arrived, its multiplier and the herds it touches (P30-M3: hygiene credit for disease introduction is clamped at 1) [assertion: Error: expect(locator).toBeVisible() failed] |
| Night shelter shows cost and duration and changes the exposure value | gap holds | gap: manage_predation has no guided verb and there is no shelter dialog, so no nightly cost or duration is shown and no exposure value can change (P30-L3: duplicate controls stack without a guard; P30-M4: the event cap silently disables Night predation) [assertion: Error: expect(locator).toBeVisible() failed] |
| Every morning loss names its cause and the event behind it | gap holds | gap: the kill notice reads 'Fox kill on HERD-1' with no exposure context, no band at the time and no next action - there is no morning loss list (P30-H1: a kill removes head but not book value or a write-off; P30-L1: realized loss is persisted but never published) [assertion: Error: expect(locator).toBeVisible() failed] |
| The recap compares losses against the calendar bands | gap holds | gap: the season recap has no predation panel comparing losses with the calendar bands, and peakDay/daysToPeak are never rendered as a calendar [assertion: Error: expect(locator).toBeVisible() failed] |
| Herd, barn, paddock and fence type are pickers; shelter nights and cost are bounded and… | gap holds | gap: there is no night-shelter booking form with herd and barn pickers, and no fence-type select with bounded nights and cost [assertion: Error: expect(locator).toBeVisible() failed] |
| A full or unavailable barn is disabled with its reason and occupants listed | gap holds | gap: the housing card shows head occupancy, but there is no barn picker with a disabled full barn, its reason and its occupants listed [assertion: Error: expect(locator).toBeVisible() failed] |
| Night shelter's receipt shows nights covered, cost and exposure before → after, and… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-30-s-86e71-rning-loss-names-its-cause-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-30-s-86e71-rning-loss-names-its-cause-/error-context.md) |
| The predation card at 360 px has no horizontal overflow, and shelter, clean and fence… | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| Axe reports no serious or critical violations with the shelter dialog open | gap holds | gap: there is no shelter dialog to open, so axe cannot be run against it [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The predation card shows the season, band, exposure and shelter status together` fails before its gap marker: Error: the herd read carries a predation band · expect(received).toMatch(expected) · Expected pattern: /predation|predator/i · Received string: "{\"turnId\":\"aa63a580-e749-4863-8e59-1511eeff5a2e\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".
- **New truth** - `Night shelter's receipt shows nights covered, cost and exposure before → after, and…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..
- **New truth** - `The predation card at 360 px has no horizontal overflow, and shelter, clean and fence…` was marked as a known gap but now passes; re-verify the surface and remove the marker.



### Notes
- `get_herd_status` returns no `details` - `/predation|predator/i` does not match results `[{"ok":true,"name":"get_herd_status"}]`.
- 1 test (`Night shelter's receipt...`) times out clicking `getByRole('dialog').getByRole('button', { name: 'Review' })`: the button is disabled while the `Apply lime` dialog has the required `Tons per acre` field empty and the implement still on `Choose...` (page snapshot).
<!-- test-run-evidence:end -->

## What the prompt asks for

- The calendar day and season, the predator band, herd exposure and housing/hygiene status on one card.
- The band explained as seeded seasonal bands and predator profiles, with named levels and the animals most exposed.
- Introduction events (a fox raid, wildlife) visible as events that change risk, not hidden modifiers.
- Night shelter and barn hygiene as real work orders that change exposure, with cost and duration.
- Every nightly loss attributed by cause, with the event that drove it.
- A year recap of losses against the calendar bands, so next season is planned.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Band, exposure and shelter status on one card | partial | partial | no | `animals-desk.tsx:1331-1377` ProtectionPanel shows the band, protection % and days to peak, but only on the herd page Protection tab; housing status is only an occupancy gauge (`3070-3105`) |
| Named band levels and exposed animals | partial | partial | no | `predation.ts:440-457` (low/medium/high cutoffs) and `observe-views.ts:4314-4324` publish band, protection and days to peak; no gauge and no per-species exposure |
| Introduction events as visible events | partial | partial | no | `predation.ts:1055-1076` applies the hygiene/carcass multiplier; the night posts `PREDATION_EVENT` notices (`1000-1010`), shown only in the generic journal/inbox |
| Night shelter work order | no | partial | no | `manage_predation` action enum and `night_penning` control exist (`tools/registry/predation.ts:27-40`; `predation.ts:93-100`); no guided verb and no shelter dialog |
| Barn hygiene row | no | partial | no | `predation.ts:789-820` prices a hygiene round at 120¢; alerts fire at `1116-1140`; the Animals desk shows no hygiene band |
| Fence / predator control | partial | partial | no | Pasture board shows `Fence ok/down` and a `fence_check` verb (`animals-desk.tsx:2356-2359, 2374-2380`); `predator-proofed` is an engine paddock flag (`grazing.ts:919, 1014`) with no install verb in the guided catalog |
| Attributed nightly losses | partial | partial | no | `predation.ts:889-1053` records kill/injury with `predation:<predator>` and a notice; the herd page alert block (`animals-desk.tsx:1723-1743`) lists alerts but there is no morning loss list |
| Calendar strip and next high-risk window | no | no | no | `predation.ts:647-700` publishes `peakDay`/`daysToPeak` per predator view; no calendar renders it |
| Year recap against bands | no | no | no | `season-recap.tsx:119-159` has weather, inputs and money only |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- The ProtectionPanel (`animals-desk.tsx:1331-1377`) is buried two clicks down and shows text rows only; there is no band gauge, no exposure in words and no shelter status, so the seasonal risk never reaches the Animals desk.
- `manage_predation` has no guided entry: installing `electric_fence`, `night_penning`, `lighting` or `trap` (`predation.ts:93-100`) and assigning a guardian are only reachable through the raw tool browser.
- No barn capacity dialog for shelter: the housing gauge shows occupancy but not free spaces per barn or which herd would move.
- No morning loss list. The kill notice reads `Fox kill on HERD-1` (`predation.ts:1010`) with no exposure context, no band at the time, and no next action.
- No introduction event card. The hygiene/carcass multiplier and "what arrived" are invisible.
- No calendar strip: `peakDay`/`daysToPeak` are published but only the days-to-peak number is shown.
- No season recap of losses by cause against bands.
- The Protection tab exists for every species but only shows something when the herd has a predation projection; a herd with no projection says so (`1358-1365`).

## Proposed UX

- Add a **Predation card** to the Animals desk in season: `Day 214 · autumn · band Medium` with a three-level gauge (Low / Medium / High) and the next high-risk window marked. Under it: `Exposure: 1.8% nightly risk · 12 head · range housing` and `Shelter: 0 of 3 nights covered` with a Shelter button.
- **Housing panel:** barns as rows with capacity, occupants, shelter quality and hygiene band. A full barn reads `full - 0 of 12 spaces` and lists who occupies it, with a Move offer.
- **Night shelter dialog:** herd and barn pickers, the nights to cover, nightly cost, and the exposure before → after. The confirm repeats the nights and cost; the receipt shows nights covered, cost and exposure before → after.
- **Controls row:** electric fence, night penning, lighting, trap (permit required) and the guardian dog, each with cost, efficacy and duration; the guardian is a working animal, not a purchasable trap.
- **Hygiene row:** band, what moved it, and a Clean button with cost; the receipt shows the band before → after.
- **Morning loss list:** each loss line names the herd, the cause (`Fox kill`), the band that night and the protection in place, and links to shelter or controls.
- **Introduction event card:** what arrived, when, the multiplier it applied and which herds it touched.
- **Calendar strip:** the year with band changes marked and the next high-risk window.
- Empty state: "Quiet season so far. The predation card rises as the band changes."
- Season recap: Predation block with losses by cause against the bands and guarded versus unguarded nights.

## Data and server needs

- Publish the full `PredationRiskView` (`predation.ts:647-700`): nightly risk percent, band, predator id, controls with efficacy, guardian walk efficacy, uncollected carcasses, protection before/after and recovery steps. The herd read carries only four of these fields (`observe-views.ts:4314-4324`; `protocol.ts:3454-3455`).
- Publish barn capacity and shelter quality per housing, plus the nights-covered status for shelter bookings.
- Publish the introduction multiplier and the event that caused it per night.
- Publish each night's loss event with cause, head, band and protection, or expose the existing predation event list (`predation.ts:889-1053`).
- Add guided catalog entries for `manage_predation` actions (install control, assign guardian, hygiene, dispose) and a barn/housing picker for shelter.
- The band, profiles, multipliers and settlement stay engine-owned; the UI only reads them.

## Accessibility

- Keyboard path: predation card → housing panel → shelter dialog → confirm; focus returns to the gauge.
- The band and exposure use named levels and icons, not only amber or red; the gauge's accessible name includes its level word.
- Animals, cost and loss counts in tabular figures; forecasts are labelled.
- Reduced motion: the gauge snaps to its level; moving shadows and eyes in the dark are decorative and can be off.
- Plain words: "predator band", "exposure", "introduction" and "hygiene band" are explained once.
- At 360 px the predation card, housing panel and shelter dialog stack in one column with no horizontal overflow; Shelter, Clean and Fence are 44 px targets.
- Axe clean on the Animals desk with the shelter dialog open.

## Player mental model and learnability

- **Prerequisites:** predators are more active in some seasons, shelter protects animals, and disease spreads in dirty housing.
- **Likely misconception:** that the risk is random; students will miss that it follows seeded bands and introductions. The calendar strip and event cards exist to show the pattern.
- **First success:** sheltering a herd before a high-band night and seeing zero losses in the morning.
- **Teaching order:** band → exposure → shelter → hygiene → introductions → losses, through one season.
- **Safe practice:** Practice mode with a small herd; shelter is a nightly choice and fencing can be previewed.

## Usability risks

- **Two risk projections disagree on screen** - prevention: one published risk figure per screen with a source label; recovery: the detail explains any difference between the summary and the herd view.
- **A loss is unattributed** - prevention: every morning loss names its cause and event; recovery: the history links to the night's record.
- **Shelter is assumed permanent** - prevention: nightly duration and cost in the confirmation; recovery: the card shows the nights covered.
- **The band is read as certain** - prevention: the band is a seasonal likelihood, labelled as such; recovery: the calendar shows the seeded pattern and the outcomes so far.
- **A full barn is disabled with no reason** - prevention: it shows "full - 0 of 12 spaces" and lists occupants; recovery: the dialog offers to move a herd, with its exposure shown.
- **Shelter is booked for nights no crew covers** - prevention: crew coverage per night is shown before booking; recovery: uncovered nights offer night-pen work or a reschedule.

## Emotional experience and pacing

- **Before:** watchful - the season is turning.
- **During:** protective tension on high-band nights, then a check in the morning.
- **After:** relief when the herd is safe, and a sober attribution when it is not.
- **Peak and ending:** the peak is the first high-band night held without loss; the ending is the year recap. Remove jump-scare: the risk is forecast, not ambush.

## Juice and feedback moments

- **Band rises** (level 1): the gauge steps up with the named level and the next window marked; reduced motion: level changes in place; sound: none.
- **Night shelter holds** (level 2): the morning card reads "no losses" and the exposure value settles; reduced motion: static card; sound: a soft morning bird, opt-in.
- **Introduction event** (level 2): the event card slides in with the cause and affected herds, once; reduced motion: static card; sound: one low alert note, opt-in.
- **Year recap** (level 3, milestone): losses by cause count up against the calendar bands, once; reduced motion: static recap; sound: a quiet, grounded tone, opt-in.

## Open questions

- Should the predator band be shown as a single gauge or per species?
- How much of the loss should be explained the next morning versus at the recap?
- Is fencing better taught as a long-term investment or a nightly stopgap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The predation card shows the season, band, exposure and shelter status together.
- [ ] An introduction event names its multiplier and the herds it affects.
- [ ] Night shelter shows cost and duration and changes the exposure value.
- [ ] Every morning loss names its cause and the event behind it.
- [ ] The recap compares losses against the calendar bands.
- [ ] Herd, barn, paddock and fence type are pickers; shelter nights and cost are bounded and shown before booking.
- [ ] A full or unavailable barn is disabled with its reason and occupants listed.
- [ ] Night shelter's receipt shows nights covered, cost and exposure before → after, and every morning loss names its cause.
- [ ] The predation card at 360 px has no horizontal overflow, and shelter, clean and fence are 44 px targets.
- [ ] Axe reports no serious or critical violations with the shelter dialog open.

## Core dependencies (out of scope)

- Predation risk, predator profiles, the introduction multiplier, hygiene and nightly loss settlement are engine behavior; the UI displays them.
- The nightly herd pass owns losses and injuries; the UI attributes and reports them.
- The seeded seasonal bands come from the engine's calendar; the UI shows them as likelihoods.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
