# Veterinarian - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-10-veterinarian.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

An animal is off its feed and you're not sure why. You can pay for a vet's opinion, or pay for a vet to actually come out and treat the herd. Knowing which one you're buying - advice or a procedure - is the whole game of keeping animals healthy without wasting money.

## Goals

- Let the player ask a vet for advice (a brief, a fee, a two-day reply) and separately book real procedures that change herd health.
- Make "advice is not a cure" unmistakable: the reply never heals anything by itself.
- Teach triage: consult early when health declines, but don't consult a healthy herd that the vet would refuse to treat.
- Keep money and welfare honest: fees post once, procedures have real effects, a healthy herd is refused, and controlled actions need a script.
- Build the relationship: vet standing is visible and durable.

## Where it appears

- **Guided Farm:** Herd/animal card with a health band and "Ask a vet" / "Book a procedure" verbs; Vet clinic panel; pending-consult card with a reply countdown; reply card with a suggestion and "Get a second opinion"; herd health log; welfare alerts.
- **Manual:** request_consultation form (specialist: vet, topic: health, brief); call_vet and procedure forms; care-task list; professional-fee ledger lines; counterparty standing panel.
- **AI cockpit:** the trace shows the agent writing a brief, waiting for the reply stream, reading the suggestion, and choosing a real procedure. A decision line distinguishes "consult (advice)" from "procedure (effect)".

## Core loop

1. **Notice** - an animal or herd shows a health drop, a quarantine flag or a welfare alert.
2. **Triage** - open the health card: symptoms, health score, disease status, and whether the herd is actually sick.
3. **Choose a product** - ask the vet for advice, or book a known procedure (emergency visit, pregnancy check, assisted birth, routine care, euthanasia).
4. **Confirm and wait** - the consult costs $250 and replies in two days on the reliability stream; procedures book immediately with their own fee.
5. **Act** - read the suggestion (investigate / treat / change plan / second opinion / no action), then run the real action if needed. Next: watch health recover, or escalate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Ask a vet | Health card / clinic | Brief (>= 12 chars), topic health | Charges $250; queues a 2-day reply |
| Read reply | Consult card | - | Suggestion, confidence, bias note |
| Get a second opinion | Reply card | - | Books another consult if budget allows |
| Emergency visit | Clinic | Herd | call_vet: $80 flat, +10 health, clears disease/quarantine, refuses healthy herd |
| Pregnancy check | Clinic | Animal | $15 procedure with a real result |
| Assist birth | Alert / clinic | Animal | $120 procedure; resolves a difficult birth |
| Euthanasia | Clinic | Animal(s) | $150 + $25/head; welfare-ending confirmation |
| Routine care | Clinic / crew panel | Species, head | Dehorn, castrate, tag, hoof trim, dental with staff and fee |
| Preventive diagnostic | Clinic | Test | Vaccinate, preg check, lameness score, FEC, SCC with prices |
| Reproductive programme | Clinic | Herd | Sync protocol or embryo transfer with quoted cost |
| Cancel consult | Consult card | Confirmation | Standing adjustment; fee outcome stated |
| Write and send a brief | Consult composer | Brief: 12-4000 characters with a live counter and examples; topic fixed to health; herd/animal picker by name and health band | Fee summary ($250, 2-day reply) stays beside Submit; below 12 characters Submit is disabled with the counter as the visible reason |

## Screens and panels

- **Vet clinic:** two big tabs, "Ask for advice" and "Book a procedure", so the two products never blur. The advice tab shows $250, a 2-day reply and the specialist's confidence meter. The procedure tab lists procedures with price, effect, requirements and a script badge.
- **Consult composer:** topic (health, fixed), a brief box with a 12-character minimum and a quality hint ("More detail helps the vet"), budget used (e.g. 2 of 24 consults, 1 of 6 with this vet), and a fee summary.
- **Pending consult card:** reply day, a countdown, brief quality, and the note that advice will not change herd health.
- **Reply card:** suggestion chip, one-paragraph explanation, confidence and bias note, and buttons: "Act on this" (deep link to the procedure), "Second opinion", "Dismiss".
- **Procedure sheet:** what it does, price, requirements (script, staff, tool), effect preview, and a confirm step. Euthanasia has an extra confirmation that names the animals and the total.
- **Health log:** every consult, reply, procedure and health delta, filterable, with costs.

