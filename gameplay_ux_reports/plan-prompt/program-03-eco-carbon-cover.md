# Carbon cover ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-03-eco-carbon-cover.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine can enroll, verify, settle and cancel a carbon-cover contract, but the dashboard has no ecosystem hub, contract view, evidence checklist, permanence timeline or payment receipt, so the program exists only as generic specialist forms and a market-desk fact slice.

## What the prompt asks for

- An "Ecosystem income" card in the Guided plan queue and Holdings, plus a hub table of the three programs with unit, rate, term, fee, my acres and my credits.
- A carbon-cover card naming the required practice, eligible crops, `tCO2e / acre-year` unit, rate, measurement-uncertainty note, term choices, registry fee and the next step.
- An eligibility check that explains ineligibility by exact practice or crop reason.
- An enrollment wizard with eligible-field picker, acre summary, rate and fee preview, short-term vs standard term, clawback summary and a confirmation checkbox.
- Evidence-based verification: the recorded cover practice plus a current soil test, fresh imagery or filed records, with a checklist that names missing or stale evidence and a "Verify credits" verb.
- One payment per acre-year with a receipt showing acre-years × rate, uncertainty adjustment, gross credit, registry fee, net cash and the NAV effect - never a silent balance change.
- A contract detail with status chip, permanence timeline, verification history, payments and an early-exit preview of the clawback before it is charged.
- A stacking panel that blocks carbon plus water-quality or biodiversity on the same acre-year and explains the conflict.
- An AI trace that shows eligibility, evidence filing, verification and payment, or a specific rejection without blind retry.
- Progression from one eligible field to multiple fields, standard terms and cross-program stacking choices; failures that are specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ecosystem hub with rate, term, fees, my credits | no | partial | no | `ProgramsDesk` groups generic records (`programs-desk.tsx:444-451`); ecosystem records project as kind `record` (`records.ts:218-222`) and fail `PROGRAM_KIND` (`programs-desk.tsx:29-32`); the market desk renders `sales.ecosystem` only as flat facts (`market-desk.tsx:731`, `market-depth.tsx:614-638`) |
| Program card with practice, crops, unit, uncertainty | no | no | no | No ecosystem component exists under `src/_astro/src`; the catalog row is `programs.json:5-21` and is never read by the client |
| Eligibility check with a reason | no | partial | partial | The specialist form calls `enroll_ecosystem_market_season` (`tools/registry/programs.ts:1511`) which returns `FIELD_PRACTICE_INELIGIBLE` with reasons (`tools/registry/programs.ts:1545-1551`); there is no pre-check, only post-submit refusal |
| Enrollment preview and confirm | no | partial | no | `ProgramApplicationWizard` offers program, acres and review (`program-application-wizard.tsx:51-103`); its preview uses generic heuristics (`program-plan.ts:112-198`) with no rate, term, uncertainty or clawback line |
| Contract detail with term and status | no | partial | no | Enrollment writes `contractYears`, `termYears`, `endsYearIndex`, `endsDay` (`ecosystem-markets.ts:152-191`); only the contract-end deadline surfaces (`observe-alerts.ts:947-964`) and the record is a generic row |
| Evidence checklist and verify verb | no | partial | partial | Evidence kinds are engine-only (`ecosystem-markets.ts:318-330`); verify needs `fieldId`, `loggedActions` and `practice` (`advanced-systems.ts:2052-2128`); results land in the journal details expander (`journal-panel.tsx:199-224`) |
| Payment receipt with NAV effect | no | partial | partial | `settle_ecosystem_credits` returns `paymentCents` and the record (`advanced-systems.ts:2207-2209`); verified credits feed NAV (`scoring.ts:227-234`, `ecosystem-markets.ts:582-599`); the projection hardcodes `settlementQuoteCents: 0` (`observe-views.ts:1365-1367`) |
| Stacking and duplicate blocked and explained | no | partial | no | Engine checks exist (`ecosystem-markets.ts:288-315`) and return `ALREADY_ENROLLED` / `PROGRAM_CONFLICT` (`tools/registry/programs.ts:1573-1601`); the client has no stacking panel and `explainCode` falls back to a humanized code (`language.ts:32-38`) |
| Permanence timeline and clawback preview | no | partial | no | `programTimeline` reads dated record fields (`program-plan.ts:363-394`); `cancel_ecosystem_enrollment` posts a real clawback (fine + cash + payable) with no preview (`tools/registry/programs.ts:1691-1812`) |
| AI trace of the whole cycle | no | no | partial | `buildDecisionTrace` aggregates tool counts and errors by domain (`decision-trace.ts:166-241`); the transcript lists tool calls, codes and summaries (`RunDetail.tsx:607-620`) |

