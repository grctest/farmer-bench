# Irrigation winterisation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/50-irrigation-winterisation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk carries a Frost watch & winterisation card with the deadline day, due count, status rows, a burst banner and a checklist, and the engine prices close-out against a burst repair, but there is no Winterisation tab, no countdown or window state, no close-out card that says what the service does not change, no cold-snap exposure, no repair card and no receipt.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/50-irrigation-winterisation-farmer.e2e.ts` · 8 expected · 6 unexpected · 0 flaky · 141 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The system's presence, winterisation status and deadline are visible on the Water desk | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-ee807--visible-on-the-Water-desk-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-ee807--visible-on-the-Water-desk-/error-context.md) |
| The close-out action states exactly what it changes and what it does not | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-3d9f2-anges-and-what-it-does-not-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-3d9f2-anges-and-what-it-does-not-/error-context.md) |
| A freeze forecast shows uncertainty and the system's exposure is named | gap holds | gap: the cold snap is one number and a destructive badge - the forecast band exists elsewhere but is not used here, and no "not winterised: burst risk" exposure sentence exists; the burst trigger is any sub-zero night, not a cold snap (IW-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| A burst pipe is charged with an itemized repair and the recovery state is visible | UNEXPECTED FAIL | Error: the refusal says no repair is needed · expect(received).toBe(expected) // Object.is equality · Expected: "NO_IRRIGATION_NEEDED" · Received: "TOOL_FAILED" (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-9002f--recovery-state-is-visible-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-9002f--recovery-state-is-visible-/error-context.md) |
| The recap compares close-out timing with repair spend | gap holds | gap: the season recap has no winterisation panel, so the $60 close-out is never compared with the $650 burst repair (season-recap.ts:512-524); the paired lens prices soil water/N rather than the winterise-vs-neglect decision (IW-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any status or risk the engine does not publish shows an honest unavailable state | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-e2e61-n-honest-unavailable-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-e2e61-n-honest-unavailable-state-/error-context.md) |
| No raw pivot id, tool name or JSON appears; the pivot is a named picker and the date is… | gap holds | gap: no pivot service dialog exists - checklist rows print the raw record id in mono and the raw field key in title case instead of a named pivot (water-desk.tsx:1250-1251) [assertion: Error: expect(locator).toBeVisible() failed] |
| The confirm step shows the cost, the exact status change and what it does not change… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-0c565--before-the-player-commits-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-0c565--before-the-player-commits-/error-context.md) |
| The service receipt stays in the dialog with the status before -> after and the… | gap holds | gap: no service receipt exists - there is no booking flow that could keep the status before -> after and the post-booking deadline on screen; the fee is not once-keyed, so a retry after a cancelled order posts again (IW-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| The countdown, temperatures and money carry units and read as text, and an unpublished… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-2131a--unavailable-with-a-reason-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-50-i-2131a--unavailable-with-a-reason-/error-context.md) |
| At 360 px the tab has no horizontal overflow and a test names the deadline warnings at… | gap holds | gap: there is no Winterisation tab, and the desk never warns at 7 and 2 days before the deadline - the day-280 deadline is enforced only by the burst rule (stage 2) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The system's presence, winterisation status and deadline are visible on the Water desk` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements:.
- **New truth** - `The close-out action states exactly what it changes and what it does not` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements:.
- **New truth** - `A burst pipe is charged with an itemized repair and the recovery state is visible` fails before its gap marker: Error: the refusal says no repair is needed · expect(received).toBe(expected) // Object.is equality · Expected: "NO_IRRIGATION_NEEDED" · Received: "TOOL_FAILED".
- **New truth** - `Any status or risk the engine does not publish shows an honest unavailable state` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements:.
- **New truth** - `The confirm step shows the cost, the exact status change and what it does not change…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements:.
- **New truth** - `The countdown, temperatures and money carry units and read as text, and an unpublished…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Winterisation checklist') resolved to 2 elements:.



