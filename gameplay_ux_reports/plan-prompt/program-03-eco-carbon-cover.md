# Carbon cover ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-03-eco-carbon-cover.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a player-facing flow; only generic scaffolding exists.** There is an "eco-credits" action group and a "Settle ecosystem credits" catalog entry (`src/_astro/src/game/action-catalog.ts:1286-1290`), and `settle_ecosystem_credits` has minimal field metadata (`field_id` → "Field", `recordId` → "Credit record"; `src/_astro/src/game/action-fields.ts:933-936`). Programs records render through the generic financials/timeline/spot-check/NAV sections (`src/_astro/src/components/game/programs-desk.tsx:110-446`). But there is no Ecosystem hub, no carbon-cover card with rate/term/uncertainty/fee, no enrollment wizard with a field picker and clawback checkbox, no evidence drawer with missing/stale/ready/rejected chips, no "Verify credits" verb with a readiness line, no stacking panel, no permanence timeline and no payment receipt with credit units. `verify_ecosystem_credits` and practice/evidence concepts appear only in engine and catalog data, not in any dashboard surface. This is the weakest-supported prompt in the batch: the theory's gating funnel fails at learnability because the player cannot see the program at all.

## What the prompt asks for

- Enrol an eligible field and understand per-acre-year rate, term, enrollment fee and registry fee before committing.
- Verification is evidence-based: cover practice + current soil test / fresh imagery / filed practice records.
- Pay once per acre-year; show credit, fee and net cash on a receipt; carry value into NAV once.
- Teach permanence with an early-exit clawback preview; a short-term contract allows a season to finish.
- Prevent double-dipping: one acre-year cannot earn carbon plus water-quality or biodiversity credits.
- Be honest about measurement uncertainty reducing the credit rate, in plain words.
- Show an Ecosystem card in the plan queue and Holdings, an enrollment wizard, evidence checklist, contract timeline and payment receipt.
- Manual: Records → Programs → Ecosystem hub, field detail → Ecosystem tab, More Tools entries for enrollment/verification/status, ledger receipt.
- AI cockpit: trace eligibility → evidence → verify → payment, or a specific rejection without blind retry.
- Loop: notice → choose → confirm → prove → get paid → continue or exit with clawback.
- Accessibility: tabular units, text+icon+colour status, text permanence timeline, keyboard-complete wizard, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ecosystem hub with program cards / rates / terms | no | no | no | No ecosystem hub component exists; Programs desk lists generic records (`src/_astro/src/components/game/programs-desk.tsx:599-666`) |
| Carbon-cover card with rate, uncertainty, fee, term | no | no | no | No carbon-specific text in `src/_astro/src/components/game` (grep finds only `program-plan.ts`, `action-catalog.ts`, `language.ts`, `glossary.ts`) |
| Enrollment wizard with field picker + clawback checkbox | no | no | no | `ProgramApplicationWizard` is program-record → acres → review, with no field eligibility, term or checkbox (`src/_astro/src/components/game/program-application-wizard.tsx:38-237`) |
| Practice + evidence checklist | no | no | no | Wizard checklist is a static 3-item list only when no evidence keys exist (`src/_astro/src/components/game/program-application-wizard.tsx:127-134`; `src/_astro/src/game/program-plan.ts:187-194`) |
| "Verify credits" verb with readiness line | no | no | no | No verify-credits UI; `verify_ecosystem_credits` appears only in engine/tool data (`src/farmbench/tools/input-schema-fallbacks.json`) |
| Settle credits action exists | partial | yes | partial | Catalog "Settle ecosystem credits" (`src/_astro/src/game/action-catalog.ts:1286-1290`); fields `field_id`/`recordId` (`src/_astro/src/game/action-fields.ts:933-936`) |
| Stacking conflict blocked + explained | partial | partial | no | Generic stacking warnings only: "avoid stacking two programs" when two records share a field (`src/_astro/src/game/program-plan.ts:168-185`) |
| Permanence timeline + clawback preview | partial | no | no | Generic timeline shows clawback consequences only when a reported key shares a stem (`src/_astro/src/game/program-plan.ts:324-397`); no exit preview |
| Payment receipt with credit units / fee / net / NAV delta | no | no | no | Financial rows are generic field-driven values (`src/_astro/src/components/game/programs-desk.tsx:110-156`); NAV delta exists but not tied to credits (`src/_astro/src/game/program-plan.ts:566-595`) |
| Measurement uncertainty shown in plain words | no | no | no | No uncertainty text on any dashboard surface; `formatValue` appends "(est.)" only for keys matching estimate/projection patterns (`src/_astro/src/components/game/programs-desk.tsx:35-45`) |
| Field detail Ecosystem tab | no | no | no | Field desk has no ecosystem tab (`src/_astro/src/components/game/field-desk.tsx:1-1707`) |
| AI trace of eligibility / verify / rejection | no | no | partial | Domain-grouped tool decisions with rejected calls (`src/_astro/src/game/decision-trace.ts:175-248`; `src/_astro/src/components/game/decision-trace-panel.tsx:142-160`) |

