# Certification premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/23-certification-premium-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Certification tools and records exist in Manual, and the engine observation already publishes status, record completeness and premium percentage, but Guided Farm has no certification card, dossier, audit dialog or premium line.

## What the prompt asks for

- A certification card with programme name, status pill (Applying, Transitional, Certified, Suspended, Revoked), progress timeline, premium estimate and a next-action button.
- A dossier drawer grouping requirements into practices, records and evidence with met/unmet chips and a "fix this" link.
- An audit dialog with the inspector's checklist, a readiness meter and a revocation warning before confirming.
- An audit report ranking findings by severity, what passed, what failed and the premium now lost or retained.
- A sale preview certification line with the multiplier applied, or an honest "no premium - certificate revoked" note.
- A Market section for certified channels, closed (not relabelled) after revocation.
- Transitional product clearly labelled and unable to be sold as fully certified.
- Journal/inbox results linked back to the certification card.
- An AI cockpit view of application, compliance fixes, audit decisions and certified-versus-uncertified price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certification card with status and timeline | no | no | no | No card; `sales.credentials.certifications` in `src/farmbench/engine/observe.ts:1737` carries status, record counts and premium but is unrendered |
| Dossier checklist with fix links | no | partial | no | `get_certifications` and `log_certification_record` are specialist tools listed in `tool-index-dialog.tsx`; the `SchemaForm` shows fields, not a requirement checklist |
| Audit dialog with readiness and warning | no | partial | no | `apply_certification` / `reinstate_certification` are generic forms; no readiness meter or revocation warning |
| Audit report with findings | no | partial | no | The inbox text blob (`InboxEntryView.text`) is the only report surface; `details` are primitives only |
| Premium line on sale preview | no | partial | no | `PreviewResults` shows code, changed sections and primitive details; no premium line |
| Certified channels section and closure | no | no | no | No Market component exists in `src/_astro/src` |
| Transitional labelling | no | no | no | Status is not displayed anywhere |
| Journal/inbox link to certification | no | no | no | `JournalPanel` lists inbox text without entity links |

## Gaps

- `TurnContext` has no certification projection; the data sits in raw `observation` (`src/_elysia/app/src/sessions/observation.ts:203`).
- `action-catalog.ts` has no certification verbs, so Guided Farm only offers the tools through the catch-all specialist list.
- `RecordsDialog` lists certification ids but no status or premium; `records.ts` detail keys do not include certification state.
- `ActionDialog` cannot show a dossier, readiness meter or revocation warning; `PreviewResults` cannot render an audit finding list or a premium line.
- There is no link from an audit report in the inbox to the certification card or the affected sale.

## Proposed UX

- **Certification card** (Guided Farm, right column beside HUD): programme name, status pill with icon and word, a four-step timeline (`Apply -> Transition -> Audit -> Certified`), `Premium +4% on certified sales`, and a primary `Next: schedule audit` button.
- **Dossier drawer**: three groups (Practices, Records, Evidence) with `met`/`unmet` chips, the current value versus requirement, and a `Fix this` button that opens the enabling tool form prefilled.
- **Audit dialog**: inspector checklist, readiness meter with a numeric label, and a bordered warning: `A failed audit revokes your certificate immediately and closes certified channels.` Confirm is a two-step action.
- **Audit report card** (journal/inbox tab): verdict banner, findings sorted by severity, each with `Requirement`, `What failed` and `Fix`; footer states `Premium retained` or `Premium lost: +4%`.
- **Sale preview**: a certification line `Certified premium +4% ($0.24/bu)` or `No premium - certificate revoked`, never a chip without a matching line.
- **Certified channels** (Market group): rows with channel, certification required, open/closed state and a reason when closed.
- **Primary flow**: card -> apply -> transition countdown -> dossier fixes -> schedule audit -> read report -> sell certified -> premium on the receipt -> revocation removes it.

## Data and server needs

- Add a `certification` projection to `TurnContext`: programme, status, stage, days remaining, premiumPct, records complete/expected, requirements (id, group, met, detail), audit readiness, last findings, `enablingTool`.
- Expose the existing `sales.credentials.certifications` slice (`certificationId`, `status`, `recordCount`, `expectedRecords`, `recordsComplete`, `cropIds`, `feeCentsPerAcre`, `premiumPct`, `enablingTool`) rather than the raw observation only.
- Return structured audit findings and the premium delta from `apply_certification`/audit tools into `InboxEntryView.details`.
- Include the certification premium line in the sale quote payload so the preview and receipt can agree.
- Redaction: keep audit scoring internals hidden; show pass/fail and the premium applied.

## Accessibility

- Status uses text + icon + shape; the timeline is readable as a numbered list.
- The dossier checklist is a real list, not a colour-coded grid.
- Premium amounts show as money and percentage with the base price beside them.
- Keyboard path: card -> Apply/Schedule -> dialog -> confirm; focus returns to the card.
- Reduced motion disables the seal-stamp animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A player can apply, progress through transition, pass an audit and sell certified without reading a tool name.
- [ ] The premium appears on a sale quote only while the certificate is active.
- [ ] A failed audit visibly revokes the certificate and removes the premium from the next sale.
- [ ] Premium channels are shown as closed after revocation, not merely relabelled.
- [ ] Transitional product is labelled clearly and cannot be sold as fully certified.
- [ ] Every finding in the audit report points to a fixable requirement.

## Core dependencies (out of scope)

- Audit scoring, transition periods, renewal timing and the premium percentages are engine and catalog calibration.
- Which channels require which certification is catalog truth.
- Compliance evidence requirements come from the compliance system; the UI presents the checklist.
