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

## Acceptance criteria

- [ ] A student can explain the two evidence streams: habitat work and low-drift spray practice.
- [ ] Buffer distance is visible on the map and as text.
- [ ] A risky spray warns before commitment and names the hazard.
- [ ] The premium appears only with complete records and eligible outlets.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] The fee and obligations are shown before applying.
- [ ] Duplicate applications never charge twice.

## Core dependencies (out of scope)

- Habitat accounting, drift decisions, buffer thresholds and premium settlement are core-owned; the UI presents the decisions and evidence.
- Hive health and pollination yield effects are engine mechanics; the UI links to them but does not promise a yield increase from the badge alone.
