# Pollinator-friendly certification - gameplay UX prompt

> Adapted from `prompts/plan-prompt/certification-06-pollinator-friendly.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"The bees have a home here, and I spray carefully." The player feels like a steward of the whole farm ecosystem: flowering habitat, careful spray timing and a label that buyers recognize, with the hive and the certificate connected in one story.

## Goals

- Present pollinator-friendly as a habitat and spray-practice claim: habitat work, low-drift spray tickets, buffer distance and complete records before a premium.
- Make the two evidence streams visible and separate: "Habitat" and "Spray practice", each with its own checklist.
- Show the buffer zone on the map and warn when a planned spray would endanger hives or habitat.
- Let the player apply, keep records, pass audit and claim the habitat-based premium only where eligible.
- Teach the link between pollination, hive health and the certificate without implying the badge alone guarantees yield.

## Where it appears

- **Guided Farm:** a "Make the farm pollinator-friendly" card when hives or flowering crops appear; a habitat step; a spray-safety warning before a risky application; a records reminder.
- **Manual:** Records → Certifications → Pollinator friendly row; field → Habitat tab; More Tools index for certification and record tools; the spray planner with pollinator warnings.
- **AI cockpit:** the model's habitat work, spray tickets, records, audit events and premium claims.

## Core loop

1. The player opens the pollinator card and sees the two evidence streams and the premium.
2. They do habitat work (planting, buffers, nesting) and/or plan low-drift sprays around hives.
3. They log the evidence for each stream; the checklist fills.
4. They apply for certification when the requirements are met and review the audit risk.
5. At sale they see the pollinator premium on eligible outlets and the records that support it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View pollinator status | Records → Certifications | None | Status, premium, habitat and spray checklists, audit |
| Plan habitat work | Habitat tab → "Add work" | Field, work kind, area, evidence | Habitat record counted; map updates |
| Log low-drift spray ticket | Spray planner → "Log ticket" | Field, product, wind, buffer, drift class | Spray-practice record counted |
| Check buffer | Field → Habitat tab | Field, hive location | Buffer distance status and warning |
| Apply | Card → "Apply" | Acres, confirmation | Fee charged; dated status |
| Preview sale | Sale screen | Crop, buyer | Premium line only when eligible |

- Habitat and spray forms use farm pickers: field from the field list (crop and hive distance shown), work kind and drift class from fixed lists, area bounded by the field's acres with an acre unit, wind a bounded number with its unit defaulted from the weather, and buffer distance computed and shown read-only - the player never types a field id or a buffer number.

## Screens and panels

- **Two-stream checklist:** Habitat rows (work kind, area, date, evidence) and Spray practice rows (ticket, drift class, wind, buffer, date), each with complete/missing status.
- **Habitat map layer:** flowering areas, buffers, hives and the buffer-distance ring, with a legend and a text list of the same information.
- **Spray safety card:** before a spray, the wind, drift, product bee hazard and buffer status; a warning with "choose a low-drift window" or "log a ticket" when risky.
- **Pollinator card:** badge, premium, fee, records complete, audit risk, status and next action.
- **Sale preview:** base price, pollinator premium line when eligible, reason when not.
- **Audit panel:** window, chance, result, suspension and recovery.

## Feedback and consequences

- **Before commitment:** fee, both record streams, audit chance, and the buffer rule in plain language.
- **Before a risky spray:** a warning that names the hazard (bee-toxic product, bloom stage, wind, buffer) and offers safer alternatives before the player commits.
- **After actions:** ledger lines, updated map layers, checklist rows and journal entries.
- A missing habitat or spray record blocks the premium and names which stream is incomplete.
- Audit and suspension are persistent and recoverable.
- **In-dialog receipt:** Apply ends on the pollinator card with a receipt - fee posted once, dated status, the two stream counts and the audit chance - and each habitat or spray ticket receipt shows the stream it counted, the row it completed and the buffer status at that moment.
- **Deal visible before commitment:** the spray safety card shows wind, drift class, product bee hazard and buffer distance together before the spray is confirmed, and the Apply summary repeats fee, both streams and the buffer rule in one block.

## Progression and unlocks

- Appears with the first hive or flowering crop. Early lessons are about buffers and spray timing; later the player manages habitat area and multiple hives.
- It connects with honey bee production, pollination contracts and the beekeeper contractor, becoming a broader pollinator strategy.

## Failure and recovery

- **Not eligible:** missing habitat or spray evidence; show which.
- **Risky spray:** warning with alternatives; if the player proceeds, the consequence is explained (drift, hive harm, record not counted).
- **Missing record:** pre-filled record form and deadline.
- **Ineligible outlet:** reason plus eligible alternatives.
- **Audit failure/suspension:** persistent banner, reason, recovery steps, next audit.
- **Duplicate application/payment:** link to existing status; no second charge.

## Workers and automation

- Habitat work and spraying can be scheduled through the plan queue; the checklist previews which records will be created.
- The beekeeper contractor or hive crew can appear as a duty; the pollinator card links to it.
- The AI cockpit shows each spray decision beside the drift and buffer evidence the model saw.

## Accessibility and comfort

- The map has a text-list equivalent; buffer status is a distance with a label, not only a ring.
- Hazard warnings use icon plus words plus colour.
- Checklists are real form tables with labels and error text.
- Numbers carry units (metres, ¢, %).
- Reduced motion disables map animations.
- Keyboard: the two checklists are tabbed tables, the map layer has a text list with the same rows, and the spray warning's alternatives are reachable without the mouse; Escape closes the ticket form and returns focus to the spray planner. At 360 px the stream checklists stack and the buffer label wraps under the map with no horizontal overflow; Log ticket and Apply stay 44 px targets and axe reports no serious or critical violations with the ticket form open.
- Names match visible content: buffer status is announced as "Buffer 42 metres, below the 60 metre minimum", and hazard warnings read icon plus words rather than colour alone.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be sprayed and that hives sit somewhere on the farm map; they do not need to know what a drift class means yet.
- **Likely misconception:** "the badge alone raises yield." The certificate earns a buyer premium from habitat and spray records; hive health and pollination are separate engine effects, and the card keeps them apart.
- **First success:** complete one habitat row and one low-drift spray ticket, and watch both checklist streams move from missing to complete.
- **Teaching order:** buffers first, then spray timing around hives, then habitat area, then the audit and the premium.
- **Safe practice:** the premium preview and audit-risk line update without applying, so a student can compare record sets before paying the fee.

## Usability risks

- **Spraying a blooming field without noticing the hive buffer** - prevention: the spray safety card shows wind, drift class and buffer status before confirm; recovery: the warning names the bee-toxic product and offers a low-drift window.
- **Assuming one evidence stream is enough** - prevention: the checklist labels Habitat and Spray practice separately with their own counts; recovery: the apply step names the incomplete stream and links to it.
- **Trusting a premium line on an ineligible outlet** - prevention: the sale preview shows the premium only when records and buyer eligibility both pass; recovery: the reason line names the missing stream or the ineligible outlet.
- **Reading a suspension as permanent** - prevention: the suspension banner shows the reason and the recovery steps; recovery: the reinstatement path is one click from the banner.
- **An unknown buffer reads as zero risk** - prevention: an unknown hive location shows "Buffer not checked - hive location unknown" and holds the spray at amber, never green; recovery: the card links to placing the hive or choosing another field.
- **One stream's count is mistaken for the whole checklist** - prevention: each stream shows its own "X of Y" and the apply step names the incomplete one; recovery: the blocked apply links straight to the missing stream.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - "can my farm be a good home for bees?"
- **During:** careful attention at the spray decision, where hive proximity makes the consequence feel real.
- **After:** quiet pride when the audit passes and the premium appears on a sale; honesty, not shame, after a suspension.
- **Peak and ending:** the audit verdict is the peak; the premium line on a settlement ticket is the ending. Remove any feeling that the certificate is a cosmetic badge.

## Juice and feedback moments

- **Checklist row completes** (level 1): the row ticks and the stream counter increments with a short "what this counts for" line; reduced motion: instant tick; sound: none.
- **Buffer ring on the map** (level 1): the distance ring is labelled in metres when a hive or field is focused; reduced motion: same static ring; sound: none.
- **Audit verdict** (level 2): the audit panel settles on pass or suspend with the reason and next step; reduced motion: final state with a highlight; sound: soft chime, opt-in.
- **Premium applied at sale** (level 2): the premium line appears on the ticket beside the records that support it; reduced motion: static line; sound: none.

## Open questions

- Should the buffer ring be visible by default or only while a spray is being planned?
- Which stream do students neglect first - habitat work or spray records - and should the checklist order change?
- Is a per-stream audit chance understandable, or does the card need one combined risk number?

## Acceptance criteria

- [ ] A student can explain the two evidence streams: habitat work and low-drift spray practice.
- [ ] Buffer distance is visible on the map and as text.
- [ ] A risky spray warns before commitment and names the hazard.
- [ ] The premium appears only with complete records and eligible outlets.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] The fee and obligations are shown before applying.
- [ ] Duplicate applications never charge twice.
- [ ] Field, work kind, drift class and product are picked from lists; area and wind are bounded and unit-labelled; buffer distance is computed and read-only.
- [ ] Apply and each ticket end in an in-dialog receipt that shows the stream counts and the buffer status at that moment.
- [ ] An unknown buffer reads "not checked", never zero risk, and a risky spray is warned about before commitment with named alternatives.
- [ ] Each stream shows its own count, and an incomplete apply names the stream it is missing.
- [ ] At 360 px the checklists and map text list do not overflow horizontally, and axe is clean with the ticket form open.

## Core dependencies (out of scope)

- Habitat accounting, drift decisions, buffer thresholds and premium settlement are core-owned; the UI presents the decisions and evidence.
- Hive health and pollination yield effects are engine mechanics; the UI links to them but does not promise a yield increase from the badge alone.