## Feedback and consequences

- **Before spending:** fee, reply lag, what the vet can and cannot do, and a healthy-herd hint if the herd looks fine.
- **After the consult:** the reply appears on the reliability stream with a "CONSULT REPLY READY" notice; the fee posts once.
- **After a procedure:** the health score, disease and quarantine states visibly change; the fee posts; the welfare note updates.
- **Healthy-herd refusal:** "This herd is healthy - the vet won't prescribe treatment. Try a consult if you're worried."
- **Script gate:** a locked button with "Requires a vet script" and the path to get one.
- **Euthanasia:** a heavy, deliberate confirmation with animal names, fee and welfare consequence; never a casual tap.
- Advice never changes health; procedures never arrive as generic advice.
- **In-dialog receipt:** the consult receipt states the fee, reply day and "advice will not change health"; the procedure receipt shows health before -> after, the disease/quarantine chip and the fee. Both stay until dismissed with "Done".
- The procedure sheet shows the deal before Confirm as one block (price, requirements met or missing, effect range, cash after); euthanasia repeats the animals, total and welfare consequence in the final confirmation.

## Progression and unlocks

- Unlocks with the first animal or first health scare, whichever comes first.
- First task: consult on a sick animal, read the reply, and run one procedure.
- Later layers: preventive diagnostics, reproductive programmes, routine care for a growing herd, and managing the consultation budget across specialists.
- Complexity grows with herd size and disease variety, not with more hidden fees.

## Failure and recovery

- **Out-of-scope brief:** "The vet covers health questions. Try the agronomist for crops or the nutritionist for feed." No charge.
- **Too-short brief:** inline counter with the minimum, no charge.
- **Budget exhausted:** "You've used all 6 consults with this vet this year." No charge, and the herd card still offers procedures.
- **Healthy herd:** refusal with the consult alternative.
- **Missing script / staff / cash:** specific copy and the next enabling action.
- **Late reply:** the consult card stays visible past its due day with a "still waiting" state, never a silent disappearance.
- **Cancellation:** standing change and fee outcome are stated before confirming.

## Workers and automation

- The vet is a counterparty, not a worker; standing with the vet is shown in the clinic header and the Records directory.
- Routine care tasks bind qualified staff and tools; the crew panel shows who is assigned and what is missing.
- The plan queue can batch "consult -> vacate quarantine -> recheck" with a preview.
- In AI mode the agent may consult, act or wait; the cockpit shows the suggestion, confidence and the chosen procedure so a student can critique the decision.

## Accessibility and comfort

- Health is a number plus a word (Healthy / Watch / Sick / Critical), never colour alone.
- Procedures with irreversible effects (euthanasia) require a typed or held confirmation and are excluded from quick-actions.
- Money in dollars; the fee breakdown is a list, not a paragraph.
- Reply cards announce arrival in a live region and are keyboard reachable from the alert.
- Reduced motion removes animal animations; the health delta text remains.
- The brief box has a visible character count and examples for students who freeze.
- At 360 px the two clinic tabs, the procedure list and the brief composer stack with no horizontal overflow, and procedure rows keep 44 px tap targets.
- Axe is clean for serious/critical; the euthanasia dialog's accessible name includes the animals and total, and the tab names match their visible text ("Ask for advice", "Book a procedure").

## Player mental model and learnability

- **Prerequisites:** the student has an animal or herd and can read a health band (Healthy / Watch / Sick / Critical).
- **Likely misconception:** "paying the vet heals the herd." A consult is advice; only a procedure changes health, and the reply card says the herd has not changed.
- **First success:** consult on a sick animal, read the reply, and run one recommended procedure that visibly moves the health score.
- **Teaching order:** triage the health card, choose advice versus procedure, act on the suggestion, then prevention.
- **Safe practice:** the clinic's two tabs make the products distinct, and procedure sheets preview price, requirements and effect before confirmation.

