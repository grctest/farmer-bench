# Seasonal-hiring farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/87-seasonal-hiring-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already has a real payroll board with a deadline, a crew roster with ramp notes, a labour-reserve line and a delegated-task board, but the season strip, hire market cards, morale and resignation-risk bands, ramp completion dates, emergency cover card and crew season recap are absent, so hiring is a form rather than a decision.

## What the prompt asks for

- A People desk with a Season strip: peak bands for planting and harvest, a today marker, crew headcount against demand and a payroll deadline ring.
- A Hire market drawer of candidate cards showing role, skill band, reliability, wage ask, certifications, shift and a surge badge in peak weeks.
- Ramp cards per new hire: "Onboarding - 8 of 14 days. Fully capable on Mar 22", a progress bar and a link to the task planner using the ramp.
- A Crew morale panel with fatigue, hours, pay status, housing, injury, a morale band and a resignation-risk band, each with reasons.
- A Payroll card: amount owed, cash on hand, days to deadline, workers' comp premium separated from wages, partial payment with a live remainder, one primary Pay button.
- An Emergency cover card: on-call head count, bond balance, published emergency kinds with hours and wage, and covered versus uncovered loss.
- Hire, schedule, rest, reserve and emergency resolution as bounded controls with candidate and worker pickers.
- Warnings for payroll short and due, high resignation risk, high fatigue, and a peak starting with crew below demand.
- A season recap comparing a thin crew with a timely crew and saying what the timing was worth.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Season strip with peaks, today, headcount vs demand | no | no | no | No component reads peak bands or labour demand; the People desk opens with four stat chips (`people-desk.tsx:1517-1520`) and a crew hierarchy |
| Hire market candidate cards with surge badge | no | partial | no | `get_hire_market` is a tool (`labor.ts:905-950`) and a catalog action (`action-catalog.ts:1509-1514`), but its form has only `seasonPhase` (`action-fields.ts:803-809`); results arrive as a tool dialog, not cards |
| Ramp card with days remaining, completion date, first productive day | partial | no | no | A text note only: "ramping up for N more days" (`crew-plan.ts:258-301`), shown in the roster (`people-desk.tsx:1667`) and as "Ramping Nd" on the worker card (`people-desk.tsx:432`) |
| Morale and resignation-risk bands with reasons | partial | no | no | Morale is one numeric badge (`people-desk.tsx:363-367`); low morale appears only as a coverage-gap reason (`crew-plan.ts:654-658`). No resignation-risk band exists |
| Payroll card with deadline, comp premium, partial remainder | partial | partial | no | `PayrollBoardCard` (`people-desk.tsx:995-1164`) shows deadline, wages due, withheld, overdue, per-worker rows and a Pay button; the comp premium appears only in the `pay_payroll` result (`labor-payroll.ts:96-145`) |
| Emergency cover card with bond, covered vs uncovered | partial | partial | no | The labour reserve line shows bond, on-call head, configured state and last draw (`people-desk.tsx:963-985`); `resolve_night_emergency` (`labor.ts:1604`) has no UI at all |
| Hire, schedule, rest, reserve as bounded pickers | partial | partial | no | `hire_worker` (`labor.ts:316`), `set_worker_schedule` (`labor.ts:959`) and `set_labour_reserve` (`labor.ts:1537`) open the shared `ActionDialog`; fields are per-action schema entries, not a guided hire flow |
| Warnings: payroll short, resignation risk, fatigue, peak shortfall | partial | partial | no | Payroll overdue badges (`people-desk.tsx:1028-1036`), a fatigue suggestion (`suggestions.ts:394-403`); no resignation or peak warning |
| Season recap comparing thin vs timely crew | no | no | no | `season-recap.tsx:51-130` recaps score, weather and pasture; no crew section |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **No season strip.** Peak/week phase exists only inside the hire-market tool (`labor.ts:922-925`, `isPeakHirePhase`), never on the desk, so the player cannot see a peak coming.
- **No candidate cards.** A hire is a generic form; the seeded pool (`hireMarketCandidate`, `labor.ts:935-943`) is only readable as a tool result, and surge pricing is only on the response.
- **The ramp has no end date.** The roster note names days remaining but not the completion day or first productive day, so "hired" and "ready" stay mentally merged.
- **No morale or resignation bands.** The engine publishes morale and the coverage gap reasons, but the desk shows a number with no band, trend or reason list.
- **Payroll hides the comp premium until after payment.** The card shows one "Wages due" figure; `pay_payroll` splits wages and premium only in the result and ledger lines (`labor-payroll.ts:130-145`).
- **No partial-payment remainder.** The form has a raw `amountCents` input (`action-fields.ts:1006-1008`) with no default to the balance, no stepper and no live remainder.
- **The emergency story is missing.** Bond and on-call head are shown, but not what an uncovered night would cost or what the reserve covers; `resolve_night_emergency` is unreachable from the dashboard.
- **No hire-week context.** Nothing shows current crew slots, fatigue across the crew or cash before the hire dialog opens.