## Gaps

- No dedicated surface for the program: the only player-visible hook is a generic "Settle ecosystem credits" button (`src/_astro/src/game/action-catalog.ts:1286-1290`), so a student cannot discover rate, term, fees or clawback before committing.
- No `verify_ecosystem_credits` field metadata or guided entry; the verification verb is invisible even though the tool exists engine-side.
- The generic wizard cannot express an eligible-field picker, term selector, read-only rate/fee lines or a clawback confirmation checkbox (`src/_astro/src/components/game/program-application-wizard.tsx:38-237`).
- Stacking is only warned, not blocked, and the warning is a field-id string rather than a named conflict with the other contract (`src/_astro/src/game/program-plan.ts:168-185`).
- No evidence state model (missing / stale / ready / rejected) anywhere in the frontend; "No supporting evidence is on file" is the only message (`src/_astro/src/game/program-plan.ts:191-194`).
- No practice-record link: cover crops exist as a crop, but nothing connects "practice recorded" to a credit claim in the UI.
- No payment receipt in credit units; `settle_ecosystem_credits` opens a generic form and the desk's financials cannot show `t CO2e` or uncertainty adjustment.
- Unknown rate/uncertainty values disappear from the financial rows rather than reading "not yet measured" (`src/_astro/src/game/program-plan.ts:258-307`).
- AI cockpit can show that a call was rejected (`src/_astro/src/components/game/decision-trace-panel.tsx:145-159`) but not the eligibility computation or evidence reason behind it.

## Proposed UX

Reuse the **Programs desk** as the host, add an **Ecosystem hub** section inside it (no new desk), reuse the **ChoreWizard** pattern for enrollment/verification, the shared **action dialog** for commit/receipt, the **plan queue** for "log practice → file evidence → verify", the farm map / **field detail** for practice evidence, and the **AI cockpit** for traces.

