# Carbon cover ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-03-eco-carbon-cover.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine can enroll a cover-crop contract, verify credits against field evidence, settle once and claw back on early exit, but the dashboard exposes only the generic Programs desk and a three-step application wizard, so a student never sees a carbon rate, an evidence checklist, a stacking block or a carbon receipt.

## What the prompt asks for

- Enroll an eligible field only after seeing the per-acre-year credit rate, contract term, enrollment fee and registry fee.
- Make verification evidence-based: the recorded cover practice plus soil-test, imagery or practice records must exist before credits pay.
- Pay once per acre-year with a receipt showing credit, fee and net cash, and carry verified value into NAV without double counting.
- Teach permanence: a contract timeline, a projected clawback and a short-term contract so one season can finish and pay.
- Block the same acre-year from earning carbon plus water-quality or biodiversity credits.
- Say in plain words that the credit rate is reduced by measurement uncertainty.
- Guided Farm: an "Ecosystem income" card, an enrollment wizard, an evidence checklist with a Verify verb, a permanence timeline and a payment receipt.
- Manual: Records -> Programs -> Ecosystem hub, field detail -> Ecosystem tab, More Tools entries, the ledger receipt.
- AI cockpit: a trace of eligibility, evidence, verification and payment, or a specific rejection without a blind retry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Find the carbon program with rate, unit, term and fee | partial | partial | partial | Programs desk groups records by kind (`programs-desk.tsx:622-669`); catalog terms live only in `data/ecosystem-markets/programs.json`; no carbon card renders them |
| Check field eligibility with the exact reason | no | no | partial | Wizard lists every field with no eligibility filter (`program-application-wizard.tsx:186-205`); engine rejects with `FIELD_PRACTICE_INELIGIBLE` (`programs.ts:1548-1551`); generic message (`language.ts:120-121`) |
| Enroll with acres, rate, fees, term and clawback previewed | partial | partial | partial | Wizard preview is a few plan lines (`program-application-wizard.tsx:106-137`, `program-plan.ts:127-164`); confirm only opens the tool form (`program-application-wizard.tsx:81-86`) |
| Evidence checklist naming each missing or stale item | no | no | partial | Checklist falls back to "Signed application / Acreage map / Practice records" (`program-plan.ts:189-192`); the `EvidenceDrawer` exists but is not wired to programs (`evidence-drawer.tsx:39`) |
| Verify credits with a readiness line | no | no | partial | Verify tool exists (`advanced-systems.ts:2129-2211`); it appears only as a generic quick action button (`programs-desk.tsx:763-788`) |
| Payment receipt with credit units, fee, net and NAV delta | partial | partial | partial | Generic receipt prints up to four cents fields (`action-dialog.tsx:883-975`); NAV delta card (`programs-desk.tsx:376-426`); no credit units or uncertainty line |
| Stacking and duplicate enrollment explained | partial | no | partial | Plan warns when two records name the same field (`program-plan.ts:166-183`); engine blocks duplicates and conflicts (`programs.ts:1576-1601`); no panel shows the other contract |
| Contract status and permanence timeline | partial | partial | partial | `programTimeline` renders dated keys (`program-plan.ts:364-395`, `programs-desk.tsx:163-215`); no years-remaining or exit consequence |
| Exit preview and clawback liability | no | no | partial | Cancel tool posts the clawback (`programs.ts:1689-1815`); a clawback row appears only if the record reports it (`program-plan.ts:228-283`) |
| AI trace of enroll, verify and settle | no | no | partial | `settle_` maps to market (`decision-trace.ts:88`) but enroll, verify and cancel fall to `other` (`decision-trace.ts:95-101`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No Ecosystem hub or carbon-cover card.** The only program surface is the generic Programs desk list (`programs-desk.tsx:604-673`); the market desk shows a raw "Ecosystem credits" slice with record id, status and credits (`market-desk.tsx:1154-1158`, `observe-views.ts:1790-1806`).
- **No rate, unit, term or fee on screen.** `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` and the catalog fees are never rendered (`ecosystem-markets.ts:40-46`); the wizard preview only echoes keys matching `/fee|cost|payment|grant|premium|rate/` from a record (`program-plan.ts:140-143`).
- **The wizard is program-agnostic.** It picks a program record, not a program with a field eligibility list, and it has no term selector (`program-application-wizard.tsx:52-79`).
- **The checklist is fabricated when the record has no evidence keys.** A carbon enrollment with no evidence fields is told to bring a "Signed application" and "Acreage map" (`program-plan.ts:189-192`), which teaches the wrong evidence model.
- **Verify is a bare button.** No readiness line, no missing-evidence list, no expiry date; the disabled reason is only a tooltip (`programs-desk.tsx:768-780`).
- **No carbon receipt.** The generic receipt has no acre-years, no uncertainty adjustment and no "estimate until verified" label (`action-dialog.tsx:883-975`).
- **No stacking panel.** A conflict surfaces as a one-line warning keyed on shared raw field ids (`program-plan.ts:175-182`) or as a code (`language.ts:101-102`).
- **No permanence surface.** The clawback sentence, the years-remaining list and the exit preview have no component.
- **Raw ids on player surfaces.** Application ids are printed in mono in "Applications on file" (`programs-desk.tsx:582`) and in the record table (`programs-desk.tsx:642`).
- **No teaching.** There is no carbon objective in `buildObjectives` (`tutorial.ts:97-173`), no glossary entry for carbon credit or permanence (`glossary.ts:725` defines only clawback), and no hint (`hints.ts:3-42`).
- **AI trace is blind.** `domainOfTool` has no ecosystem prefix (`decision-trace.ts:3-95`), so an enroll/verify sequence is not grouped for review.

## Proposed UX

- **Ecosystem income card (Guided Farm, plan queue and Holdings):** one card per ecosystem program with an icon, the practice badge, `0.35 tCO2e / acre-year`, the term, the registry fee, and either "2 eligible fields - next: enroll Hill Quarter" or "No eligible field yet - plant a cover crop". One primary verb, one secondary "View contract".
- **Carbon-cover detail card:** practice required, eligible crops as chips, the credit unit, the published rate, a one-sentence uncertainty note ("credits are reduced by measurement uncertainty"), term choices as radios, the registry fee line and a "next step" line.
- **Enrollment wizard (four steps):** Field (eligible only, each row with acres and a reason), Term (short-term vs standard, with years), Review (rate x acres, uncertainty adjustment, gross estimate, enrollment fee, registry fee, net estimate, stacking result, clawback sentence), Confirm checkbox with the clawback sentence as its description. The final step repeats the deal in one block before the checkbox.
- **Contract detail page:** status chip (pending evidence / verified / paid / clawed back / expired), acre-years, an evidence checklist with missing / stale / ready / rejected chips and a link to where each item comes from, verification history, payments, and a permanence timeline written as text ("Year 1 of 5, enrolled; 4 years remaining").
- **Verify readiness:** the Verify button always carries a line beside it - "Practice recorded: yes. Soil test: missing (expires day 210)." - and never a silent grey state.
- **Payment receipt:** a staged receipt with `acres x rate`, uncertainty adjustment, gross credit, registry fee, net cash and "added to NAV", ending on "Do another" / "Done".
- **Stacking panel:** lists every other claim on the acre-year with program, acres and status, and blocks a conflicting enrollment with a plain sentence and a "View the other contract" link.
- **Manual path:** Records -> Programs -> Ecosystem hub (three program rows), field detail -> Ecosystem tab, More Tools entries for enroll / verify / contract status, and the ledger receipt.
- **AI cockpit:** group the ecosystem calls into one trace card showing eligibility, evidence read, verify result and settlement, with a rejection reason surfaced and no automatic retry.

## Data and server needs

- Project `get_ecosystem_markets` (`advanced-systems.ts:295-345`) into a typed Ecosystem hub view: program terms, per-record status, credits, NAV and pending clawback.
- Publish rate, unit, term, fee and uncertainty on the record so the card reads real numbers (`ecosystem-markets.ts:40-46`, `:810-830`, `:892`).
- Register `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits` and `cancel_ecosystem_enrollment` as curated actions with labels and units; only settle has curated fields today (`action-catalog.ts:1282-1287`, `action-fields.ts:906-909`).
- Publish a settlement receipt projection from `ecosystemSettlementCents` and `ecosystemCreditsNavCents` (`ecosystem-markets.ts:380-385`, `:821-830`).
- Add an ecosystem domain to `decision-trace.ts` so enroll, verify, settle and cancel group together (`decision-trace.ts:3-95`).
- Surface the pending-clawback amount on the contract record before exit (`ecosystem-markets.ts:892`).

## Accessibility

- Keyboard path: Ecosystem card -> wizard field row -> term radio -> each fee line -> confirm checkbox -> Enroll; Escape closes with a discard guard and focus returns to the card.
- Every number carries its unit (`tCO2e`, `acre-year`, `$`, `%`) with tabular figures; the uncertainty note is text, not a tooltip.
- Status uses text plus icon plus colour (pending, verified, paid, clawback); the permanence timeline is also a plain text list.
- The confirm checkbox is a real checkbox whose accessible description is the clawback sentence.
- Reduced motion removes the credit counter animation; final values remain.
- At 360 px the hub table becomes stacked program rows and the wizard stacks picker, numbers and confirmation with no horizontal overflow; rows, chips and the checkbox are 44 px; axe is clean on hub, wizard and receipt; visible labels match accessible names ("Verify credits", "Exit contract").

## Player mental model and learnability

- **Prerequisites:** the student has planted or planned a cover crop and understands that a program may ask for evidence before it pays.
- **Likely misconception:** enrolling is enough to be paid. The evidence checklist must show that the cover practice plus a current soil test or imagery is required.
- **First success:** enroll one field on the short-term contract, file one piece of evidence, verify, and read a receipt with gross credit, registry fee and net cash.
- **Teaching order:** the cover practice, the evidence kinds, verification, the payment receipt, then permanence and clawback.
- **Safe practice:** the one-season contract lets a single season finish and pay before a multi-year commitment.

## Usability risks

- **Enrolling without the cover practice on record** - prevention: the eligibility check names the missing practice; recovery: a link to the field to plant or log it.
- **Missing or stale evidence at verify time** - prevention: the checklist shows each evidence kind with its expiry date; recovery: Verify explains exactly what will fail and what to file instead.
- **Stacking the same acre-year across programs** - prevention: the stacking panel blocks a conflicting enrollment; recovery: show the other contract and let the player choose which to keep.
- **Clawback arriving as a surprise** - prevention: the permanence timeline and exit preview show the projected liability; recovery: a named ledger line with the reason stays visible.
- **Verify disabled with no visible reason** - prevention: the readiness line names the missing evidence beside the button; recovery: the evidence drawer links to where each item is obtained.
- **An unmeasured rate or uncertainty shown as settled** - prevention: values the engine has not published read "not yet measured", never a clean rate or $0; recovery: the receipt marks which line is provisional until verification.

## Emotional experience and pacing

- **Before:** hopeful stewardship - good practice turning into income.
- **During:** disciplined evidence gathering with mild uncertainty about the payout.
- **After:** pride in a verified receipt and honesty about measurement uncertainty.
- **Peak and ending:** the verified payment receipt is the peak; the permanence timeline at exit is the ending. Remove any greenwashing glow - the uncertainty note keeps it honest.

## Juice and feedback moments

- **Credits verified** (level 3): credits tick into the receipt and the uncertainty adjustment settles before the net; reduced motion: final values; sound: soft chime, opt-in.
- **Contract signed** (level 2): the contract card stamps and year one fills on the timeline; reduced motion: instant fill; sound: none.
- **Clawback preview** (level 1): the projected liability line appears in amber before the exit confirmation; reduced motion: same; sound: none.

## Open questions

- Is a one-year contract enough to teach permanence, or does it hide the multi-year trade-off?
- How should measurement uncertainty be explained so a student trusts the number without feeling cheated?
- After one season, can a student tell carbon, water-quality and biodiversity credits apart?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find the carbon program, enroll a field and read rate, term and fees without JSON.
- [ ] Enrollment, exit and any clawback are previewed and confirmed before money moves.
- [ ] Credits pay only with the real practice and required evidence, once per acre-year.
- [ ] The payment receipt shows credit units, rate, fee and net cash, and the NAV change is visible.
- [ ] A stacking conflict with water quality or biodiversity is explained, never silently allowed.
- [ ] Early exit shows the clawback rule before confirmation and leaves a visible ledger line if charged.
- [ ] Contract status, evidence deadlines and payments survive the year boundary and are inspectable.
- [ ] No raw tool name, JSON or field id appears on the hub, wizard or receipt; every number carries its unit.
- [ ] The wizard previews acres, rate with uncertainty, gross, fees, net, term and the clawback rule before the confirm checkbox.
- [ ] Enrolling and verifying each end in a receipt stage with a next step, and the NAV delta is announced, not silent.
- [ ] Verify is never disabled without the readiness line naming the missing evidence beside it.
- [ ] At 360 px the hub and wizard have no horizontal overflow, targets are 44 px, axe is clean, and a test names the uncertainty-adjusted net calculation.

## Core dependencies (out of scope)

- Credit rates, unit conversion, uncertainty math, evidence resolution, clawback percentages, NAV valuation and multi-year contract accounting are engine-owned (`ecosystem-markets.ts:40-46`, `:425-463`, `:892`); the UI can only display them faithfully.
- Catalog rows for programs, practices and eligible crops are content; the UI reads them and never invents a program.
- Whether a contract carries across a run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not.
