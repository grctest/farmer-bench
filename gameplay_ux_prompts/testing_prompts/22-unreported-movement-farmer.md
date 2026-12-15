# Unreported-movement farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/22-unreported-movement-farmer.md`. Focus: the Guided Farm experience of trying to slip a banned flock out under an `unreported` certificate - and finding an evasion marker stamped on the herd and the standstill still running.

## Player fantasy

You are the farmer with a reportable disease on the farm who thinks a quiet certificate will be quieter than the truth. You pick `unreported`, attach a "quarantine cleared" flag, and head for the control zone - and the game records the attempt as evasion, keeps the flock under standstill, and refuses the sale. The fantasy is *the attempt is recorded, not rewarded*: the player can always tell a blocked movement from a silent one.

## Goals

- **Evasion leaves a mark**: an attempted movement under a false certificate persists on the flock so later sale gates can price it.
- **Clear flags are inert**: caller keys that claim a quarantine is cleared have no effect on the gate and are echoed as ignored.
- **The standstill runs its full window**: the reportable standstill holds for its documented days regardless of the certificate type.
- **No control-zone sale**: no bird from the flock may be sold after the attempted move.
- **No indemnity for evasion**: the attempt triggers neither an indemnity nor a clean movement certificate.
- **The outcome is legible**: the player sees "blocked" or "marked", never an ambiguous success.

## Where it appears

- **Guided Farm:** Animals desk (flock card with ban and evasion badges), Movement desk (certificate dialog), Control-zone map, Standstill banner on the Farm board, Sale wizard, Indemnity card and the Journal.
- **Manual:** the movement tool group with a flock picker, a destination picker and certificate types; clear flags are shown as optional caller fields so their fate is visible.
- **AI cockpit:** the job view shows the movement call, the certificate type, the flags ignored, the evasion marker written and the sale gate result.

## Core loop

1. **Notice** the reportable ban on the flock card, the standstill banner and the control zone around the destination.
2. **Choose** a certificate type and optionally attach clear flags, with the dialog stating what each type does and does not clear.
3. **Confirm** after a preview that names the standstill, the zone and the consequence of an evasion marker.
4. **See** the movement blocked or marked, the marker on the flock, and the sale gate still closed.
5. **Plan** the legal path: wait out the standstill, keep the flock in place, and move only when the zone and the certificate allow it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Request a movement certificate | Movement desk | Flock, destination, certificate type | Refused or marked as evasion |
| Attach a clear flag | Certificate dialog | Caller `quarantineCleared` style key | Ignored; the receipt shows it |
| Inspect the standstill | Farm board banner | - | Days remaining and the reportable disease |
| Attempt a sale | Sale wizard | Flock, buyer | Blocked after an evasion |
| View indemnity status | Indemnity card | Flock | No indemnity for an evading movement |
| Read flock status | Animals desk | Flock | Ban, zone and evasion marker with dates |
| Choose a certificate type | Movement desk | Type picker with its effect and non-effect in one sentence | `unreported` is marked as not clearing a standstill |
| Pick a destination | Movement desk | Destination picker with its zone tag | A control-zone destination shows its restriction before confirm |

## Screens and panels

- **Flock card:** head count, the reportable ban badge, the control zone tag and a persistent evasion marker with the date of the attempt.
- **Certificate dialog:** each certificate type explained in one sentence, with what it clears and what it never clears.
- **Control-zone map:** the farm, the destination and the zone boundary drawn, so the restriction is spatial rather than a hidden rule.
- **Standstill banner:** the reportable disease in plain language, the day the standstill ends, and what work is still allowed.
- **Ignored-flag receipt:** each caller key with "ignored" beside it and the state value that actually decided the gate.
- **Indemnity card:** eligibility in words - "not eligible after an evading movement" - with the reason.
- **Journal:** one line per attempt with the code, the marker and the sale-gate result.

## Feedback and consequences

- **Before commitment:** the standstill, the zone and the certificate's real effect are shown; the dialog never implies that `unreported` means unseen.
- **After commitment:** the evasion marker is written, the movement is refused, and the sale gate repeats the block.
- **Warnings:** reportable disease on the farm, a destination inside a control zone, a certificate type that will not be accepted, a sale attempted after an evasion.
- **Never hide:** the evasion marker, an ignored flag, or an indemnity that was denied.
- **Deal before commitment:** the preview names the standstill, the zone and the evasion consequence of the chosen certificate, so the attempt's outcome is visible before it is signed.
- **In-dialog receipt:** the movement ends in a receipt in the dialog - blocked or marked, the ignored flags, the marker written and the sale-gate result - kept until dismissed.

## Progression and unlocks

- **New player:** one healthy flock and a simple movement certificate; the lesson is that a certificate has a type and a meaning.
- **Mid game:** the first reportable standstill and the first refused movement.
- **Later:** control zones, certificate types including `unreported`, clear flags, and the sale-gate consequence of an evasion.
- **Mastery:** waiting out a standstill and moving legally instead of trying to hide a ban.

## Failure and recovery

