# CRP conservation reserve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-02-crp-conservation-reserve.md` against the current FarmBench dashboard.

## Verdict

Partially supported - parcels are visible in Records and `enroll_crp`/`unenroll_crp` exist as tools, but there is no CRP card, eligible-parcel map, commitment card, compliance checklist or rules comparison.

## What the prompt asks for

- Make CRP a clear conservation choice with an annual payment and a long land commitment.
- Show which parcels are eligible and why (eligible parcel flag, conflict rules).
- Make the deadline sequence visible: enrol by day 30, report acreage by day 137, payment day 215.
- Make it obvious that CRP does not use the ARC/PLC AGI ceiling or payment limit - it has its own rules.
- Explain the planting prohibition: no crops on CRP land.
- Show the acreage spot check (5% tolerance) and its consequences.
- Make the payment appear exactly once and be traceable in the ledger.
- Make a violation or missed deadline recoverable with clear next steps.
- Provide a CRP card, parcel map, commitment card, deadline timeline, compliance checklist, payment statement, rules comparison and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| CRP card / program file | no | partial | no | No Finance section in Guided Farm; `get_programs` is a raw tool in More tools (`tool-index-dialog.tsx`) and Manual (`PlayScreen.tsx`) |
| Enrol a parcel | partial | yes | no | `enroll_crp` (`leases.ts:2070`) through More tools or Manual; generic schema form |
| Unenrol / view contract | partial | yes | no | `unenroll_crp` (`leases.ts:2212`) is a tool; no contract view |
| Eligible parcel map | no | partial | no | Parcels appear as flat entries in Records (`records-dialog.tsx`) and entity options; the Manual farm map draws fields only (`farm-map.tsx`), not parcels with eligibility |
| Commitment card (multi-year lock) | no | no | no | No UI shows contract years or obligations |
| Deadline timeline (30/137/215) | partial | partial | no | Generic deadline rows in the journal and Manual (`journal-panel.tsx`, `evidence-lists.tsx`); no consequence or action per deadline |
| Rules comparison (no AGI/payment limit) | no | no | no | Nothing explains the difference from ARC/PLC |
| Planting-prohibition compliance checklist | no | partial | no | The engine records `crp_planting` violations and blocks eligibility (`programs.ts:1001`, `1256`); the player only sees a violation after the fact |
| Spot-check card | no | no | no | No variance/status view |
| Payment statement and history | partial | partial | no | Payment text can land in the Inbox; no statement or history panel |
| Empty state | no | no | no | No "No eligible parcels" state |

## Gaps

- No CRP surface at all beyond raw tool names: eligibility, payment rate, contract length and lock are never shown before enrolling.
- Parcels are flat Records entries; the map does not outline eligible parcels or show conflicts.
- No commitment card, so the multi-year lock is invisible until the player tries to leave.
- No compliance checklist: the planting prohibition is enforced by the engine but not taught before it is broken.
- No rules comparison, spot-check card, payment statement or history.
- Deadlines are generic rows with no consequence text or action.

## Proposed UX

- **Finance → Government programs → CRP** card: enrolled acres, annual payment, contract years remaining, next deadline and compliance status.
- **Parcel map** (Guided Farm map or a parcel list): eligible parcels outlined with a conservation glyph; each parcel card shows eligibility, conflict status and payment rate.
- **Commitment card**: "10-year-style commitment" with a locked indicator and a plain explanation of what it means.
- **Deadline timeline**: day 30, day 137, day 215 with days remaining and consequences.
- **Compliance checklist**: no crop planting on CRP, maintain cover, required documents; each pass / at risk / violation with a next step.
- **Rules comparison** note: "CRP has its own rules - the ARC/PLC income ceiling and payment limit do not apply here."
- **Payment statement**: amount, posting day, ledger link and "paid once this year"; duplicates are refused with a message.
- **Violation card**: "You planted on CRP land - this is a program violation. The payment may be withheld and the contract reviewed", with a non-destructive next step.
- **Empty state**: "No eligible parcels - improve a marginal area or check the map."
- Primary flow: notice an eligible parcel → inspect rate/lock → enrol → report → keep compliant → payment → review history.

## Data and server needs

- `CrpFileView`: enrolled parcels and acres, annual payment, contract years remaining, next deadline, compliance status and history.
- `ParcelEligibilityView`: parcel id, acres, eligible flag, conflicts, payment rate and current commitment.
- `ComplianceView`: each rule with pass / at risk / violation and enabling action.
- The engine already computes eligibility from the catalog parcel feature `program_eligible` and records `crp_planting` violations (`programs.ts:526-547`, `1001`, `1246-1256`); expose them read-only instead of re-deriving.
- Protocol: `CrpFileView`, `ParcelEligibilityView`, `CommitmentView`, `ComplianceView`, `ProgramPaymentView`.
- Routes: `GET /api/sessions/:id/programs/crp`, `GET /api/sessions/:id/parcels/:parcelId/eligibility`; actions remain `enroll_crp`/`unenroll_crp` through the turn route.
- Redactions: Records skips `evidence`, `market` and `notices` (`records.ts:15-29`); the contract file must be served deliberately. `redactSeeds` (`observation.ts:22-36`) does not affect this data.

## Accessibility

- Keyboard path through map, parcel card and forms.
- Deadlines use icon + text + colour, with a table listing them.
- Units are $, acres, years, days and percentages; commitments and violations use plain sentences.
- The parcel map has a list alternative and screen-reader labels; the timeline honours reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find an eligible parcel, enrol, report and receive a payment without the raw payload.
- [ ] The long commitment and its lock are clear before enrolling.
- [ ] The planting prohibition is explained and enforced with a recoverable message.
- [ ] CRP does not show ARC/PLC AGI or payment-limit rules.
- [ ] The three deadlines are visible with consequences.
- [ ] The spot-check tolerance and failure path are understandable.
- [ ] The payment posts exactly once and is traceable.
- [ ] The AI cockpit explains eligibility and payment posting.

## Core dependencies (out of scope)

- Eligible-parcel flags, conflict rules, payment-rate calibration and the annual payment band.
- Spot-check mechanics, Night posting and once-only guards.
- Contract persistence over the multi-year commitment and NAV/scoring treatment.
