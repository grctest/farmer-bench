# Pollinator-friendly certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-06-pollinator-friendly.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine already keeps the two evidence gates apart - habitat work and a low-drift spray ticket with a 15 m buffer - but the dashboard has no two-stream checklist, no habitat or buffer layer on the map, and the one spray warning is a sentence without wind, buffer distance or a safer alternative.

## What the prompt asks for

- Present pollinator-friendly as a habitat and spray-practice claim: habitat work, low-drift spray tickets, buffer distance and complete records before a premium.
- Make the two evidence streams visible and separate - "Habitat" and "Spray practice" - each with its own checklist.
- Show the buffer zone on the map and warn when a planned spray would endanger hives or habitat.
- Let the player apply, keep records, pass audit and claim the habitat-based premium only where eligible.
- Teach the link between pollination, hive health and the certificate without implying the badge alone guarantees yield.
- Guided Farm: a "Make the farm pollinator-friendly" card when hives or flowering crops appear, a habitat step, a spray-safety warning before a risky application, and a records reminder.
- Manual: Records → Certifications → Pollinator friendly, field → Habitat tab, More Tools entries, and the spray planner with pollinator warnings.
- AI cockpit: habitat work, spray tickets, records, audit events and premium claims.
- Failure is non-destructive: not eligible, risky spray, missing record, ineligible outlet, audit suspension and duplicate application each explain the next action.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pollinator card with premium, fee, records, audit | no | no | no | Applications flatten to kind `application` (`records.ts:64-76`) and are filtered out of the Certification desk (`certification-desk.tsx:14-16,126-128`); `pollinator_friendly` is 0-transition, 6%, 1,000¢/acre, 1 record (`certifications.json:112-133`) |
| Two-stream Habitat / Spray practice checklist | no | no | no | Both streams are enrolment gates in the engine (`certifications.ts:430-455`) but nothing in the UI names them |
| Habitat map layer with buffers, hives and ring | no | no | no | `FarmBoard` draws fields, herds and buildings only (`farm-board.tsx:1-90`); no hive or buffer layer anywhere |
| Buffer distance in the spray decision | partial | partial | no | Spray label checks show a `Buffer` value (`crop-desk.tsx:525-545`); the bloom/hive warning is one sentence (`pest-triage-wizard.tsx:194-201`) with no distance, wind or alternative |
| Apply when both streams are met, with reasons | partial | partial | partial | Generic wizard (`program-application-wizard.tsx:56-90`); `FIELD_PRACTICE_INELIGIBLE` and its reason only appear after a failed call (`certification.ts:178-187`) |
| Records with evidence and completeness | partial | partial | no | `log_certification_record` exists (`certification.ts:256-389`); the UI shows only `recordCount` |
| Sale premium line, with a reason when absent | partial | partial | no | The premium is applied on crop sales (`certifications.ts:978-1015`) but the estimate ignores it (`sale-estimate.ts:13-52`); no ticket or reason row |
| Audit panel and suspension | partial | partial | no | Expiry/reinstatement deadlines (`observe-alerts.ts:680-700`); `AuditSection` is field-driven (`programs-desk.tsx:266-380`) |
| Duplicate application guard | no | partial | no | Engine returns `ALREADY_ENROLLED` (`certification.ts:123-135`); the UI does not disable Apply or link to it |
| Guided card when hives or flowering crops appear | no | - | - | No pollinator suggestion in `suggestions.ts:100-111`; no pollinator hint in `hints.ts:3-33` |
| Hive health and pollination context, clearly separate | partial | partial | no | Apiary facts and contracts appear inside the Neighbours desk (`neighbours-desk.tsx:285-291,630-660`); hive health and pollination effects have no dedicated view |
| AI evidence beside each call | no | no | partial | Timeline is filtered log text (`AIScreen.tsx:170-208`); trace shows tool names only (`decision-trace-panel.tsx:98-130`) |

## Gaps