Legend: yes = the mode has a working, feature-specific path; partial = reachable only through a generic desk, form or trace; no = no mode-specific support.

## Gaps

- `GameScreen` has no ecosystem card, wizard, contract detail or receipt; the whole right rail is HUD, workforce, suggestions, objectives, achievements and journal (`GameScreen.tsx:920-988`).
- Carbon-cover tools appear only as `specialist` buttons labelled by humanized tool name (`action-catalog.ts:1222-1243`), mixed into a wall of every other uncovered tool.
- The carbon-cover catalog row (`programs.json:5-21`) - 5-year term, model measurement, third-party verification, 350 c/acre registry fee, 1800 c credit price, `tCO2e` - is never rendered.
- `ProgramsDesk` flattens ecosystem contracts into kind `record` rows with no program, field or acre-year label, so the "program hub" cannot find them at all.
- The ecosystem market slice publishes `settlementQuoteCents: 0` and `evidenceLogged: 0` unconditionally (`observe-views.ts:1365-1367`), so even the existing fact display is misleading about a verified contract.
- No evidence freshness exists in the UI for soil tests (`field-work.ts:1032`), imagery (`imagery.ts:26-108`) or logged practice, so a student cannot tell ready from stale before verifying.
- The payment is a generic journal line: no credit units, rate, fee, net or NAV delta chip; `navDelta` (`program-plan.ts:563-591`) only renders if the record carries NAV fields, which ecosystem records do not.
- `hints.ts` has no program hint (`hints.ts:3-32`) and `glossary.ts` has cover-crop and easement but no carbon-credit, acre-year, registry-fee or permanence entry (`glossary.ts:64-68`, `glossary.ts:366-370`).
- `suggestions.ts` never proposes an ecosystem opportunity or evidence deadline; only a generic deadline row (`suggestions.ts:307-320`).
- Term choice is absent: the wizard cannot select the one-season option even though `enroll_ecosystem_market_season` exists (`tools/registry/programs.ts:1511-1516`).
- No mode or autonomy label sits beside a program action, and a model-chosen enrollment reads exactly like a human one.

## Proposed UX

- **Ecosystem hub** (Office → Programs → Ecosystem, and a Guided Farm card when any field qualifies): three rows - Carbon cover, Water quality, Biodiversity - each with practice badge, unit, published rate, term, fee, my acres, pending and paid credits, and a status chip. One row expands; the other two stay summary lines.
- **Carbon-cover card:** `🌱 cover crop` badge, eligible-crop chips, `0.35 tCO2e / acre-year`, a plain uncertainty sentence ("Credits are reduced when measurement is uncertain; the rate is before that haircut"), the short-term/standard term selector, and a next-step line that changes with state ("Get a soil test", "Enroll a field", "Verify credits").
- **Enrollment wizard:** field picker filtered to eligible fields (ineligible ones greyed with the exact reason), acre summary, a rate line, a fee line, a gross-to-net estimate labelled estimate, the clawback sentence, a stacking-check row and a confirmation checkbox. The primary button reads `Enroll N acres for $X`.
- **Contract detail:** status chip (pending evidence / verified / paid / clawed back / expired), acre-years, an evidence checklist, verification history, payments and a text permanence timeline ("Year 1 of 5 - 4 years remaining").
- **Evidence drawer:** soil test, imagery and operations-log rows with missing / stale / ready / rejected chips, the day obtained, the expiry and a link to the enabling screen.
- **Payment receipt:** `acre-years × rate`, uncertainty adjustment, gross credit, registry fee, net cash and `Added to NAV: +$X`, with the settled values in tabular figures.
- **Stacking panel:** the other contract on the same acre-year, its program and status, and a plain sentence: "One acre-year can earn only one ecosystem credit."
- **Primary flow:** (1) the hub shows an eligible field and rate; (2) Enroll opens the wizard with term, fee and clawback visible; (3) the contract appears with an evidence due date; (4) the checklist names the missing soil test; (5) Verify previews the credit and posts one receipt; (6) the timeline offers Exit with a clawback preview.