## Proposed UX

- **People desk becomes three bands.** Top: the **Season strip** (four phase bands, planting and harvest peak markers, today marker, a headcount line against demand, payroll deadline ring at the end). Middle: **Crew** (morale panel, roster, ramp cards). Bottom: **Obligations** (payroll, cover, reserve).
- **Season strip:** each band is a labelled segment with a text summary below; the headcount line shows `6 of 8 needed for the planting peak`; the payroll ring is a small, calm gauge that turns amber inside three days.
- **Hire market drawer:** candidate cards, each with name, role, skill as a labelled band plus number, reliability band, wage ask per day, certifications, shift preference and a surge tag when the week is peak. **Hire** opens a preview: wage with the surge as a separate line, first-week cost, ramp length, first productive day and cash afterwards.
- **Ramp cards:** one per new hire - "Onboarding - 8 of 14 days. Fully capable on Mar 22. Works at reduced capacity until then." - with a progress bar and a link to the task planner that uses the ramp.
- **Crew morale panel:** one expandable row per worker - fatigue hours, hours this week, pay status, housing, injury, a morale band chip and a resignation-risk band chip; expanding lists the contributing reasons with the strongest first.
- **Payroll card:** amount owed, cash on hand, days to deadline, wages and comp premium as separate labelled lines, a partial-payment field defaulted to the full balance with a live remainder, and one primary **Pay** button.
- **Emergency cover card:** on-call head count as a stepper capped by the crew, a bond field, the published emergency kinds with hours and wage, and a covered-versus-uncovered loss range that updates with the bond.
- **Primary flow:** strip shows a peak in five days -> open the hire market -> compare candidates -> hire with a preview -> watch the ramp card -> schedule the new hand -> pay payroll before the ring empties -> recap what the timing was worth.

## Data and server needs

- Publish the hire-market pool per week and phase as a desk slice: candidate index, role, skill, reliability, wage ask, certifications, shift and surge multiplier (`labor.ts:905-950`).
- Add `peakPhase`, `phaseBands`, `demandHead` and `crewSlots` to the labour projection (`observation.ts:1491-1545`, `protocol.ts:1764-1780`) so the strip reads engine values, not UI guesses.
- Publish ramp start day, ramp length, completion day and first productive day from the employment record; the 14-day constant is engine truth (`crew-plan.ts:258-301`).
- Publish morale band, resignation-risk band and their reasons per worker; if the engine has no projected resignation date, the card must say "no date estimate".
- Publish the payroll obligation split - wages, comp premium, penalties, remainder - before payment, from `pay_payroll`'s own math (`labor-payroll.ts:64-145`), and a dry-run preview.
- Project emergency kinds, hours, wage and covered/uncovered loss from `resolve_night_emergency` (`labor.ts:1604`) and the reserve state.
- Add crew rows to the season recap input (`game/season-recap.ts:48-66`, `:761`) for hires, quits, wages, premium, penalties avoided or paid.

## Accessibility

- Full keyboard path: People desk -> Season strip -> Hire market -> candidate card -> preview -> confirm; focus is trapped in the dialog and restored on close (`action-dialog.tsx:217-230`).
- Peak, surge, fatigue, morale and resignation risk each carry an icon and a word, never colour alone.
- Units are tabular everywhere: "$38/day", "8 of 14 ramp days", "$2,410 due in 3 days".
- The Season strip has a text summary and a table toggle; the morale history has a table toggle.
- Reduced motion stops strip and count-up animation; settled numbers appear immediately.
- 360 px: strip, candidate cards and payroll card stack to one column with no horizontal overflow, the phase bands wrapping rather than scrolling sideways; 44 px targets on Hire, Pay and the steppers.
- Axe must be clean on the People desk and with the hire preview open; band chips announce their word ("morale: steady").

## Player mental model and learnability

- **Prerequisites:** work takes people and time; workers are paid whether or not the work is finished; a new worker is not instantly as productive as an experienced one.
- **Likely misconception:** that a hire is productive on day one and that more workers always means more output; the ramp card and the capacity line must show "hired" and "ready" as different states.
- **First success:** hire one worker before a small peak and watch the ramp complete into a scheduled shift the queue actually uses.
- **Teaching order:** payroll as a weekly fact, then hiring and the ramp, then scheduling and rest, then morale and resignation reasons, then the emergency reserve, then year-over-year planning.
- **Safe practice:** practice mode with a forgiving payroll; hiring has a full preview and can be cancelled before confirm; the reserve can be unset before an emergency night.

## Usability risks