- **Ecosystem hub:** a small table of programs (carbon cover, water quality, biodiversity) with unit, published rate, term, fee, my enrolled acres, pending/paid credits and a status chip. Use `LedgerTable`/`StatusCard` (`src/_astro/src/components/common/game-ui.tsx:871`, `:624`).
- **Carbon-cover card:** practice required, eligible crops, `t CO2e / acre-year` rate, a plain uncertainty sentence ("credits are reduced by measurement uncertainty"), term choices, registry fee and a "next step" line. Unset values use `NotPublished` (`:213`).
- **Enrollment wizard:** steps Field → Term → Deal → Confirm. Field picker filtered to eligible fields, each row with acres and the exact practice/crop reason. Read-only rate/fee lines with units. A real checkbox whose description is "Leaving before the term ends returns credits you have already been paid." Escape closes with a discard guard and focus return (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- **Deal-before-trigger block:** acres, rate with uncertainty adjustment, gross credit, enrollment fee, registry fee, net, term and clawback in one block, with gross labelled "estimate until verified".
- **Contract detail:** status (pending evidence / verified / paid / clawed back / expired), acre-years, evidence checklist, verification history, payments and a text permanence timeline ("Year 1 of 3, enrolled; 2 years remaining"). Exit shows the projected clawback as read-only amber text before confirmation.
- **Evidence drawer:** required kinds with missing / stale / ready / rejected chips, where to get each, and a link to the enabling screen. The "Verify credits" button carries the readiness line beside it and is never greyed out without a reason.
- **Stacking panel:** show other ecosystem claims on the same acre-year and block a conflicting enrollment with "One acre-year can earn only one ecosystem credit" plus the other contract.
- **Receipts:** enrollment receipt with dated contract, fees and evidence due date; verify receipt with acre-years × rate, uncertainty adjustment, gross credit, registry fee, net cash and "added to NAV", announced as a live region (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **AI cockpit:** a credit trace card — eligibility reasons, evidence filed, verification result, payment, or a named rejection with no blind retry (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project program catalog rows (rate, unit, term options, fees, eligible practices/crops) into the program view so the hub never hard-codes a program.
- Project eligibility per field with the exact practice/crop reason, and evidence status with expiry dates.
- Project the uncertainty adjustment and the credit unit (`t CO2e`) separately from dollars; never collapse them into a single settled figure.
- Project stacking conflicts with the conflicting contract id and program label.
- Project permanence term, years remaining and the projected clawback as read-only amounts.
- Project an once-only settlement record and a NAV delta for the verify receipt.
- Redaction/privacy: field and program ids are farm assets, not personal data; keep raw ids in disclosures, and do not expose operator identity in the cockpit trace.

## Accessibility

- Credit units, rates and dollars use tabular figures with units always attached; `formatValue` already respects estimate-keyed fields (`src/_astro/src/components/game/programs-desk.tsx:35-45`).
- Status uses text + icon + colour; the permanence timeline is also a text list.
- The wizard is keyboard-complete: field → term → fee lines → confirm checkbox → Enroll; the confirm is a real checkbox with the clawback sentence as its description; Escape closes with a discard guard (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- At 360 px the hub table becomes stacked program rows and the wizard stacks picker/numbers/confirmation with no horizontal overflow; rows, chips and the checkbox are 44 px; axe-clean on hub, wizard and receipt.
- Names match visible content ("Verify credits", "Exit contract"); reduced motion disables any credit counter while keeping final values (`src/_astro/src/styles/global.css:216`).

## Player mental model and learnability

- **Prerequisites:** the student has planted or planned a cover crop and understands a program may ask for evidence before paying.
- **Likely misconception:** enrolling is enough to get paid. The evidence checklist must show the cover practice plus a current soil test, imagery or practice record.
- **First success:** enrol one field with a short-term contract, file one piece of evidence, verify and read a receipt with gross credit, registry fee and net cash.
- **Teaching order:** cover practice → evidence kinds → verification → receipt → permanence and clawback.
- **Safe practice:** when a one-year contract is offered, a single season can finish and pay before a multi-year term.

## Usability risks

- **Enrolling without the cover practice on record** — prevention: eligibility check names the missing practice; recovery: link to the field to plant/log it.
- **Missing or stale evidence** — prevention: checklist names each kind and expiry; recovery: verify button explains exactly what will fail and what to file.
- **Stacking the same acre-year** — prevention: stacking panel blocks a conflicting enrollment; recovery: show the other contract and let the player choose.
- **Clawback arriving as a surprise** — prevention: permanence timeline and exit preview show the projected liability; recovery: named ledger line with reason.
- **Trust risk — an unmeasured rate shown as a settled number.** Prevention: "not yet measured" via `NotPublished` and "estimate until verified" on the gross; recovery: receipt marks provisional lines.
- **Disabled option with invisible reason.** Prevention: verify button carries the readiness line naming the missing evidence; recovery: evidence drawer links to where each item is obtained.

## Emotional experience and pacing

- **Before:** hopeful stewardship — good practice turning into income.
- **During:** disciplined evidence gathering with mild payout uncertainty.
- **After:** pride in a verified receipt; honesty about measurement uncertainty.
- **Peak and ending:** the verified payment receipt is the peak; the permanence timeline at exit is the ending.
- **Feeling to remove:** any greenwashing glow — the uncertainty note keeps it honest.

## Juice and feedback moments

- **Credits verified** (level 3): credits tick into the receipt and the uncertainty adjustment settles before net; reduced motion: final values; sound: soft chime, opt-in.
- **Contract signed** (level 2): card stamps and year one fills on the timeline; reduced motion: instant fill; sound: none.
- **Clawback preview** (level 1): projected liability appears in amber before exit confirmation; reduced motion: same; sound: none.

## Open questions

- Is a one-year contract enough to teach permanence, or does it hide the multi-year trade-off?
- How should measurement uncertainty be explained so a student trusts the number without feeling cheated?
- After one season, can a student tell carbon, water-quality and biodiversity credits apart?

## Acceptance criteria

- [ ] A student can find the program, enrol a field and understand rate, term and fees without JSON or a tool name.
- [ ] Enrollment, exit and clawback are previewed and confirmed before money moves.
- [ ] Credits pay only with the real practice and required evidence, once per acre-year.
- [ ] The receipt shows credit units, rate, fee and net cash, and the NAV change is visible.
- [ ] A stacking conflict is explained, never silently allowed; early exit shows the clawback rule.
- [ ] Contract status, evidence deadlines and payments survive the year boundary and are inspectable.
- [ ] No tool name, JSON or field id appears on the hub, wizard or receipt; every number carries its unit.
- [ ] The wizard previews acres, rate with uncertainty, gross, fees, net, term and clawback before the confirm checkbox.
- [ ] Enrolling and verifying each end in a receipt stage with a next step, and the NAV delta is announced.
- [ ] Verify is never disabled without the readiness line naming the missing evidence.
- [ ] At 360 px the hub and wizard have no overflow, targets are 44 px, axe is clean, and a test names the uncertainty-adjusted net calculation.

## Core dependencies (out of scope)

- Credit rates, unit conversion, uncertainty math, evidence resolution, clawback percentages, NAV valuation and multi-year contract accounting are engine-owned; the UI can only display them faithfully (`src/farmbench/tools/input-schema-fallbacks.json` lists the relevant tool keys).
- Catalog rows for programs, practices and eligible crops are content; the UI reads them and never invents a program.
- Whether a contract carries across a run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not.
- A guided enrollment/verification field contract — `settle_ecosystem_credits` currently exposes only `field_id` and `recordId` (`src/_astro/src/game/action-fields.ts:933-936`), and there is no `verify_ecosystem_credits` entry.
