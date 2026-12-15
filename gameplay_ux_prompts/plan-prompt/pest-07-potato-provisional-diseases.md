# Potato PVY and blackleg (provisional) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-07-potato-provisional-diseases.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the potato grower who has heard about PVY and blackleg and wants to know what they mean for your crop. The honest answer, for now, is: these are research-in-progress diseases. The fantasy is trust - the game shows you two distinct problems with their own profiles, clearly marks them provisional, and never fakes a loss or hides them behind late blight.

## Goals

- Present PVY and blackleg as **two separate** entries, each with its own profile, never collapsed into one.
- Mark them clearly as **provisional / research in progress** wherever they appear.
- Explain the relationship with late blight: late blight is the active problem when potato fields resolve; PVY and blackleg are informational until implemented.
- Never invent a loss, a treatment charge or a resistance penalty for a provisional disease.
- If a loss is claimed anywhere, it must be real and settled; otherwise say "not yet simulated".
- Keep scouting able to surface each entry honestly.

## Where it appears

- **Guided Farm:** potato field card secondary line "Other potato risks: PVY (provisional), Blackleg (provisional)"; Inbox only for real events; Records -> Pest encyclopedia entries; suggestion "Learn about potato virus Y".
- **Manual:** More Tools -> Crop protection -> pest list; scout form with a "provisional" tag; encyclopedia; field history.
- **AI cockpit:** problem-resolution trace showing late blight as active and the two provisional entries as informational; a "no settlement" badge.

## Core loop

1. **Notice** the provisional entries while managing potatoes.
2. **Open** each entry and read its host, conditions, control cost and the provisional notice.
3. **Scout** and see whether the entry is surfaced as informational only.
4. **Observe** that late blight is the active problem and no extra cost is charged.
5. **Harvest and sell** with no phantom loss from provisional diseases.
6. **Check back** later as research progresses.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open encyclopedia entry | Records -> Pests | Entry | Profile + provisional notice |
| Scout field | Field card -> Scout | Field | Active problem plus informational provisional list |
| Read late-blight card | Field card | - | Active problem, pressure, treatment |
| Set watch | Provisional entry -> Bell | Entry | Inbox note if a real event occurs (no fake loss) |
| Report a problem | Entry -> Feedback | Text | Player feedback stored for the team |
| Send feedback | Entry -> Feedback | Textarea bounded to a stated maximum, with a live character counter and the entry's name prefilled | Confirmation stays on screen until dismissed |
- **Read-only by design:** every cost, efficacy and loss figure on a provisional card is plain text with its unit and "reference only - not charged" beside it; there is no price, efficacy or acres input to type into.

## Screens and panels

- **Two encyclopedia cards:** "Potato virus Y (PVY)" and "Blackleg", each with its own host, conditions, control cost ($38/acre and $32/acre shown as reference), efficacy (55% / 50%) and maximum loss (30% / 28%), plus a prominent **Provisional** ribbon.
- **Provisional notice block:** "This disease is modeled provisionally. It may not yet affect your crop. We will never show you a loss we did not simulate."
- **Field card secondary list:** informational only, visually quieter than the active late-blight card.
- **AI trace:** "Active: late blight. Informational: PVY, blackleg. No settlement applied."
- **Empty state:** "No provisional disease events this season."

## Feedback and consequences

- **Honesty first:** any figure shown for a provisional disease is labeled "reference only - not charged".
- **No phantom money:** no ledger line, no grade loss and no resistance change unless a real path exists.
- **No silent collapse:** opening either entry shows its own distinct numbers and name.
- **If a real path appears later:** the entry upgrades from Provisional to Active with a journal note and a clear explanation.
- **Late blight precedence:** "Late blight takes precedence on potatoes this week."
- **Receipt:** sending feedback keeps its confirmation on screen - "Thanks - your note was recorded", with the text that was sent - until dismissed; the provisional card repeats "Active: late blight. No charge for PVY or blackleg" after every potato action.
- **Deal before commitment:** the potato spray receipt names the active disease and shows $0 for PVY and blackleg before any confirm, so the player never wonders whether the $38/acre figure was charged.

## Progression and unlocks

- Appears when the player first grows potatoes or opens the pest encyclopedia.
- The provisional ribbon stays until the disease is promoted; later seasons may reveal a changelog note.
- Learning objective: understand the difference between a documented risk and a simulated one.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Provisional entry scouted | "PVY is provisional - no loss applied." | Read the entry; no action needed |
| Player expects a spray | "No treatment is charged for a provisional disease." | Treat the active problem instead |
| Entries collapsed in UI | "Each disease has its own entry." | Reopen from the list |
| Reported bug | "Thanks - your note was recorded." | Continue |