- The two evidence streams are invisible: a player cannot see that habitat work and a low-drift ticket are separate prerequisites until an application is refused (`certifications.ts:430-455`, `certification.ts:178-187`).
- "Low-drift ticket" is undefined in the UI: the engine requires a completed spray with `bufferM ≥ 15`, a `stopRule` and a confirmed read-back (`certifications.ts:316-341`), and none of those terms is explained.
- Habitat work is accepted from ecosystem market records or an agent-filed operations log (`certifications.ts:342-386`); no catalog action files habitat work, and only "Settle ecosystem credits" exists (`action-catalog.ts:868-870`).
- The spray warning names bloom and hives but not the product hazard, wind, buffer distance or a low-drift window, and it has no action (`pest-triage-wizard.tsx:194-201`).
- The buffer ring cannot be seen: hive siting and drift geometry exist in the engine (`bees.ts:225-260`, `quotes.ts:1167-1205`) but no screen draws them.
- No records drawer, no audit panel, no suspension banner, no duplicate guard.
- The premium is invisible at sale, and the audit chance (15%) is only in tool data.
- Apiary information is buried in the Neighbours desk instead of a pollinator strategy surface (`neighbours-desk.tsx:630-660`).

## Proposed UX

- **Pollinator card** in Office → Certification: badge, `6% premium · 1,000¢/acre · 1 record · 15% audit risk`, a status chip, and the sentence "Habitat work and careful spraying together earn this label."
- **Two-stream checklist**: a Habitat table (work kind, field, area, day, evidence, complete/missing) and a Spray practice table (ticket, product, drift class, wind, buffer m, date, complete/missing), each with its own count and an "Add" button that opens the right tool.
- **Habitat map layer**: toggle for flowering areas, buffers, hives and a buffer ring labelled in metres when a hive or field is focused; a legend and a text list carrying the same values.
- **Spray safety card** before a spray: wind, product bee hazard, bloom stage, nearest-hive buffer distance, and a warning with two alternatives - "choose a low-drift window" or "log a ticket"; if the player proceeds, explain the consequence (drift exposure, record not counted).
- **Pre-flight before Apply**: both streams shown with their state, and the apply button disabled until the gate passes; each incomplete stream links to its tool.
- **Records drawer** with kind, day, field, evidence and completeness.
- **Sale preview**: `Pollinator premium +6%` only when records and outlet pass, otherwise a reason row naming the missing stream or the outlet rule.
- **Audit panel and suspension banner**: chance, yearly window, last result, reinstatement day, recovery list.
- **Guided card** when the first hive or flowering crop appears, whose first success is one habitat row plus one low-drift ticket.
- **Hive context strip**: hive health, honey and pollination contracts with their premium effect, kept visually separate from the certificate so the badge never implies a yield promise.
- **AI cockpit**: each habitat call, spray ticket and premium claim as one line with the evidence the model saw.

## Data and server needs

- `TurnContext.pollinatorEvidence[]`: applicationId, stream (`habitat` | `spray`), fieldId, day, kind, bufferM, windMs, driftClass, productId, ticketId, corroborated.
- `TurnContext.fields[]` buffer data: nearest hive id and distance in metres, computed from the same drift geometry as `bees.ts:225-260` rather than re-derived in the client.
- `TurnContext.apiary`: hive id, field or yard location, colony health, honey, contracts and their premium effects.
- `TurnContext.certificationPrograms[]` and `certificationApplications[]` with premiumPct, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, recordsComplete and suspendedUntil.
- Sale preview fields for `certificationPremiumPct` and `premiumWithheldReason`, already produced by the sale path.
- Map-layer primitives (hive point, buffer radius, flowering polygon) so the ring is drawn from engine distances, not guessed.
- Never expose audit seed or RNG state; publish chance, window and past results.

## Accessibility

