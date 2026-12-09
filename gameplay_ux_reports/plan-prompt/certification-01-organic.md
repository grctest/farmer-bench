# Organic certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-01-organic.md` against the current FarmBench dashboard.

## Verdict

Partially supported: `apply_certification`, `log_certification_record` and `get_certifications` are available through More Tools and the inbox, but there is no Certification Hub, transition timeline, records drawer or buyer-eligibility view to carry the three-year lesson.

## What the prompt asks for

- Make the pathway legible at a glance: three-year transition, 18% premium, 3,000¢/acre application cost, one required record, 25% audit chance.
- Be honest that a fresh 365-day run cannot complete organic certification; show years remaining as a visible timeline.
- Let the player apply, keep records with evidence, prepare for an audit and see which buyers would pay the premium.
- Teach organic as a stewardship and market-access decision, not a quick margin.
- Keep every rejection specific and non-destructive, and never show a premium on an ineligible sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certification status at a glance | partial | partial | partial | `get_certifications` is a specialist read tool whose text lands in `InboxCard`; `RecordsDialog` lists certification entity ids with label/detail only |
| Apply with fee preview | partial | partial | partial | `apply_certification` through the generic `ActionDialog` schema; no per-acre total or "cannot complete this season" warning |
| Log a record with evidence | partial | partial | partial | `log_certification_record` generic form with schema fields; no checklist or completeness meter |
| Year-by-year timeline | no | no | no | Nothing projects transition years; `Hud` shows only day/phase/year |
| Audit countdown / status | partial | partial | no | Audit facts may appear in inbox text and deadlines; no certification-specific panel |
| Buyer eligibility / premium at sale | no | no | no | No certification column in any sale flow; `TurnContext` has no certification eligibility |
| Persistent suspension banner | no | no | no | `ErrorState`/toast only; no persistent certification state |

## Gaps

- The Records dialog is an id directory, not a certification hub: it has no status chips, progress, premium, fees or deadlines.
- `action-catalog.ts` has no certification verb, so Guided Farm never surfaces the pathway even when a record is due.
- No timeline component exists anywhere, and no projection of transition years in `TurnContext`.
- Sale screens (`sell` action, `sell_product` tool) show no certification eligibility or premium line.
- Audit events have no persistent banner; suspension would be lost as a toast.

## Proposed UX

Add a **Certifications hub** under Records with one row per program: name, status chip (Not applied / Transition / Certified / Suspended), "Year 1 of 3", premium, fee/acre, records complete, audit chance and next deadline. Selecting organic opens a detail page with tabs **Requirements · Records · Audit · Buyers · Timeline**. Requirements states in plain language what is needed and what is impossible this season. **Apply** opens a wizard: eligibility check, fee preview (acres × 3,000¢), confirmation sentence "This will not be certified in the current 365-day season", and a receipt. **Records** is a checklist drawer with kind, day, evidence and a missing-evidence warning; "Add record" opens a pre-filled form. **Buyers** lists outlets with "pays organic premium" / "does not" and a one-line reason. **Timeline** shows three year blocks, the current year highlighted, future years labelled "Projected". A suspension banner stays at the top of the hub and the sale screen shows a certification column with an inline reason when the premium is absent.

## Data and server needs

- `TurnContext` projections: `certifications[]` (`certificationId`, `name`, `status`, `transitionYear`, `transitionYears`, `premiumPct`, `feeCentsPerAcre`, `recordsRequired`, `recordsComplete`, `auditChancePct`, `nextDeadlineDay`, `suspendedReason`), `certificationRecords[]` and per-buyer `certificationEligibility[]`.
- The existing engine already tracks transition years, audit draws and premium settlement (`src/farmbench/engine/certifications.ts`); expose them through `observation.ts` rather than re-deriving in the client.
- Optionally `GET /api/sessions/:id/certifications` in `manager.ts` to keep the turn context bounded.
- Redaction: seeds only; certification status is public. Do not leak hidden audit RNG state.

## Accessibility

- The timeline reads as a text list ("Year 1 of 3, in progress") with visual blocks as decoration.
- Status uses text plus icon plus colour; premium and fee numbers are tabular with units.
- Forms group fields with labels and tie errors to fields.
- Audit events and deadlines appear in the event rail and remain reviewable.
- Reduced motion disables timeline animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell that organic takes three years and cannot complete this season.
- [ ] The application fee and per-acre basis are shown before confirmation.
- [ ] Records with missing evidence cannot be logged and explain what is needed.
- [ ] The premium appears only for eligible buyers with complete records.
- [ ] Audit and suspension states are persistent and recoverable.
- [ ] Duplicate applications never charge twice.
- [ ] The timeline persists across year boundaries and is inspectable.

## Core dependencies (out of scope)

- Multi-year transition accounting, audit randomness and premium proration at settlement are core-owned; the UI can only display status and eligibility honestly.
- Whether certification carries into a later run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not.
