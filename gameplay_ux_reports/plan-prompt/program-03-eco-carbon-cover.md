# Carbon cover ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-03-eco-carbon-cover.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Enrollment, verification, settlement and cancellation exist as generic tools, but the dashboard has no ecosystem hub, contract view, evidence checklist, permanence timeline or payment receipt, so the program is only reachable by browsing tool names.

## What the prompt asks for

- An Ecosystem hub showing the carbon-cover program with unit, rate, term, fees, enrolled acres, pending and paid credits.
- Field eligibility explained before enrollment, with a rate/fee/term/uncertainty/clawback preview.
- Enrollment once per field-program-year, with a dated contract and evidence due date.
- Evidence-based verification: cover practice plus soil test, imagery or filed records; missing or stale evidence named exactly.
- A verify verb, a payment receipt (gross credit, registry fee, net, NAV effect) and a stacking panel that blocks carbon + water + biodiversity on one acre-year.
- A permanence timeline and an early-exit flow that previews the clawback before charging it.
- An AI trace that shows eligibility check, evidence filing, verification and payment, or a specific rejection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Program hub with rate, term, fees, my credits | no | no | no | No ecosystem surface; `get_ecosystem_markets` output only lands in `InboxCard` as prose |
| Eligibility check with a reason | no | partial | no | `enroll_ecosystem_market` / `enroll_ecosystem_market_season` forms in `PlayScreen`; `FIELD_PRACTICE_INELIGIBLE` returns reasons in the tool result |
| Enrollment preview and confirm | no | partial | no | `ActionDialog` / `SchemaForm` + `PreviewResults`; fee, term, uncertainty and clawback are not laid out |
| Evidence checklist and verify | no | partial | no | `verify_ecosystem_credits` form; evidence kinds are form fields, not a checklist |
| Payment receipt with NAV effect | no | partial | no | `settle_ecosystem_credits` result appears in `InboxCard` / `JournalPanel`; no receipt card |
| Permanence timeline and clawback preview | no | partial | no | `cancel_ecosystem_enrollment` posts a fine; the preview is only `changedSections` in `PreviewResults` |
| Stacking / duplicate block explained | no | partial | no | `PROGRAM_CONFLICT` and `ALREADY_ENROLLED` are shown via `explainCode` fallback text in `JournalPanel` |
| Contract history inspectable | no | partial | partial | `RecordsDialog` lists opaque `record:<id>` rows; `RunDetail` transcript lists tool names |
| AI trace of the whole cycle | no | no | partial | `AIScreen` job logs plus `RunDetail` transcript entries |

## Gaps

- `GameScreen` has no Ecosystem card, wizard, contract detail or receipt. Ecosystem tools are only "specialist" actions inside `ToolIndexDialog`, labelled by a humanized tool name.
- `PlayScreen` exposes the tools but no program view: rates, term choices, enrolled acres and credit balances are never rendered.
- `TurnContext` (`protocol.ts:647`) has no ecosystem projection; `buildTurnContext` (`observation.ts:63`) passes `observation.ecosystemMarkets` through as untyped data that no component reads.
- `JournalPanel` reduces program outcomes to a generic code sentence; there is no clawback ledger line, NAV delta chip or due-date reminder.
- The Records directory (`records.ts`) flattens contracts into `record:<id>` with no program or field label, so it cannot serve as a hub.
- No stacking panel exists; conflicts are discovered only after the player submits and reads the refusal.

## Proposed UX

- **Ecosystem hub** (Records → Programs → Ecosystem, also a Guided Farm card when any field is eligible): three program rows (Carbon cover, Water quality, Biodiversity) with unit, published rate, term, fee, my acres, pending/paid credits and a status chip. Selecting carbon cover opens the carbon card.
- **Carbon-cover card:** practice badge, eligible-crop chips, `rate/acre-year`, an uncertainty sentence ("Credits are reduced by measurement uncertainty; the rate shown is before that haircut"), term selector (short-term vs standard) and a next-step line.
- **Enrollment wizard:** eligible field picker (ineligible fields greyed with the exact reason), acre summary, gross/net estimate, fee lines, clawback sentence, stacking check row, confirmation checkbox. The final button says `Enroll N acres for $X`.
- **Contract detail:** status chip (pending evidence / verified / paid / clawed back / expired), acre-years, evidence checklist, verification history, payments and a text permanence timeline ("Year 1 of 3 - 2 years remaining").
- **Evidence drawer:** rows for soil test, imagery and practice records with missing / stale / ready / rejected chips, source and expiry, and a link into the enabling screen.
- **Payment receipt:** `acre-years × rate`, uncertainty adjustment, gross credit, registry fee, net cash and `Added to NAV: +$X`.
- **Primary flow:** (1) the hub shows an eligible field and a rate; (2) Enroll opens the wizard with the fee and clawback visible; (3) after confirm the contract appears with an evidence due date; (4) the checklist names the missing evidence; (5) Verify previews the credit and posts one receipt; (6) the timeline offers Exit with a clawback preview.

## Data and server needs

- Add an `ecosystem` projection to `TurnContext`: enrollments (id, programId, fieldId, practice, acres, yearIndex, status, termYears, yearsRemaining, creditUnits, unit, rateCents, grossCents, feeCents, netCents, paidCents, clawbackProjectionCents, evidence[]), plus program catalog rows and stacking conflicts.
- Project evidence (soil-test record, imagery date, logged practice) as structured `{kind, status, sourceTool, obtainedDay, expiresDay}` rather than free text.
- Return `get_ecosystem_markets` as structured data in the inbox `details` (or a dedicated route) so the hub is not parsed from prose.
- Add inbox entries for verify/settle with `details` (units, rate, fee, net, NAV delta) and a `deadline` entry for the evidence due date with `enablingTool`.
- Label ecosystem records in `collectEntityRecords` with program and field instead of the generic `record` kind.
- Keep hidden uncertainty draws and seeds out of the payload (`redactSeeds` already strips seed-like keys).

## Accessibility

- Credits, rates and dollars use tabular figures with units attached ("0.35 t CO2e / acre-year", "$X net").
- Status is text plus icon plus colour; the permanence timeline is always also a text list.
- Wizard and evidence drawer trap focus, return it to the opening card, and announce step and status changes.
- Errors attach to the field or evidence row that caused them, with an inline hint.
- `prefers-reduced-motion` removes the credit-counter animation; final numbers remain.

## Acceptance criteria

- [ ] A student can find the program, enroll a field and understand rate, term and fees without reading JSON or a tool name.
- [ ] Enrollment, exit and any clawback are previewed and confirmed before money moves.
- [ ] Credits pay only with the real practice and required evidence, once per acre-year.
- [ ] The payment receipt shows credit units, rate, fee and net cash, and the NAV change is visible.
- [ ] A stacking conflict with another ecosystem program is explained, never silently allowed.
- [ ] Early exit shows the clawback rule before confirmation and leaves a visible ledger line if charged.
- [ ] Contract status, evidence deadlines and payments survive the year boundary and are inspectable.

## Core dependencies (out of scope)

- Credit rates, unit conversion, uncertainty math, evidence resolution, clawback percentages, NAV valuation and multi-year contract accounting are engine-owned; the UI can only display them.
- Catalog rows for programs, practices and eligible crops are content; the UI reads them and never invents a program.
- Whether a contract carries across a run or season is a runner/persistence decision; the UI shows carryover when it exists.