### Notes

- 5 tests fail on the same strict-mode violation: `getByText('Winterisation checklist')` matches 2 elements - the `<h4>` heading and the empty-state `<p>` `No winterisation checklist reported.` - so the text is ambiguous and the second match is the empty-state sentence, not a second checklist.
- 1 test fails on the refusal code: `repair_burst_pipe` with no burst is refused (`repair.ok === false` passes) but the code is `TOOL_FAILED`, not the asserted `NO_IRRIGATION_NEEDED`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The system's presence, winterisation status and deadline day, visible on the Water desk.
- A deadline that is tracked and enforced with a countdown and a window state, not just mentioned.
- An honest close-out action that shows exactly what it changes - and says so plainly when the service does not winterise.
- A cold snap forecast with uncertainty, and the un-winterised system named as exposed.
- A burst pipe that is charged, itemized and followed by a visible recovery state.
- A season recap that compares close-out timing with repair spend.
- Honest unavailable states for any status or risk the engine does not publish.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| System, status and deadline | partial | partial | partial | Card at `water-desk.tsx:1156-1211`; projection at `observation.ts:2377-2388`; `get_winterisation_status` at `infrastructure.ts:595-650` |
| Countdown, window state, consequence | partial | no | partial | `Winterise by day {n}` at `water-desk.tsx:1169-1173`; overdue is engine-only (`water-rights.ts:1002`) |
| Close-out action, exact change | no | partial | partial | `winterise` action at `water-operations.ts:257-280`; pivot service caveat at `water-operations.ts:232-244`; no catalog entry |
| Cold snap uncertainty + exposure | partial | no | partial | Freeze badge and forecast at `water-desk.tsx:1163-1168`; basis field at `observation.ts:2386` |
| Burst charged, itemized, recovery | partial | partial | partial | Banner at `water-desk.tsx:606-622`; cost at `water-desk.tsx:1213-1217`; `repair_burst_pipe` at `infrastructure.ts:655-760` |
| Recap timing vs repair spend | no | no | no | Recap shows irrigation settlement only (`season-recap.ts:512-524`) |
| Unavailable states, no green guess | partial | partial | partial | Empty-row copy at `water-desk.tsx:1182-1185,1227-1230`; no unavailable chip for status |
| Pivot picker, bounded service date | no | partial | no | Generic form fields; no `winterise_irrigation` metadata in `action-fields.ts` |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value or verb exists but is raw, buried, unlabelled or only in the generic tool form; no = absent from the mode.

## Gaps

- There is no Winterisation tab or close-out flow. The guided irrigation surface is a pass wizard with `Field / Amount / Review` steps (`irrigation-pass-wizard.tsx:518-526`); winterisation only appears there as a warning line (`irrigation-pass-wizard.tsx:255-266`).
- The deadline is a bare sentence. Days remaining, a progress bar, the `open / closing / passed` window label and one sentence on the consequence all come from the engine (`water-rights.ts:991-1005`) but are not projected; only `deadlineDay` reaches the client (`observation.ts:2378`).
- The close-out verb is not a player action. `winterise` lives in the agent tool registry (`water-operations.ts:257-280`) and has no `action-catalog.ts` or `action-fields.ts` entry, so a Guided Farm student cannot book it from the desk.
- The pivot service's honest caveat - it services uniformity and does not winterise (`water-operations.ts:232-244`) - is not repeated where the service verb is offered.
- The cold snap is one number and a destructive badge (`water-desk.tsx:1163-1168`). The forecast's uncertainty band exists elsewhere (`weather-strip.tsx:50-54`) but is not used, and the exposure sentence ("not winterised: burst risk") is missing.
- A burst is a banner plus a cost line (`water-desk.tsx:606-622,1213-1217`): there is no repair card, no itemized ticket, no system state after repair, and no receipt guarding against a double charge even though the engine protects that (`water-rights.ts:1075-1088`).
- Checklist rows print the raw record id in `font-mono` and the raw field key in title case (`water-desk.tsx:1250-1251`) instead of a named pivot.
- The recap has no winterisation panel: it never compares the $60 close-out with the $650 burst repair (`water-rights.ts:962,965`; `season-recap.ts:512-524`).
- The glossary has no entry for winterisation or a burst pipe; the water terms it does explain are ditch, culvert and retention (`glossary.ts:500,507,542`).
- No juice moment marks the status becoming protected; the card simply re-renders.

