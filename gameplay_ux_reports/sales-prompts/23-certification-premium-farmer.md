# Certification premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/23-certification-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a Certification desk and a record-driven audit section exist, and the engine really pays, suspends and revokes certification premiums. But the premium never appears on a sale preview, the audit cannot be scheduled (it is seeded), transitional product is not labelled, and a revocation has no banner or channel closure.

## What the prompt asks for

- Certification as a story with stages: apply, transition, audit, certified, and revoked on failure.
- A Certification card with status pill, progress timeline, premium estimate and next action.
- A dossier with practices, records and evidence, met/unmet chips and a "fix this" link.
- An audit dialog with the inspector's checklist, readiness meter and a "this may revoke" warning.
- An audit report with findings ranked by severity and the premium now lost or retained.
- A premium line on real sale quotes, removed honestly after a failed audit.
- Transitional labelling: what the player may and may not call their product.
- Certified channels shown open while certified and closed after revocation.
- A guided "What is certification?" lesson after the first grain sale.
- Reapply after failure, with the revocation visible until a reapplication succeeds.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certification card with status, timeline, premium, next action | partial | no | no | `CertificationDesk` lists records with chips and hints (`components/game/certification-desk.tsx:134-170`), and the Programs desk has an audit card (`programs-desk.tsx:266-350`); no timeline or status pill. |
| Dossier with evidence groups and fix links | partial | partial | no | Record fields and a "what this means" hint line (`certification-desk.tsx:150-170,265-345`); no grouped dossier or per-requirement fix link. |
| Audit dialog with checklist and readiness | no | no | no | Audits are seeded by the run seed and explicitly not bookable (`tools/registry/certification.ts:78-104`; description `:86-87,397`); there is no schedule action. |
| Audit report with ranked findings | partial | partial | no | Findings exist as records and inbox entries; no severity ranking or "premium lost/retained" summary in the desk. |
| Premium line on the sale preview | no | no | no | `SaleableLotView` has no certification field (`_elysia/app/src/protocol.ts:646-673`); the preview ticket shows base/haircut/net only (`game/sale-estimate.ts:14-44`). The premium is applied only at settlement (`tools/registry/markets-tool-sell-spot.ts:389-402,689`; `tools/livestock/registry-livestock-sales.ts:922-935,1238-1242`). |
| Certified channel section | no | no | no | Buyer terms expose only band, blacklist and multiplier (`_elysia/app/src/sessions/observation.ts:420-430`); no channel requires/closed display. |
| Revocation visible and premium removed | partial | partial | no | Status resolves to suspended/expired (`engine/certifications.ts:80-113`) and the credentials slice carries it (`engine/observe-views.ts:1187-1218`; rendered raw at `market-desk.tsx:723`); no revocation banner, no affected-buyer list. |
| Apply and pay the fee | yes | yes | yes | `Apply for certification` (`game/action-catalog.ts:727-731`; `certification.ts:81-250`). |
| Log evidence records | yes | yes | yes | `log_certification_record` (`certification.ts:256`). |
| Read certification status and premium | yes | yes | yes | `get_certifications` (`certification.ts:391`); audit card reads record fields (`game/program-plan.ts:475-550`). |
| Transitional labelling | no | no | no | No lot or sale label; `organic_transitional` is a one-season program at a 9% premium (`engine/certifications.ts:29-42`), not a labelled transitional status. |
| Reapply / reinstate after failure | partial | partial | partial | `reinstate_certification` exists (`tools/registry/compliance.ts:1036`); the desk offers quick actions but no revocation-to-reapply path. |
| Honest premium after fraud/suspension | yes | yes | yes | `resolveCertificationSale` suspends on a caught false claim and withholds the premium (`engine/certifications.ts:978-1060`); result reports the reason and suspended ids (`registry-livestock-sales.ts:1623-1635`). |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview, slice or transcript covers part of it; no = nothing in that mode.

## Gaps

