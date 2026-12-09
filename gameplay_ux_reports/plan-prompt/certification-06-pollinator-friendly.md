# Pollinator-friendly certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-06-pollinator-friendly.md` against the current FarmBench dashboard.

## Verdict

Partially supported: pollinator certification tools are reachable and hive-related tools exist, but the two evidence streams, habitat map layer, buffer ring and pre-spray pollinator warning have no UI, so the stewardship story cannot be seen.

## What the prompt asks for

- Present pollinator-friendly as a habitat and spray-practice claim: habitat work, low-drift spray tickets, buffer distance and complete records before a premium.
- Make the two evidence streams visible and separate: "Habitat" and "Spray practice", each with a checklist.
- Show the buffer zone on the map and warn when a planned spray would endanger hives or habitat.
- Let the player apply, keep records, pass audit and claim the premium only where eligible.
- Teach the pollination/hive-health link without implying the badge alone guarantees yield.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-stream checklist (habitat / spray) | no | no | no | `apply_certification` and `log_certification_record` are generic forms; no stream separation |
| Habitat map layer and buffer ring | no | no | no | `farm-board.tsx` and `FarmMap` render fields only; no hives, habitat or buffer geometry |
| Spray safety warning | no | partial | no | `spray` action form is schema-driven; no bee-hazard, wind, bloom or buffer warning component |
| Log low-drift ticket | partial | partial | no | Specialist tools via `tool-index-dialog.tsx`; no ticket form |
| Apply and audit | partial | partial | partial | Generic certification tools; audit only in inbox text |
| Premium at sale | no | no | no | No certification eligibility on sale forms |

## Gaps

- Habitat work, hives and buffer distance are not projected into `TurnContext` or any map component.
- The spray action does not surface pollinator hazard before submission; `ActionDialog` shows only the tool's own schema fields.
- There is no two-stream checklist or completeness state.
- Certification status and audit results live only in inbox text.
- No sale preview carries a pollinator premium line.

## Proposed UX

Add a **Pollinator-friendly** card with two side-by-side checklists - **Habitat** (work kind, area, date, evidence) and **Spray practice** (ticket, drift class, wind, buffer, date) - each row showing complete/missing and a direct action. A **Habitat map layer** toggle shows flowering areas, buffers, hives and the buffer-distance ring with a legend and a text list of the same data. Before a spray, a **Spray safety card** interrupts the confirm step when risk is high: it names the hazard (bee-toxic product, bloom stage, wind, buffer) and offers "Choose a low-drift window" or "Log a ticket". The application dialog shows fee, both streams, audit chance and the buffer rule in plain language. At sale, the premium appears as a separate line only when records are complete and the outlet is eligible, with a reason otherwise.

## Data and server needs

- `TurnContext` additions: `pollinator` (`habitatAreas[]`, `hives[]`, `bufferMetres`, `bufferStatus`, `sprayTickets[]`, `habitatChecklist`, `sprayChecklist`), `certifications[]` for the pollinator program, and buyer eligibility.
- The spray tool already evaluates label, weather and pollinator constraints; expose its structured decision (hazard, wind, buffer, alternatives) in `TurnResultView` / `PreviewResult.details` rather than as prose.
- Hive data from the apiary state; habitat records from field history.
- Optional `GET /api/sessions/:id/pollinator` in `manager.ts`.
- Redaction: seeds only; hive and buffer data are public.

## Accessibility

- The map has a text-list equivalent; buffer status is a distance with a label, not only a ring.
- Hazard warnings use icon plus words plus colour.
- Checklists are real form tables with labels and error text.
- Numbers carry units (metres, ¢, %).
- Reduced motion disables map animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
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