## Data and server needs

- Add an `ecosystem` desk projection carrying enrollments (id, programId, fieldId, practice, acres, yearIndex, termYears, yearsRemaining, status, creditUnit, creditsIssued, rateCents, grossCents, registryFeeCents, netCents, paidCents, clawbackProjectionCents, evidence[]).
- Replace the hardcoded `settlementQuoteCents: 0` and `evidenceLogged: 0` (`observe-views.ts:1365-1367`) with the record's quote, filed evidence count and evidence kinds.
- Project evidence as `{kind, status, sourceTool, obtainedDay, expiresDay}` from soil tests (`ecosystem-markets.ts:332-343`), imagery (`ecosystem-markets.ts:346-357`) and the operations log (`ecosystem-markets.ts:230-240`).
- Label ecosystem records in `collectEntityRecords` with program and field instead of the generic `record` kind (`records.ts:64-76`, `records.ts:218-222`).
- Pass `get_programs`/`get_disaster_aid_status`-style structured summaries through the inbox `details` field (`manager.ts:172-192`) so the hub does not parse prose.
- Add inbox entries for verify and settle with units, rate, fee, net and NAV delta, and an evidence-due deadline with `enablingTool` (the contract-end deadline already exists at `observe-alerts.ts:947-964`).
- Include the program catalog rows (`programs.json`) in the session context so the card reads real terms rather than hard-coding them.
- Keep hidden uncertainty draws and seeds out of the payload; the existing redaction already strips seed-like keys.

## Accessibility

- Every credit, rate and dollar value uses tabular figures with its unit attached (`tCO2e / acre-year`, `$X net`).
- Status uses text plus icon plus colour; the permanence timeline is always also a text list.
- Wizard and evidence drawer trap focus, return it to the opening card and announce step and status changes politely.
- Errors attach to the field or evidence row that caused them, with an inline hint.
- `prefers-reduced-motion` (already honoured in `global.css:216`) removes the credit counter; the final numbers remain.
- The stacking panel's conflict is stated in words, not by a red border alone.

## Player mental model and learnability

- **Prerequisites:** the student has planted or planned a cover crop, knows an acre-year is one acre for one year, and understands a program may ask for evidence before it pays.
- **Likely misconception:** enrolling is enough to get paid, and the published rate is the money that will arrive. The checklist must show practice plus evidence, and the card must label the rate as an estimate before uncertainty and fees.
- **First success:** enroll one field on the short-term contract, file one evidence item, verify, and read a receipt with gross credit, registry fee and net cash.
- **Teaching order:** the cover practice, the evidence kinds, verification, the receipt, then permanence and clawback - each step naming the next.
- **Safe practice:** a one-year contract when offered, plus a non-committal exit preview, so one season can finish and pay before a multi-year term.

## Usability risks

- **Enrolling with no cover practice on record** - prevention: the eligibility row names the missing practice before the wizard opens; recovery: a link to the field to plant or log it.
- **Missing or stale evidence at verify** - prevention: the checklist shows each evidence kind with its expiry and a ready/stale chip; recovery: the verify button explains exactly what will fail and what to file instead.
- **Reading the published rate as the settled payout** - prevention: the rate is labelled an estimate and the receipt itemizes uncertainty and registry fee; recovery: a "why is this lower?" note that names the uncertainty adjustment.
- **Stacking the same acre-year across programs** - prevention: the stacking panel blocks a conflicting enrollment; recovery: show the other contract and let the player choose which to keep.
- **Clawback arriving as a surprise** - prevention: the timeline and exit preview show the projected liability; recovery: a named ledger line with the reason stays visible.
- **A model-chosen enrollment looking human** - prevention: an autonomy label (`AI`, `AI-assisted`, `Human`) beside every program action; recovery: the label links to the cockpit turn that made the choice.

## Emotional experience and pacing

- **Before:** hopeful stewardship - good practice turning into income.
- **During:** disciplined evidence gathering with mild uncertainty about the payout.
- **After:** pride in a verified receipt and honesty about measurement uncertainty.
- **Peak and ending:** the verified payment receipt is the peak; the permanence timeline at exit is the ending. Remove any greenwashing glow - the uncertainty note keeps it honest.