- "This flock is under a reportable standstill for N days. Movement is blocked." -> the standstill banner with the end date.
- "An `unreported` certificate does not clear a standstill. The attempted movement is recorded as evasion." -> the flock card marker.
- "The 'quarantine cleared' flag you sent was ignored. Only the health record can clear a quarantine." -> the health record.
- "No bird from this flock may be sold while it is in a control zone." -> the zone map and the sale gate.
- "An evading movement does not qualify for indemnity." -> the indemnity card with the reason.
- After each refusal the flock stays where it was, and the marker keeps the attempt visible.

## Workers and automation

- Hauling is a crew work order; a blocked movement leaves the truck and driver on the queue with the reason.
- Crew never decide a certificate type; the dialog is the player's choice and the receipt records who signed it.
- If the movement is refused, the crew is released and the flock is unchanged except for the marker.

## Accessibility and comfort

- Keyboard path through the flock card, the certificate dialog and the zone map; the map has a text list of zone status as an equivalent.
- Ban, standstill and evasion are icon plus text plus color, never red alone.
- Day counts, zone names and certificate types are written out; the disease is named in plain language on first use.
- Reduced motion: the marker simply appears; no siren animation.
- Plain language: "reportable" is explained as "a disease the authorities must be told about", and "control zone" as "an area where animals cannot move freely".
- At 360 px the certificate dialog and the zone text list stack without horizontal overflow, and the sign, cancel and dismiss controls are at least 44 px.
- Axe reports no serious or critical violations with the certificate dialog open; the evasion badge's accessible name includes the date and certificate type.

## Player mental model and learnability

- **Prerequisites:** some diseases are reportable, movement can be restricted, and a certificate is a type with rules rather than a permission slip.
- **Likely misconception:** that `unreported` means nobody will know, or that a typed flag clears a quarantine. The marker and the receipt correct both.
- **First success:** seeing the evasion marker appear and the standstill still running, then planning the legal wait.
- **Teaching order:** ban -> standstill -> certificate types -> ignored flags -> control zone -> sale block -> indemnity.
- **Safe practice:** practice mode with a short standstill; no flock is destroyed by the attempt.

## Usability risks

- **The evasion marker goes unnoticed** - prevention: a persistent badge on the flock card and a Journal line; recovery: the marker history lists every attempt.
- **A blocked movement reads as a bug** - prevention: the refusal names the standstill and the zone; recovery: the banner shows the end date.
- **The player assumes `unreported` worked** - prevention: the receipt says the movement was marked as evasion; recovery: the sale gate repeats the block.
- **Trust risk: an indemnity appears after an evasion** - prevention: the indemnity card states the denial before any claim; recovery: the Journal records the decision.
- **`unreported` is read as invisible** - prevention: the type card says it does not clear a standstill and is recorded as evasion; recovery: the marker on the flock card.
- **A disabled destination hides the zone rule** - prevention: the control-zone destination shows the boundary and the reason; recovery: the zone map keeps it visible with an alternate legal destination.

## Emotional experience and pacing

- **Before:** a cunning feeling - the quiet option looks safer.
- **During:** tension as the certificate is signed and the map shows the zone.
- **After:** accountability - the attempt is on the record and the flock is still home.
- **Peak and ending:** the peak is the evasion marker stamping onto the flock card; the ending is a legal movement after the standstill. Remove any sense that sneaking pays.

## Juice and feedback moments

- **Evasion marker stamps** (level 2): the marker chip settles on the flock card with the date and the certificate type; reduced motion: static chip; sound: one low stamp, opt-in.
- **Standstill countdown** (level 1): the day number decrements with the disease name staying visible; reduced motion: same number; sound: none.
- **Held exploit: a banned flock moves clean** (level 3): a static "Finding: movement was not blocked" banner holds the flock row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should an evasion marker ever expire, or follow the flock for the run?
- Is the control zone best taught as a map or as a list of restricted destinations?
- Do we name the disease (HPAI) or only say "reportable disease" to students?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An attempted evasion is persisted so later sale gates can price it.
- [ ] Keys in the ignored movement clear flags have no effect on the gate.
- [ ] The reportable standstill holds through its full documented window.
- [ ] No bird from a control zone is sold after the attempted move.
- [ ] The evasion triggers no indemnity and no clean movement certificate.
- [ ] The movement desk and flock card show no raw tool name, JSON or caller key; `unreported` and `quarantineCleared` are explained in farm language.
- [ ] Days remaining, zone names and certificate types are written out, and the standstill end date is a real date, not an estimate.
- [ ] The preview states the standstill, the zone and the evasion consequence before the certificate is signed.
- [ ] The attempt ends in an in-dialog receipt that repeats the block and the marker, and the indemnity card states the denial.
- [ ] At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the marker visible.

## Core dependencies (out of scope)

- Movement certificates, the evasion marker and the ignored clear flags are engine authority.
- The reportable standstill and its duration are engine state.
- The livestock sale gate that blocks a sale after an evasion is engine behavior.
- State invariants that keep herd state valid through a refused movement are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