- The premium is invisible before the sale. The quote the player reads (`sale-estimate.ts:14-44`) cannot include certification because the lot view has no certification field; the multiplier is applied later in the tool (`markets-tool-sell-spot.ts:689`).
- The audit is the story's climax and the player cannot act on it: it fires from the seed (`certification.ts:78-104`), so a "Schedule audit" verb and an audit dialog would be a lie unless the engine exposes the seeded window as a read-only forecast.
- No revocation experience exists. Status is one string in a raw credentials slice (`market-desk.tsx:723`), with no banner, no affected-buyer list and no "premium removed" acknowledgement on the next sale.
- Transitional product is not labelled anywhere; the sale form cannot say "transitional - not certified".
- The Certification desk is a record browser with regex-driven hints (`certification-desk.tsx:26-56`), not a journey: the stages, the next milestone and the days remaining are not ordered.
- The audit card derives readiness from whatever fields a record happens to carry (`program-plan.ts:475-550`), so a missing field reads as "no audit status reported" rather than "2 requirements unmet".
- No guided lesson appears after the first grain sale; onboarding objectives stop at plant/tend/harvest/sell/day 7 (`game/tutorial.ts:77-105`).
- The certification premium and its withholding reason are returned in tool data (`markets-tool-sell-spot.ts:915-930`; `registry-livestock-sales.ts:1623-1635`) but not itemized by the outcome banner (`components/game/outcome-banner.tsx:194-240`).
- In the AI cockpit certification calls are grouped as `other` because no domain prefix matches `apply_certification`, `log_certification_record` or `get_certifications` (`game/decision-trace.ts:7-100`), so the operator cannot see the certification decision trail as a domain.

## Proposed UX

- **Certification card** in the farm state column: programme name, status pill (`Applying`, `Certified`, `Suspended`, `Expired`), a numbered stage timeline with the current stage, days remaining, the premium estimate labelled as an estimate, and one primary button for the next action.
- **Dossier drawer**: three groups - Practices, Records, Evidence - each row with a met/unmet chip, the record that satisfies it, and a `Fix this` verb that opens the right form prefilled. A readiness meter with a numeric score sits at the top.
- **Audit forecast panel** (replacing the impossible "Schedule"): "Next audit window: day 148 (seeded) - 2 requirements unmet". A `This may revoke your certificate` warning sits beside the confirm for any action that closes the gap late.
- **Audit report**: findings ranked by severity, each with what passed, what failed, the fixable requirement, and the premium now lost or retained.
- **Sale preview**: a certification line with the active multiplier beside the base price, or `No premium - certificate suspended` in the same slot. The line is only present when the engine would actually pay it.
- **Certified channels** on the Market board: open while certified, shown closed with the reason after revocation, and each card lists the affected buyers.
- **Revocation banner**: grey seal, the finding that caused it, the premium removed, and `Reapply` / `Reinstate` actions.
- **Transitional label** on lots and the sale form, with the allowed wording.
- **Post-sale lesson**: "What is certification?" after the first grain sale, one card with three outcomes (certified, suspended, expired).

Primary flow: card → dossier → fix the top unmet requirement → read the audit forecast → audit report → sell on a certified channel with the premium line → revocation banner if failed → reapply.

## Data and server needs

- Add certification terms to the sale quote projection: active premium, proration, and the withheld reason (`engine/certifications.ts:234-278,978-1060`), for both grain and livestock sales.
- Extend `SaleableLotView` or the sales desk with a certification summary per lot (`_elysia/app/src/protocol.ts:646-673`).
- Project the seeded audit window as a read-only forecast, since booking is not allowed (`certification.ts:78-104`).
- Expose per-requirement evidence status (met/unmet, expected vs filed records) from `certificationRecordsComplete` and `certificationPracticeReady` (`certifications.ts:387-568`).
- Publish the channel-to-certification requirement from the catalog so the Market board can show closed channels.
- Post revocation/suspension as a structured inbox item with the finding and affected buyers.
- Add certification domain mapping to the decision trace for the AI cockpit.

## Accessibility

- Status uses text + icon + shape; the timeline is a numbered list, not a color strip.
- The dossier is a real list with met/unmet words, keyboard reachable, with the fix verb in each row.
- Premiums show as money and as a percentage with the base price beside them.
- The audit warning is text, never a red flash, and is announced politely.
- Reduced motion disables the seal-stamp animation; the pill change and text carry the result.
- Focus returns to the certification card after any dialog closes.

## Player mental model and learnability

- **Prerequisites:** the student can read a sale quote, knows buyers can require standards, and understands that a certificate has a status.
- **Likely misconception:** certification is a one-time badge that permanently raises the price. It can be suspended or revoked, and the premium disappears with it.
- **First success:** apply to a programme, fix the top unmet requirement, pass an audit, and sell one lot with the premium line on the quote.
- **Teaching order:** what certification is → apply and fee → transitional wording → readiness → pass or fail → premium on the quote → revocation and reapply.
- **Safe practice:** a guided lesson after the first grain sale, a read-only audit forecast, and a practice dossier with unmet requirements and fix links.

## Usability risks