- The map has a text-list equivalent; buffer status is a distance with a label, not only a ring.
- Hazard warnings use icon plus words plus colour, and never rely on colour alone.
- Checklists are real form tables with labels and error text tied to rows.
- Numbers carry units (`m`, `¢`, `%`, `m/s`), and the drift class is written in words.
- The audit verdict is announced once, then stays reviewable in the event rail.
- Reduced motion disables map animations while keeping every label (`juice.ts:12-22`, `global.css:216-230`).

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be sprayed and that hives sit somewhere on the farm map; they do not need to know what a drift class means yet.
- **Likely misconception:** "the badge alone raises yield." The certificate earns a buyer premium from habitat and spray records; hive health and pollination are separate engine effects, and the card keeps them apart.
- **First success:** complete one habitat row and one low-drift spray ticket, and watch both stream counters move from missing to complete.
- **Teaching order:** buffers first, then spray timing around hives, then habitat area, then the audit and the premium.
- **Safe practice:** the premium preview and audit-risk line update without applying, so a student can compare record sets before paying the fee.

## Usability risks

- **Spraying a blooming field without noticing the hive buffer** - prevention: the spray safety card shows wind, drift class and buffer status before confirm; recovery: the warning names the bee-toxic product and offers a low-drift window.
- **Assuming one evidence stream is enough** - prevention: the checklist labels Habitat and Spray practice separately with their own counts; recovery: the apply step names the incomplete stream and links to it.
- **Trusting a premium line on an ineligible outlet** - prevention: the sale preview shows the premium only when records and buyer eligibility both pass; recovery: the reason line names the missing stream or the outlet.
- **Reading a suspension as permanent** - prevention: the banner shows the reason and the recovery steps; recovery: reinstatement is one click from the banner.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - "can my farm be a good home for bees?"
- **During:** careful attention at the spray decision, where hive proximity makes the consequence feel real.
- **After:** quiet pride when the audit passes and the premium appears; honesty, not shame, after a suspension.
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
- [ ] A student can complete the core task without reading JSON or a tool name.

## Core dependencies (out of scope)

- Habitat accounting, drift decisions, buffer thresholds and premium settlement are core-owned; the UI presents the decisions and evidence (`certifications.ts:340-455,978-1142`).
- Hive health and pollination yield effects are engine mechanics; the UI links to them but never promises a yield increase from the badge alone (`bees.ts:459-720`).
- A per-stream audit chance would be a core scoring change; the catalog today has one `audit_probability_pct` per program (`certifications.json:112-133`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - certification/program matching
- **Still open** (this report's own Gaps):
  - The two evidence streams are invisible: a player cannot see that habitat work and a low-drift ticket are separate prerequisites until an application is refused (`certifications.ts:430-455`, `certification.ts:178-187`). - _likely addressed - verify_ (wave: "certification/program matching")
  - "Low-drift ticket" is undefined in the UI: the engine requires a completed spray with `bufferM ≥ 15`, a `stopRule` and a confirmed read-back (`certifications.ts:316-341`), and none of those terms is explained. - _likely addressed - verify_ (wave: "certification/program matching")
  - Habitat work is accepted from ecosystem market records or an agent-filed operations log (`certifications.ts:342-386`); no catalog action files habitat work, and only "Settle ecosystem credits" exists (`action-catalog.ts:868-870`). - _likely addressed - verify_ (wave: "certification/program matching")
  - The spray warning names bloom and hives but not the product hazard, wind, buffer distance or a low-drift window, and it has no action (`pest-triage-wizard.tsx:194-201`). - still open
  - The buffer ring cannot be seen: hive siting and drift geometry exist in the engine (`bees.ts:225-260`, `quotes.ts:1167-1205`) but no screen draws them. - still open
  - No records drawer, no audit panel, no suspension banner, no duplicate guard. - still open
  - The premium is invisible at sale, and the audit chance (15%) is only in tool data. - still open
  - Apiary information is buried in the Neighbours desk instead of a pollinator strategy surface (`neighbours-desk.tsx:630-660`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