## Workers and automation

- No crew actions for provisional diseases; the agronomist can explain their status.
- Automation never queues a spray for a provisional problem.
- If the disease is promoted later, existing alerts and duties can be enabled.

## Accessibility and comfort

- Provisional status is text + icon + pattern, not color alone.
- Keyboard path into each encyclopedia card.
- Units and numbers read as words; screen-reader labels "provisional, reference only".
- No motion required.
- At 360 px the two encyclopedia cards and the reference figures stack with no horizontal overflow, and the Provisional ribbon stays first in reading order.
- 44 px targets on the entry cards and the feedback controls; axe clean with an entry open; each card's accessible name starts with "Provisional -" so the status is never colour-only.

## Player mental model and learnability

- **Prerequisites:** the student grows potatoes and has seen late blight as the active potato problem.
- **Likely misconception:** a listed disease with a cost is a disease that will charge them. The provisional notice says the disease is modeled provisionally and no unsimulated loss will ever be shown.
- **First success:** open the PVY card and the blackleg card and see two distinct profiles, each with a Provisional ribbon and reference-only figures.
- **Teaching order:** the two entries, the provisional ribbon, the late-blight precedence, then what a future promotion would change.
- **Safe practice:** scouting surfaces the entries as informational with no loss and no charge.

## Usability risks

- **Expecting a spray to be charged or applied** - prevention: "No treatment is charged for a provisional disease" and the automation never queues one; recovery: the player is pointed at the active late-blight card.
- **Seeing the two diseases collapsed into one** - prevention: each has its own card and name; recovery: reopening from the list shows the distinct profiles.
- **Reading reference figures as real losses** - prevention: $38/acre, $32/acre, 55% and 50% are labelled reference only - not charged; recovery: the no-settlement badge on the AI trace.
- **Wondering why late blight dominates** - prevention: the card states "Late blight takes precedence on potatoes this week"; recovery: the explanation is repeated in the drawer.
- **A reference cost read as a charge** - prevention: every figure carries "reference only - not charged" inline and never sits where a charged total normally sits; recovery: the potato receipt shows $0 for provisional entries.
- **A missing loss shown as zero** - prevention: the entry says "not yet simulated" rather than "loss 0%"; recovery: the provisional notice explains what a future promotion would change.

## Emotional experience and pacing

- **Before:** curiosity about two diseases you have heard of.
- **During:** trust-building - clear labels, distinct entries, no fake numbers.
- **After:** confidence that the game is honest about what it does not simulate.
- **Peak and ending:** opening the second distinct entry is the peak; checking back for a changelog note is the ending.

## Juice and feedback moments

- **Provisional ribbon** (level 0): a static text and pattern ribbon on each card; reduced motion: same; sound: none.
- **No-settlement trace** (level 0): the AI trace reads "Active: late blight. Informational: PVY, blackleg. No settlement applied."; reduced motion: same; sound: none.
- **Promotion note** (level 1): if a disease is later promoted, a journal note explains the change; reduced motion: static note; sound: none.

## Open questions

- Do students read "provisional" as "not real" or as "still being researched"?
- Should reference costs be shown at all if they are never charged?
- How will a future promotion be taught without confusing players who saw the provisional card?

## Acceptance criteria

- [ ] A student sees PVY and blackleg as two distinct entries with distinct profiles.
- [ ] Each is clearly marked provisional wherever it appears.
- [ ] Late blight is the active potato problem and is never shadowed.
- [ ] No phantom loss, charge or resistance is applied for a provisional disease.
- [ ] The UI explains the difference between documented and simulated risk.
- [ ] Any future promotion of a disease is announced and explained.
- [ ] Rejections and no-ops are specific and non-destructive.
- [ ] No disease id, internal code or JSON appears on the cards; each reference figure is labelled "reference only - not charged" in text.
- [ ] The feedback field is bounded to a stated maximum with a live counter, and its confirmation stays on screen until dismissed.
- [ ] The potato receipt names late blight as the active problem and shows $0 for PVY and blackleg.
- [ ] "Not yet simulated" is used instead of 0% loss; the Provisional ribbon is text, not colour.
- [ ] At 360 px no overflow, axe clean with an entry open; a test names the no-settlement badge.

## Core dependencies (out of scope)

- Whether PVY and blackleg get live pressure, treatment and settlement paths.
- First-match ordering among potato diseases.
- Degree-day bands, thresholds and resistance constants for each profile.
