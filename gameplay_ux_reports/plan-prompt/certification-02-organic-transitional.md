# Transitional organic certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-02-organic-transitional.md` against the current FarmBench dashboard.

## Verdict

Partially supported: the two certification tools exist in More Tools and status text reaches the inbox, but the distinctive transitional framing - reachable now, two records, 35% audit risk, a step toward organic - is nowhere in the UI.

## What the prompt asks for

- Label transitional organic clearly as the entry point: zero transition years, 9% premium, 1,500¢/acre, two required records, 35% audit chance.
- Distinguish it from full organic at every mention: its own badge and premium, not "almost organic" marketing.
- Let the player apply, keep two evidenced records, survive a more likely audit and claim 9% only at eligible outlets.
- Show the journey map: transitional now → organic after the multi-year transition.
- Teach that a higher audit chance means careful records, and make the audit process legible.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distinct transitional status/badge | no | partial | partial | `get_certifications` text in the inbox; `RecordsDialog` shows a `certification` kind row with no program distinction |
| Apply at 1,500¢/acre | partial | partial | partial | `apply_certification` in the generic `ActionDialog`; no fee total or premium summary |
| Two-record checklist 0/2 → 2/2 | no | no | no | `log_certification_record` is a generic form; no checklist or count |
| Audit chance and audit event | partial | partial | no | Audit facts may appear in inbox text or deadlines; no panel or persistent result |
| Buyer eligibility for 9% | no | no | no | No certification column in any sale view |
| Journey map to organic | no | no | no | No timeline or journey component |
| Duplicate-charge protection visible | partial | partial | no | Engine refuses duplicates, but only the raw code appears in `language.ts` |

## Gaps

- There is no certification hub, so transitional organic cannot be shown "beside" full organic as the prompt requires.
- The generic form does not state the premium, the two-record obligation or the 35% audit risk before applying.
- No record checklist or completeness state exists; the player cannot see one of two done.
- No sale preview carries a transitional premium line or a reason it is absent.
- Audit outcomes have no persistent home; a suspension would be a transient toast.

## Proposed UX

In the **Certifications hub**, show a **Transitional organic** card: badge "Transitional organic", "Reachable this season", 9% premium, 1,500¢/acre, "Records 1 of 2", "Audit risk 35% (about one in three)", status chip and a primary next action. A compact **Journey map** reads as text: "Transitional organic now → full organic after the 3-year transition". The card expands into a **two-row record checklist** (kind, evidence, date, complete/missing) with a direct "Add record" on each missing row, and an **Audit panel** showing chance, window, last result, suspension state and a recovery checklist. Applying shows a summary of fee total, premium, two-record obligation and audit risk before confirmation. The sale preview shows base price, a separate "Transitional organic +9%" line when the outlet participates, and a one-line reason when it does not.

## Data and server needs

- `TurnContext` projections: `certifications[]` with `program: 'organic_transitional'`, `status`, `premiumPct`, `feeCentsPerAcre`, `recordsRequired`, `recordsComplete`, `auditChancePct`, `auditWindow`, `lastAuditResult`, `suspendedReason`; plus `certificationRecords[]` and buyer eligibility.
- Expose the existing engine values from `src/farmbench/engine/certifications.ts` through `observation.ts`; do not recompute premiums client-side.
- Optional `GET /api/sessions/:id/certifications` in `manager.ts`.
- Redaction: seeds and hidden audit draws stay server-side; only published chance and results are exposed.

## Accessibility

- Badge names are full words, never an icon alone; the journey map also reads as a text list.
- Audit risk is a percentage plus a sentence ("about one in three applications").
- Checklist rows are real form rows with labels and error text.
- Numbers use tabular figures with units; status chips have text.
- Reduced motion disables the journey-map animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell transitional organic apart from full organic and why it is reachable now.
- [ ] The 1,500¢/acre fee and 9% premium are shown before and after applying.
- [ ] Two evidenced records are required and missing ones block the premium with a next action.
- [ ] The 35% audit chance and any audit event are explained and recoverable.
- [ ] Premium appears only on eligible outlets with a reason when absent.
- [ ] No duplicate charge is possible.
- [ ] The journey toward full organic is visible.

## Core dependencies (out of scope)

- Transition accounting, audit draws and premium settlement are core-owned; the UI displays status and eligibility.
- Which outlet accepts the certification is a catalog/markets concern; the UI reads it rather than guessing.
