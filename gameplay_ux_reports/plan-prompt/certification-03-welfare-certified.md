# Welfare certified - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-03-welfare-certified.md` against the current FarmBench dashboard.

## Verdict

Partially supported: welfare certification can be applied for and logged through the generic certification tools, but the herd welfare view, processor standing meter and honest activation-timing message that define this prompt have no representation.

## What the prompt asks for

- Present welfare certification as an animal-welfare status tied to processor reputation: livestock outlet premium, herd welfare requirements, records and audit.
- Make the context concrete: herds not fields, processors not grain buyers, welfare scores and standing not acreage.
- Show processor standing as a living meter that moves when welfare reputation is recorded.
- Be honest about timing: if a one-year transition means the premium cannot activate this season, say "available next season / carryover only".
- Keep records, audit, suspension and premium eligibility visible and recoverable.
- Distinguish a blocked premium from a blocked sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd welfare status/score | no | no | no | `SelectedEntity` shows herd species/head only; `WorkforcePanel` is labour-only; no Welfare tab on `FarmBoard` herds |
| Apply for welfare certification | partial | partial | partial | `apply_certification` via `tool-index-dialog.tsx` and the generic `ActionDialog`; herd-specific requirements are only schema hints |
| Log welfare records | partial | partial | partial | `log_certification_record` generic form; no checklist or standing response |
| Processor standing meter | no | no | no | No processor-standing projection or component anywhere |
| Livestock sale preview with premium | partial | partial | no | `sell-livestock` action exists, but the sale form shows no welfare premium line or reason |
| Audit status and suspension | partial | partial | no | Audit text may appear in the inbox/deadlines; no persistent panel |
| Activation timing disclosure | no | no | no | No transition timing copy in the certification form |

## Gaps

- `TurnContext.herds` carries only id/name/species/head; welfare score, certification status and processor standing are not projected.
- No herd detail surface exists beyond a one-line `SelectedEntity` card and the farm-board herd button.
- The livestock sale dialog does not show a premium line, a processor selector or a reason the premium is absent.
- The certification form does not disclose that a one-year transition may make the premium unreachable in a fresh run.
- Suspension has no persistent banner.

## Proposed UX

Selecting a herd opens a **Herd welfare** card: welfare score with a text band ("Good · 72/100"), certification badge, **processor standing meter** ("Trusted · 68/100, +4 this month"), records complete, audit status and one next action. Below it, a **Processor relationship** panel lists the processor, standing band, recent changes with dates and causes ("+4 after a welfare record and a clean audit"). The application dialog shows the herd summary, fee, records required, audit chance and a plain sentence: "Your premium cannot activate in this season; it carries into the next." At sale, the **Livestock sale preview** shows base price, a separate welfare premium line only when eligible, a processor standing note and one-line reasons when absent ("Records incomplete: missing annual welfare check"). Audit and suspension appear as a persistent banner with a recovery checklist, and the whole sequence is inspectable in a **Timeline** tab.

## Data and server needs

- `TurnContext` herd projection additions in `observation.ts`: `welfareScore`, `welfareBand`, `certificationStatus`, `recordsComplete`, `recordsRequired`, `auditChance`, `lastAuditResult`, `suspendedReason`.
- Processor data: `processors[]` with `standing`, `band`, recent `standingChanges[]` and `certificationRequirements[]`; plus per-outlet `welfarePremiumPct` for the sale preview.
- `certifications[]` entries scoped to a herd id, since welfare is herd-aware in `src/farmbench/engine/certifications.ts`.
- Optional `GET /api/sessions/:id/herds/:herdId/welfare` in `manager.ts`.
- Redaction: seeds only; standing and premium are public.

## Accessibility

- Standing is conveyed with a label and a meter, not colour alone; the recent-change list is text.
- Herd selection is a searchable picker with ear-tag/pen names, not raw ids.
- Premium and fee numbers are tabular with units.
- Audit deadlines appear in the event rail and remain reviewable.
- Reduced motion removes meter animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that welfare certification is tied to herds and processors, not fields and grain buyers.
- [ ] Processor standing is visible and its changes are explained.
- [ ] The premium appears only on eligible outlets with complete records.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] Duplicate applications never charge twice.
- [ ] The full timeline is inspectable after the run.

## Core dependencies (out of scope)

- Transition-year accounting that can make the premium unreachable in a fresh run is core-owned; the UI must disclose it, not hide it.
- Processor welfare scoring and premium settlement are core/catalog concerns; the UI reads and explains them.