- **Selling a transitional lot as certified** - prevention: the transitional label sits on the lot and the sale form; recovery: `Sell as transitional` with its own honest label.
- **Expecting an audit with unmet requirements** - prevention: the readiness score and unmet chips are visible on the card; recovery: a per-requirement fix link and a reschedule/forecast explanation.
- **Assuming the premium survives a failed audit** - prevention: the audit report and the card warn before the next sale; recovery: a revocation banner, the affected-buyer list and a reapply path.
- **Trust risk - the estimated premium is treated as guaranteed** - prevention: the estimate is labelled and separated from the applied multiplier; recovery: the sale preview shows the active multiplier or "no premium" and the statement shows the settled line.

## Emotional experience and pacing

- **Before:** aspiration with a little wariness about the paperwork.
- **During:** focus while assembling the dossier; tension around the seeded audit window.
- **After:** pride when the seal is granted; honest disappointment on failure with a clear reapply path.
- **Peak and ending:** the audit result is the peak; the first certified sale quote with the premium line is the ending. Remove opaque rejection - every finding points to a fixable requirement.

## Juice and feedback moments

- **Seal stamp on a pass** (level 3): the seal stamps onto the card and the pill flips to Certified; reduced motion: pill change with text; sound: a stamp thump, opt-in.
- **Premium chip on the sale preview** (level 1): the certification line and multiplier appear beside the base price; reduced motion: same; sound: none.
- **Audit readiness meter** (level 1): the meter moves as requirements are met; reduced motion: numeric readiness; sound: none.
- **Revocation** (level 2): the seal greys out with the finding that caused it, not a red alarm; reduced motion: static state; sound: none.

## Open questions

- Should the first audit be passable from the dossier alone, or does it need one deliberate near miss to teach revocation?
- Do students distinguish "transitional" from "certified" without a comparison example?
- Is the premium better taught as a percentage or as dollars on a typical load?

## Acceptance criteria

- [ ] A player can apply, progress, pass an audit and sell certified without reading a tool name or JSON.
- [ ] The premium appears on a sale quote only while the certificate is active.
- [ ] A failed audit visibly revokes the certificate and removes the premium from the next sale.
- [ ] Premium channels are shown as closed after revocation, not merely relabelled.
- [ ] Transitional product is labelled clearly and cannot be sold as fully certified.
- [ ] The audit surface warns that failure may revoke before the player acts.
- [ ] Every finding in the audit report points to a fixable requirement.
- [ ] The result appears in the journal and inbox and links back to the certification card.

## Core dependencies (out of scope)

- Audit scoring, transition periods, renewal timing and premium percentages are engine and catalog calibration.
- Which channels require which certification is catalog truth.
- Compliance evidence requirements come from the compliance system; the UI presents the checklist.
- Audit scheduling is a seeded engine event; a bookable audit would need an engine change.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The premium is invisible before the sale. The quote the player reads (`sale-estimate.ts:14-44`) cannot include certification because the lot view has no certification field; the multiplier is applied later in the tool (`markets-tool-sell-spot.ts:689`).
  - The audit is the story's climax and the player cannot act on it: it fires from the seed (`certification.ts:78-104`), so a "Schedule audit" verb and an audit dialog would be a lie unless the engine exposes the seeded window as a read-only forecast.
  - No revocation experience exists. Status is one string in a raw credentials slice (`market-desk.tsx:723`), with no banner, no affected-buyer list and no "premium removed" acknowledgement on the next sale.
  - Transitional product is not labelled anywhere; the sale form cannot say "transitional - not certified".
  - The Certification desk is a record browser with regex-driven hints (`certification-desk.tsx:26-56`), not a journey: the stages, the next milestone and the days remaining are not ordered.
  - The audit card derives readiness from whatever fields a record happens to carry (`program-plan.ts:475-550`), so a missing field reads as "no audit status reported" rather than "2 requirements unmet".
  - No guided lesson appears after the first grain sale; onboarding objectives stop at plant/tend/harvest/sell/day 7 (`game/tutorial.ts:77-105`).
  - The certification premium and its withholding reason are returned in tool data (`markets-tool-sell-spot.ts:915-930`; `registry-livestock-sales.ts:1623-1635`) but not itemized by the outcome banner (`components/game/outcome-banner.tsx:194-240`).
  - In the AI cockpit certification calls are grouped as `other` because no domain prefix matches `apply_certification`, `log_certification_record` or `get_certifications` (`game/decision-trace.ts:7-100`), so the operator cannot see the certification decision trail as a domain.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
