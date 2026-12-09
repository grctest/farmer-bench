# Predatory mite release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-04-predatory-mite.md` against the current FarmBench dashboard.

## Verdict

Partially supported: the mite release is technically available as a specialist tool, but the dashboard does not distinguish disease from insect pressure, does not show the low efficacy band, and has no health tab where this prompt's lesson could live.

## What the prompt asks for

- Present predatory mites accurately: gray leaf spot (a disease, not an insect), 2,000¢/acre, 28 days, provisional 0.25 efficacy (the lowest band).
- Teach the difference between pest control and disease-pressure management without pretending the mite is a fungicide.
- Be honest about lower efficacy: show the band, the suppression floor and a "scout more often" recommendation.
- Keep the 28-day window, cap, duplicate rule and expiry visible.
- Compare with a fungicide on cost, duration, residue and expected effect.
- Link the release to disease severity readings and harvest quality.
- Keep stable and improved outcomes distinct: never round a flat result up to a win.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scout field health / disease severity | partial | partial | partial | `scout` is grouped under crops; there is no Health tab and no severity projection in `SelectedEntity` |
| Disease pressure card separate from pests | no | no | no | `FarmBoard` and `SelectedEntity` show crop/stage/acres only; no disease model in the view |
| Treatment comparison (mite vs fungicide) | no | no | no | No comparison component; `ActionDialog` shows one tool at a time |
| Release with total, band and expiry | partial | partial | no | `release_beneficials` via `tool-index-dialog.tsx`; generic schema fields only |
| Active release + history | partial | partial | no | `get_field_status` text in `InboxCard`; no card or history table |
| Honest outcome copy (held vs improved) | no | no | no | No severity-outcome component or copy exists |

## Gaps

- There is no field **Health** tab and no disease-severity projection, so the player cannot see what the mite is supposed to manage.
- The generic form labels the species field `beneficialId`; nothing says "living control (disease)" or warns that this is not an insect treatment.
- Efficacy band, suppression floor and provenance are not shown anywhere.
- Expiry, cap and duplicate feedback exist only as engine codes.
- `AIScreen.tsx` cannot pair the release with the disease reading that motivated it.

## Proposed UX

Add a **Field → Health** tab beside Pests. A **Disease pressure card** shows "Gray leaf spot · moderate · spreading · 38% of field area" with a "What can I do?" button. The planner opens a **Treatment comparison** where the mite card is explicitly labelled "Living control (disease)" and compared with a fungicide on cost, duration, efficacy band, residue and a "best when" line. The **Release dialog** shows 2,000¢ × acres, the 28-day expiry, the cap meter and a callout: "Provisional 0.25 band - lower than a fungicide. Some disease pressure may remain even at full effect. Scout again in 7 days." After release, the active card shows the target disease, days remaining and a "Scout severity" action. The follow-up result uses two distinct strings: "Severity held steady" and "Severity improved". History keeps expired rows with the observed severity change. Empty state: "No living controls on this field. Mites are slower and gentler than a fungicide - scout first."

## Data and server needs

- `TurnContext` projections: `fields[].diseases[]` (`diseaseId`, `severity`, `trend`, `affectedPct`), `fields[].beneficialReleases[]`, and `beneficials[]` catalog rows with `efficacyBand`, `provisional`, `targetDiseases[]`.
- A fungicide comparison needs `products[]` entries with price, residual duration and efficacy/PHI metadata already in the catalog; expose them in the context projection.
- Structured release rejection details (cap, duplicate, wrong target) from `release_beneficials`.
- Optional `GET /api/sessions/:id/fields/:fieldId/health` in `manager.ts` if the context grows too large.
- Seed redaction is unchanged; disease and product data are public.

## Accessibility

- Disease and pest panels are distinguished by headings and text, not colour alone.
- The efficacy band is "provisional 0.25" with a source line and a short floor explanation.
- Tables have real headers and tabular numbers with units.
- Severity bars carry text values; charts have data-table alternatives.
- Reduced motion removes pulses and bar animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell that mites target gray leaf spot, a disease, and not insects.
- [ ] The efficacy band is shown as provisional and lower than the chemical alternative.
- [ ] Total cost and the 28-day expiry are visible before confirmation.
- [ ] Active releases and expired history are both inspectable.
- [ ] The follow-up result distinguishes stable from improved.
- [ ] The release is linked to the harvest outcome in the journal.

## Core dependencies (out of scope)

- Disease-pressure modelling, suppression and harvest settlement are core-owned; the UI presents the provisional band and observed severity.
- Cash-only purchasing is a catalog limitation; a lot picker appears only when real beneficial lots exist.