## Proposed UX

- **Water desk > Winterisation tab** (a real tab beside sources, rights and drainage): a system card, a deadline countdown, a close-out card, a cold-snap alert and - only after a burst - a repair card. One tab earns its place; nothing else is added to the desk.
- **System card:** `Irrigation: pivot on North 40` with a status chip (`open / serviced / not winterised / burst`), the pivot's acres and the last change day. An unpublished status reads `Status unavailable - the engine has not published it`, never a green chip.
- **Deadline countdown:** a large `18 days` with a thin progress bar to day 280, a window label (`open / closing / passed`), and one sentence: `If it passes, an unwinterised system can burst in a cold snap - repair is about 10x the close-out.` The ratio is computed from engine constants, not hardcoded.
- **Close-out card:** `Winterise the North pivot · $60` plus the exact change line (`Status: not winterised -> winterised`) and, when the selected verb is the pivot service, the explicit `This service does not change winterisation status` line with a link to the winterise action.
- **Cold-snap alert:** `Forecast low -4 °C (band -6 to -1, estimate) · 3 days out · North pivot not winterised: burst risk`. The band is estimate-styled; an unavailable risk keeps the forecast and says the risk cannot be computed.
- **Repair card:** burst date, pipe or pivot name, an itemized repair (`parts`, `labour`, `total $650`), and the system state after repair (`out of service until day 312` or `working`).
- **Confirm step:** pivot picker (name, acres, current status), service date bounded to the open window with today as default, cost as a read-only money field, and one block with cost, exact status change, what does not change and days to the freeze. Then a receipt stage inside the dialog: pivot, cost, `status before -> after`, `deadline after booking`, and `Back to the desk`.
- **Season recap:** a Winterisation panel - close-out day, burst events, repair spend, and the counterfactual `close-out on time would have cost $60 instead of $650`.

Primary flow: Water desk -> Winterisation tab -> deadline -> cold-snap alert -> close-out card -> confirm -> receipt -> status chip protected -> recap comparison.

## Data and server needs

- Extend the infrastructure desk projection (`observation.ts:2377-2388`) with `daysRemaining`, `windowState`, `overdue`, the forecast band (p10/p90) and a per-field exposure line; the engine already returns `overdue`, `dueDay` and `daysUntil` (`water-rights.ts:991-1005`; `infrastructure.ts:620-645`).
- Expose `winterise_irrigation` in `action-catalog.ts` with a `fieldId` picker and add `action-fields.ts` metadata for the service date and the read-only cost.
- A burst record carrying the itemized repair and the recovery state (`burstUntilDay`, `burstCostPosted` at `water-rights.ts:1053-1088`), so the card and receipt read one source.
- Recap rows from the ledger (`Winterise ...`, `Burst pipe ...`) rather than a client re-derivation.
- Glossary entries for winterisation and burst pipe.

## Accessibility