## Juice and feedback moments

- **Contract signed** (Guided Farm level 2, Manual 1, AI cockpit 0): the contract card stamps and year one fills on the timeline; reduced motion: instant fill; sound: none.
- **Credits verified into the receipt** (Guided Farm level 3 as a rare milestone, Manual 1, evidence 0): credits tick into the receipt and the uncertainty adjustment settles before net, ending exactly on the settled value and skippable; reduced motion: final values with a 150 ms highlight; sound: soft chime, opt-in.
- **Clawback preview** (Guided Farm level 1 as a decision surface): the projected liability line appears in amber before the exit confirmation, with no pulse behind the confirm; reduced motion: same; sound: none.
- **Stacking conflict** (Guided Farm level 1): the conflicting contract row appears with the acre-year it occupies; reduced motion: same; sound: none.

## Open questions

- Is a one-year contract enough to teach permanence, or does it hide the multi-year trade-off?
- How should measurement uncertainty be explained so a student trusts the number without feeling cheated?
- After one season, can a student tell carbon, water-quality and biodiversity credits apart?
- Does a receipt with gross, uncertainty, fee and net teach the economics, or is it one line too many for a first session?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find the program, enroll a field and understand rate, term and fees without reading JSON or a tool name.
- [ ] Enrollment, exit and any clawback are previewed and confirmed before money moves.
- [ ] Credits pay only with the real practice and required evidence, once per acre-year.
- [ ] The payment receipt shows credit units, rate, fee and net cash, and the NAV change is visible.
- [ ] A stacking conflict with another ecosystem program is explained, never silently allowed.
- [ ] Early exit shows the clawback rule before confirmation and leaves a visible ledger line if charged.
- [ ] Contract status, evidence deadlines and payments survive the year boundary and are inspectable.

## Core dependencies (out of scope)

- Credit rates, unit conversion, uncertainty math, evidence resolution, clawback percentages, NAV valuation and multi-year contract accounting are engine-owned; the UI can only display them faithfully.
- Catalog rows for programs, practices and eligible crops are content; the UI reads them and never invents a program.
- Whether a contract carries across a run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - `GameScreen` has no ecosystem card, wizard, contract detail or receipt; the whole right rail is HUD, workforce, suggestions, objectives, achievements and journal (`GameScreen.tsx:920-988`). - still open
  - Carbon-cover tools appear only as `specialist` buttons labelled by humanized tool name (`action-catalog.ts:1222-1243`), mixed into a wall of every other uncovered tool. - still open
  - The carbon-cover catalog row (`programs.json:5-21`) - 5-year term, model measurement, third-party verification, 350 c/acre registry fee, 1800 c credit price, `tCO2e` - is never rendered. - still open
  - `ProgramsDesk` flattens ecosystem contracts into kind `record` rows with no program, field or acre-year label, so the "program hub" cannot find them at all. - still open
  - The ecosystem market slice publishes `settlementQuoteCents: 0` and `evidenceLogged: 0` unconditionally (`observe-views.ts:1365-1367`), so even the existing fact display is misleading about a verified contract. - still open
  - No evidence freshness exists in the UI for soil tests (`field-work.ts:1032`), imagery (`imagery.ts:26-108`) or logged practice, so a student cannot tell ready from stale before verifying. - still open
  - The payment is a generic journal line: no credit units, rate, fee, net or NAV delta chip; `navDelta` (`program-plan.ts:563-591`) only renders if the record carries NAV fields, which ecosystem records do not. - still open
  - `hints.ts` has no program hint (`hints.ts:3-32`) and `glossary.ts` has cover-crop and easement but no carbon-credit, acre-year, registry-fee or permanence entry (`glossary.ts:64-68`, `glossary.ts:366-370`). - still open
  - `suggestions.ts` never proposes an ecosystem opportunity or evidence deadline; only a generic deadline row (`suggestions.ts:307-320`). - still open
  - Term choice is absent: the wizard cannot select the one-season option even though `enroll_ecosystem_market_season` exists (`tools/registry/programs.ts:1511-1516`). - still open
  - No mode or autonomy label sits beside a program action, and a model-chosen enrollment reads exactly like a human one. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