## Usability risks

- **Expecting a consult to cure** - prevention: the pending card says advice will not change herd health, and the reply card repeats it; recovery: the reply's "Act on this" deep-links to the procedure.
- **Booking a procedure on a healthy herd** - prevention: a healthy-herd hint appears before spending; recovery: the refusal offers a consult instead.
- **Triggering euthanasia by accident** - prevention: it is excluded from quick actions and needs a typed or held confirmation naming animals and total; recovery: the confirmation can be abandoned with no cost.
- **Losing a pending reply** - prevention: the consult card stays with a countdown past its due day; recovery: a "still waiting" state links to the reply stream.
- **A locked procedure with no visible reason** - prevention: the row carries the script/staff/cash requirement as text beside it, not a tooltip; recovery: the row links to the enabling action.
- **An unread health value shown as Healthy** - prevention: unknown health renders "not assessed", never Healthy or 0; recovery: the consult stays available and the reply names what was assessed.

## Emotional experience and pacing

- **Before:** worry - an animal is off its feed and the cause is unclear.
- **During:** careful weighing of cheap advice against an immediate procedure.
- **After:** relief when health recovers; gravity and respect at euthanasia.
- **Peak and ending:** the reply arriving with a clear suggestion is the peak; the health log line after treatment is the ending. Remove the feeling that fees buy health directly.

## Juice and feedback moments

- **Consult reply ready** (level 2): the reply card arrives on the reliability stream with a "CONSULT REPLY READY" notice; reduced motion: static card; sound: soft bell, opt-in.
- **Procedure result** (level 3): the health score moves and the disease or quarantine chip clears or changes; reduced motion: final delta text; sound: gentle tone, opt-in.
- **Healthy-herd refusal** (level 1): the refusal explains the consult alternative; reduced motion: same; sound: none.
- **Euthanasia confirmation** (level 2): a heavy, deliberate dialog naming the animals and total; reduced motion: same; sound: none.

## Open questions

- Do students treat the $250 consult as expensive advice or as a cheap vet visit?
- Should the reply card always suggest a specific procedure, or is open-ended advice more honest?
- Is the two-tab clinic enough to separate advice from procedures, or does each tab need its own vocabulary?

## Acceptance criteria

- [ ] A student can get a vet reply and then run a real procedure without confusing the two.
- [ ] The reply visibly changes no health by itself, and a procedure visibly does.
- [ ] A healthy herd is refused with a helpful next step.
- [ ] Every procedure shows price, requirements and effect before confirmation.
- [ ] Fees post once and appear in the journal and professional-fee ledger line.
- [ ] The pending consult, its reply day and the CONSULT REPLY READY notice are inspectable.
- [ ] Budget and script rejections charge nothing and explain the fix.
- [ ] Euthanasia cannot be triggered by a single casual tap.
- [ ] Vet standing is visible and survives the season.
- [ ] The brief is bounded (12-4000 characters) with a live counter, and Submit's disabled state names the counter as the reason.
- [ ] The consult receipt states the fee, reply day and "no health change"; the procedure receipt shows the health delta and fee; both stay in-dialog until dismissed.
- [ ] The procedure sheet shows price, requirements and effect before Confirm, and euthanasia cannot be confirmed without naming the animals and total.
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the clinic tabs are keyboard-operable with Escape and focus return.
- [ ] Axe is clean for serious/critical, tab names match visible content, and a test names the advice-does-not-heal rule and the euthanasia double confirmation.

## Core dependencies (out of scope)

- Disease progression, treatment efficacy, reproduction and the accuracy/bias reply model are engine-owned. The UX asks only that the results and the advice-versus-procedure split are visible.
- The full drug formulary, dosage and script rules are core compliance systems; the UI reflects the gates that exist.
- Individual animal personalities or home-life stories are out of scope for this professional-service surface.