- Keyboard path: Water desk -> Winterisation tab -> deadline -> close-out card -> confirm -> receipt; the tab is reachable and focus returns to the system card.
- Status uses words and icons as well as colour; the countdown is announced as text, not only as a bar.
- Money uses the farm's currency with tabular figures, temperatures use °C and days are plain integers.
- Reduced motion: the countdown ticks without animation and the burst card has no shake.
- At 360 px the tab stacks the countdown, system card and close-out card with no horizontal overflow; confirm and cancel are at least 44 px.
- Axe: no serious or critical violations on the tab and with the service dialog open; the tab name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** water expands when it freezes, and pipes can split from it.
- **Likely misconception:** that any service visit protects the system. The close-out card states exactly what the service changes, so the player learns to read the status chip, not the verb.
- **First success:** getting the system to a protected status before the first hard freeze.
- **Teaching order:** system presence -> status -> deadline -> cold snap -> burst -> repair -> recap.
- **Safe practice:** practice mode; the first winter is mild and the repair is discounted.

## Usability risks

- **The service is assumed to winterise** - prevention: the card states the exact status change and what it does not do; recovery: the status chip stays visible after the action.
- **The deadline is missed silently** - prevention: the countdown is on the desk and warns at 7 and 2 days; recovery: the burst and repair make the consequence explicit.
- **The repair cost is a surprise** - prevention: the repair card itemizes it and the recap compares it with a timely close-out; recovery: the journal keeps the ticket.
- **Trust risk: the burst risk and forecast are estimates** - prevention: both carry uncertainty labels, and an unavailable risk is stated; recovery: the card shows the forecast basis.
- **The service button commits with the deadline as the only hint** - prevention: the confirm step repeats the deadline and the exposure if it passes; recovery: the work order can be rescheduled from the queue.
- **A missing status chip reads as "fine"** - prevention: it shows `Status unavailable` with the reason, never a green chip; recovery: the last change day and the journal.

## Emotional experience and pacing

- **Before:** a seasonal calm with an eye on the sky.
- **During:** small, satisfying competence while closing out, or a knot of tension as the deadline closes.
- **After:** relief when the freeze passes protected, or a rueful, fair sting when the burst lands.
- **Peak and ending:** the peak is the first hard freeze with the status chip protected; the ending is the recap's cost comparison. Remove the feeling that the deadline was a trick - it is visible from the start.

## Juice and feedback moments

- **Status becomes protected** (level 2): the status chip flips with a small stamp and the deadline bar dims; reduced motion: final chip; sound: one valve closure, opt-in.
- **Cold snap arrives** (level 2): the alert settles on the actual low and the system card shows protected or exposed; reduced motion: final card; sound: a cold wind note, opt-in.
- **Burst repaired** (level 3): the repair ticket settles its total and the status returns to working; reduced motion: final ticket; sound: one wrench clink, opt-in.

## Open questions

- Should the deadline be a hard day or a weather-triggered one?
- Is the repair cost more teachable as an absolute figure or as a multiple of the close-out cost?
- What should the player see when the engine's service action cannot winterise - a blocked path or an alternative action?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The system's presence, winterisation status and deadline are visible on the Water desk.
- [ ] The close-out action states exactly what it changes and what it does not.
- [ ] A freeze forecast shows uncertainty and the system's exposure is named.
- [ ] A burst pipe is charged with an itemized repair and the recovery state is visible.
- [ ] The recap compares close-out timing with repair spend.
- [ ] Any status or risk the engine does not publish shows an honest unavailable state.
- [ ] No raw pivot id, tool name or JSON appears; the pivot is a named picker and the date is bounded to the open window with today as its default.
- [ ] The confirm step shows the cost, the exact status change and what it does not change before the player commits.
- [ ] The service receipt stays in the dialog with the status before -> after and the deadline after the booking.
- [ ] The countdown, temperatures and money carry units and read as text, and an unpublished status shows unavailable with a reason.
- [ ] At 360 px the tab has no horizontal overflow and a test names the deadline warnings at 7 and 2 days.

## Core dependencies (out of scope)

- The winterisation deadline, status, burst outcome and repair cost are engine systems (`water-rights.ts:951-1088`); the UI displays them.
- Cold snap generation and the freeze trigger remain engine weather authority.
- The pivot service action and what it changes are engine authority (`water-operations.ts:232-280`); the UI must not promise more than it records.