- **Peak surge pricing is discovered after hiring** - prevention: the surge multiplier and its expiry are on the candidate card and in the preview; recovery: a "wait until off-peak" comparison in the same dialog.
- **The ramp is read as sick leave** - prevention: the ramp card says "works at reduced capacity until Mar 22", not "unavailable"; recovery: the task planner shows the reduced output it plans with.
- **A payroll penalty appears without a cause** - prevention: the card shows the deadline, the shortfall and the penalty rule before the night runs; recovery: a receipt line separating wages, premium and penalty.
- **A wage estimate is trusted as the settled payroll** - prevention: estimates are labelled and visually distinct, with the settled total only on the receipt; recovery: the receipt reconciles to the ledger line.
- **A candidate looks available but cannot be hired** (no slot, no cash) - prevention: the card shows the slot and cash check and disables Hire with the reason in text; recovery: the reason links to the fix.
- **"No resignation date" is read as "no risk"** - prevention: the band and reasons stay visible when no date is published; recovery: the performance panel lists what raises the band.
- **The payroll ring reads full when the amount is overdue** - prevention: overdue is a separate worded state, not just a redder ring; recovery: the card shows the penalty rule and a partial-payment path.
- **A partial payment silently disappears into the balance** - prevention: the remainder stays on the card until paid; recovery: the receipt repeats paid and remaining.

## Emotional experience and pacing

- **Before:** responsible ownership - these are people, and the season is about to get busy.
- **During:** watchful attention with anticipation as the peak band approaches and the crew fills.
- **After:** relief when payroll posts clean and the peak is covered; a small sting when someone resigns, softened by a clear reason.
- **Peak and ending:** the peak is the first fully staffed peak day that clears its queue; the ending is the season recap showing what good timing was worth. Remove grind and guilt: no repeated unchanging chore, and no penalty without a warning and a reason.

## Juice and feedback moments

- **Hire confirmed** (level 2): the candidate card folds into the crew row and a ramp chip appears with its first day count; reduced motion: the row updates with a static chip; sound: a short welcoming note, opt-in.
- **Payroll settled** (level 3 at a milestone, 2 otherwise): each pay line settles in order and the deadline ring empties to a calm check; reduced motion: final lines and a static check; sound: a soft ledger click, opt-in.
- **Peak covered** (level 3): the peak band fills with crew chips and the coverage bar settles full; reduced motion: final bar and count; sound: a warm short chime, opt-in.
- **Resignation notice** (level 2): an amber card with the worker, the reason and the wages still owed; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Do students read an onboarding ramp as reduced output rather than absence, or does it need a different metaphor (a trainee shadowing, a slower line)?
- Is peak surge pricing a fair lesson in market timing, or does it teach waiting as the always-correct move?
- Should the seven-day payroll deadline be a countdown from the first day of the obligation, or appear only when it gets close?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Season strip shows the next peak and crew headcount against demand before any hire.
- [ ] A hire preview states wage, surge multiplier when active, ramp length, first productive day and cash afterwards.
- [ ] A ramp shows days remaining and a completion date, and the task planner visibly uses it.
- [ ] The payroll card shows amount owed, cash on hand, days to deadline, and the consequence of paying late.
- [ ] Wages and workers' comp premiums are separate lines on the payroll preview and receipt.
- [ ] A resignation names the reason and the accrued wages that remain payable.
- [ ] The emergency card separates covered from uncovered loss and shows the bond.
- [ ] Morale and resignation risk show a band, a text label and the contributing reasons.
- [ ] Each stage (market, hire, onboarding, retention, payroll, emergency) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or worker id appears on the People desk; candidates and workers read by name and role.
- [ ] Shift, start date, payroll amount and bond are bounded, unit-labelled and defaulted; the wage is read-only with the surge as a separate line.
- [ ] Each preview shows the current state (headcount vs demand, cash, days to deadline) beside the choice, and the deal before commitment.
- [ ] Hire, payroll and reserve actions end in an in-dialog receipt with `Do another`, and the crew row updates on the same screen.
- [ ] An unavailable candidate is disabled with a written reason; "no date estimate" never reads as "no risk".
- [ ] The desk and hire preview render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a peak-week hire shows the surge multiplier in both the preview and the receipt, and a partial payroll payment keeps the remainder on the card.

## Core dependencies (out of scope)

- Surge multipliers, ramp length, morale thresholds, resignation rolls, comp premium math and penalty amounts are engine calibration; the UI displays them and never recomputes them.
- Whether a public Night caller actually triggers the emergency resolver is an engine question; the UX shows the published outcome and an honest "no live trigger" note if not.
- If the engine does not publish a projected resignation date, the card shows the band and "no date estimate" rather than inventing one.
- Payroll obligations, bond accounting and the seven-day deadline are engine authority; the UI shows their state, not its own arithmetic.
