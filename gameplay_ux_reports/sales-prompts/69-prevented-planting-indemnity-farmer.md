# Prevented planting indemnity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine computes the APH-based guarantee from the farm's harvest history (`src/farmbench/engine/insurance-engine.ts:279-360`), prices the prevented-planting factor per crop, enforces the final-planting day, the Dec 10 cutoff, the filed acreage report and per-policy/per-year dedupe, and settles the indemnity once at Night (`src/farmbench/tools/registry/insurance.ts:689-940`), while the dashboard offers the claim as one generic form (`src/_astro/src/game/action-catalog.ts:1353-1359`) and shows an APH number in two places; but there is no planting-window strip, no APH history, no premium split, no indemnity preview, the event id is a free-text field nothing can fill, and the paid indemnity is invisible until a notice appears.

## What the prompt asks for

- The guarantee made understandable: APH history, coverage level, projected price and coverage per acre, shown together.
- The premium split transparent: what the farmer pays and what the subsidy covers.
- The prevented-planting notice window and the acreage report on the calendar, before they pass.
- Dedupe taught: one indemnity per policy, event and year, even across a multi-day event.
- Settlement visible: the indemnity posts once at Night and reconciles to the guarantee.
- Guided Farm: a Crop Insurance card, a spring Planting Window panel and a Prevented Planting claim card.
- Manual: Money & Risk > Insurance > Crop policy, and Records for filed acreage reports.
- AI cockpit: a job view with the history basis, premium split, notice date and settlement.
- A coverage summary such as "APH 168 bu/ac x 75% coverage x $4.80 projected price".
- A ten-year APH chart that highlights the years used, with short-history backfill explained.
- A stacked premium-split bar with dollars, a planting-window strip and a claim card with status, filed day, acres, cause, checklist and estimated indemnity.
- A field-and-acres picker capped at the field's plantable acres, a cause select defaulting to the reported cause, and a coverage-level select defaulting to the middle level.
- Warnings for a closing deadline, a missing acreage report and an existing claim; a receipt comparing the single indemnity with the premium paid.
- A review that shows the guarantee formula with current inputs and an indemnity tagged `(estimate)` until Night.
- Accessibility: APH chart with a table alternative, units and tabular figures, dates plus countdowns, persistent labels, keyboard path, 360 px fallback and an axe-clean coverage and claim card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crop Insurance card / entry point | partial | partial | no | The enroll action is in the catalog (`src/_astro/src/game/action-catalog.ts:1360-1366`) and policies appear as records in the Finance desk table (`src/_astro/src/components/game/finance-desk.tsx:2018-2070`); no insurance card exists. |
| Coverage summary with formula | partial | partial | no | The policy carries `aph`, `coverageLevel`, `projectedPriceCents` and `subsidyPct` (`src/farmbench/engine/insurance-engine.ts:190-197`), the drawer prints APH (`src/_astro/src/components/game/finance-desk.tsx:1073-1075`) and the Integrity desk prints APH and indemnity (`src/_astro/src/components/game/integrity-desk.tsx:1543-1612`); the formula lives only in `insurance-engine.ts:302-306`, `:356-360`. |
| APH history chart | no | no | no | `aphHistoryYears` is persisted on the policy (`src/farmbench/engine/insurance-engine.ts:233-234`), but policy records are truncated to fourteen scalar fields (`src/_elysia/app/src/sessions/records.ts:167`, `:214-232`) and no chart component exists. |
| Premium split shown | no | partial | no | The policy stores `premiumCents` and `subsidyPct` (`src/farmbench/engine/insurance-engine.ts:197`, `:504-512`); the policy table shows premium only (`src/_astro/src/components/game/finance-desk.tsx:2072-2076`) and no bar splits farmer from subsidy. |
| Planting-window strip | no | no | no | Final planting day is per crop and enforced in the claim (`src/farmbench/tools/registry/insurance.ts:731-746`); no window surface exists. |
| Notice and acreage-report deadlines | partial | partial | no | Named RMA deadlines are published (`src/farmbench/engine/observe-alerts.ts:706-732`) and appear in Obligations and the finance calendar (`src/_astro/src/components/game/finance-desk.tsx:1683-1794`); the acreage report action exists (`src/_astro/src/game/action-catalog.ts:1539`); no window or final-plant context is shown. |
| File a PP notice | partial | partial | no | `pp-claim` exists (`src/_astro/src/game/action-catalog.ts:1353-1359`) with `policyId`, `eventId` and `acres` (`src/_astro/src/game/action-fields.ts:968-972`); `eventId` has no options and open incidents do not expose their event id on the card (`src/_astro/src/components/game/disaster-desk.tsx:180-211`). |
| Indemnity preview | no | no | no | The claim returns `indemnityCents` only on submit (`src/farmbench/tools/registry/insurance.ts:920-935`); `insurance` is not a dry-run domain, so Review says it cannot be previewed (`src/farmbench/tools/registry.ts:235-247`; `src/_astro/src/components/game/action-dialog.tsx:426-427`). |
| Claim status card | no | no | no | No component reads a claim's status, filed day or document checklist. |
| Duplicate notice refused | partial | partial | no | The engine refuses with `ALREADY_FILED` and returns only `itemId`/`claimKey` (`src/farmbench/tools/registry/insurance.ts:861-866`); the UI explains it only after submit (`src/_astro/src/game/language.ts`). |
| A typed yield cannot raise the guarantee | yes | yes | no | The handler ignores caller `guaranteeCentsPerAcre`/`factor` and derives both from the policy (`src/farmbench/tools/registry/insurance.ts:826-833`, `:928-930`); no surface says so before the attempt. |
| Indemnity posts once at Night | partial | partial | no | Settlement is engine-side (`src/farmbench/engine/insurance-engine.ts`); the player sees only the resulting notice. |
| In-dialog receipt comparing indemnity and premium | partial | partial | no | The shared `ToolReceipt` prints settlement-shaped detail keys and a cash span when the result carries both sides (`src/_astro/src/components/game/action-dialog.tsx:984-1090`); there is no premium comparison line. |
| AI cockpit insurance job view | no | no | partial | The decision trace groups the claim call under its domain; there is no basis, deadline or settlement summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The guarantee is never shown as a formula: a student sees `APH` as one row in two desks (`src/_astro/src/components/game/finance-desk.tsx:1073-1075`; `src/_astro/src/components/game/integrity-desk.tsx:1543-1612`) but never `APH x coverage x price = $/acre`.
- APH history is invisible; the years used and the short-history fallback are not explained anywhere (`src/farmbench/engine/insurance-engine.ts:233-234`, `:430-...`), so the number looks arbitrary.
- The premium split is engine-only: `subsidyPct` sits on the policy record but past the fourteen-field projection cut (`src/farmbench/engine/insurance-engine.ts:197`; `src/_elysia/app/src/sessions/records.ts:167`, `:214-232`), and the table shows a single premium.
- The planting window is absent: no final planting date, no "too wet / too cold / past final date" cause display, and no link between the window and the claim.
- `eventId` is unanswerable from the UI. Events are not in the turn context (open incidents are, with an optional `eventId`, but the incident card does not print it) (`src/_elysia/app/src/protocol.ts:2753-2775`; `src/_astro/src/components/game/disaster-desk.tsx:180-211`), and the record walker still skips `events` (`src/_elysia/app/src/sessions/records.ts:18-31`).
- `acres` has `min: 0` in the form (`src/_astro/src/game/action-fields.ts:971`) while the handler rejects zero and caps at the filed acreage report and insured acres (`src/farmbench/tools/registry/insurance.ts:778-804`); the player learns the cap only from `INVALID_ACRES`, and a zero is offered as valid by the form.
- The acreage report the claim requires has no status line: the player cannot see whether it is filed, for which crop, or how many acres it covers (`ACREAGE_REPORT_MISSING` at `src/farmbench/tools/registry/insurance.ts:787-793`; the report tool is `src/_astro/src/game/action-catalog.ts:1539`).
- The indemnity is fixed at filing (`src/farmbench/tools/registry/insurance.ts:920-935`) but no preview or pending-payment row exists; the scheduled item settles at Night and disappears.
- The Dec 10 cutoff is an engine-only deadline in the PP path (`src/farmbench/tools/registry/insurance.ts:747-759`): it appears in Obligations as a generic date (`src/farmbench/engine/observe-alerts.ts:729-732`) but is not tied to the claim being filed, and the final-planting gate is not shown at all.
- The claim's dedupe keys are invisible: a second notice is refused with `ALREADY_FILED` and a `claimKey`, not with the existing claim (`src/farmbench/tools/registry/insurance.ts:861-866`).
- The receipt prints `indemnityCents` beside settlement keys but never the premium paid, so the "was it worth it" comparison is missing (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`).
- No empty state teaches the feature; the crop-insurance opportunity exists in the opportunity list (`src/farmbench/engine/profit-opportunities.ts:253-260`) but no suggestion or tutorial mentions prevented planting.

## Proposed UX

- **Crop Insurance card** in the Finance desk header: `Corn policy - 75% coverage - guarantee $590/ac - premium $128/ac ($64 you pay) - sales close day 74`, with `Open policy`, `Prevented planting` and `Acreage report` buttons. One card, no new desk.
- **Coverage summary** at the top of the policy sheet: the large number `$590.00/ac guarantee`, then the breakdown `APH 168 bu/ac x 75% x $4.68/bu projected price` with each input a labelled row and the source `from your harvest history` on the APH.
- **APH history** as ten small bars with the years used highlighted, a table fallback and one sentence: `Your average uses 6 harvests; a short history falls back to the county reference.`
- **Premium split** as a stacked bar with two dollar rows: `You pay $64.00/ac` and `Subsidy $64.00/ac`, and the coverage-level table showing each level's guarantee, premium and subsidy so the choice is a comparison.
- **Planting-window strip** during spring: `Final plant day 151 - prevented-planting notice window open - Dec 10 cutoff day 344`, each with a countdown and a state word (`open`, `closing`, `passed`), not colour alone.
- **Prevented-planting claim card**: field and acres (defaulting to the field's plantable acres, capped there), cause from the published list (`wet`, `cold`, `past final date`) with the window's cause preselected, the acreage report line (`filed day 120 - 40 ac` or `missing - file it first` with a button), and the indemnity formula `40 ac x $590/ac x 55% = $12,980.00 (estimate)`.
- **Review step**: the guarantee formula with current inputs, the estimated indemnity and its reductions, the premium paid this year, and `cash $4,120 -> $17,100` where the indemnity is marked `(estimate) until it settles at Night`.
- **Receipt** in the dialog: `PP notice filed day 132 - 40 ac - indemnity $12,980.00 (estimate) - premium paid $2,560.00`, with `View claim` and `Done`; at settlement the same receipt reads `paid $12,980.00` and closes the status.
- **Duplicate card**: `A notice for this event already exists - filed day 132, pays once` with `View claim`, not a bare code.
- **Status row** in the policy sheet: `filed`, `under review`, `paid`, `denied - reason`, each with the next action (`File report`, `Appeal`, `See policy options`).
- **AI cockpit strip**: `PP claim corn 40 ac - event wet-spring - guarantee $590/ac - filed day 132 - indemnity $12,980` with the rejection code named if it failed.

## Data and server needs

- Project the policy's guarantee inputs (APH, APH years used, coverage level, projected price, guarantee per acre, premium, subsidy, final planting day, Dec 10 cutoff) into the insurance desk; they are already on the record (`src/farmbench/engine/insurance-engine.ts:190-234`).
- Add active events (id, label, cause, start and expiry day) to `TurnContext` or to the PP action's options, so `eventId` can be a picker (`src/_elysia/app/src/protocol.ts:2753-2775`; `src/farmbench/tools/registry/insurance.ts:709-729`).
- Project the filed acreage report (crop, filed acres, filed day) beside the PP form, from the applications seam the engine reads (`src/farmbench/tools/registry/insurance.ts:782-793`).
- Project pending prevented-planting payments (scheduled id, acres, amount, due day) and their settled notice, so the claim card can show `pending` and then `paid`.
- Add `report_crop_loss` to the catalog if the Dec 10 path is to be guided; it is currently a raw tool (`src/farmbench/tools/registry/insurance.ts:419`).
- Keep the APH average, backfill, coverage levels, premium rates, subsidy shares and PP factor in the engine; the UI only displays them (`src/farmbench/engine/insurance-engine.ts:279-360`, `:430-520`).

## Accessibility

- The APH history is a table alternative to the bars, with the average row and the years used named in text.
- Numbers carry units (`bu/ac`, `$/bu`, `$/ac`) and use tabular figures; the guarantee's accessible name reads its formula.
- Deadlines always show a written date beside a countdown (`day 151 - in 18 days`).
- The premium bar is two labelled dollar rows at 360 px, never colour alone.
- Keyboard path: insurance card -> policy -> claim card -> review -> receipt.
- At 360 px the coverage summary stacks, the APH chart falls back to the table and the claim fields stay full width; the acres field, cause select and confirm keep 44 px targets.
- Reduced motion stops the indemnity count-up at the settled value.

## Player mental model and learnability

- **Prerequisites:** the student knows a planting window can close and that a yield history is a record of past harvests.
- **Likely misconception:** a typed yield or a bigger acre number can raise the payout. The guarantee comes from APH history, coverage and projected price, so the claim must show the formula and `a number you type is not used` beside the APH (`src/farmbench/tools/registry/insurance.ts:928-930`).
- **First success:** read the coverage summary, file one prevented-planting notice, complete the acreage report and see the single indemnity post.
- **Teaching order:** read APH and coverage, notice the final-plant and Dec 10 dates, file the notice and the acreage report, preview the indemnity, then compare it with the premium.
- **Safe practice:** the first policy has one coverage level, a wide notice window and a tutorial claim that cannot be declined for late documents.

## Usability risks

- **Missing the notice or acreage-report deadline** - prevention: the planting-window strip shows both dates and countdowns and the claim card lists the report's state; recovery: a missed deadline explains why it cannot pay and points to next year's options.
- **Filing a second notice for the same event** - prevention: the claim card marks the existing claim before the form opens; recovery: the refusal links to it and pays nothing.
- **Expecting full coverage** - prevention: the indemnity formula shows the 55% factor and any reduction; recovery: the settlement itemizes each cut.
- **Typing an unguessable event id** - prevention: a picker of the active qualifying events with their causes; recovery: the `UNLINKED_EVENT` card lists the allowed event ids in words and the policy that covers them.
- **Trust risk: the indemnity read as final at filing** - prevention: every pre-settlement number is tagged `(estimate)` and the pending row says `settles at Night`; recovery: the settlement receipt shows the posted amount.
- **Not understanding the premium split** - prevention: the stacked bar in dollars; recovery: the policy sheet repeats the split at renewal.
- **A zero acres field accepted by the form** - prevention: the field is `min 1` and defaults to plantable acres; recovery: the error names the filed and insured caps.

## Emotional experience and pacing

- **Before:** frustration at a stolen planting window and a closing calendar.
- **During:** careful paperwork under a visible deadline, with the guarantee formula as the one thing that makes sense of it.
- **After:** relief that the season is not a total loss, and sober realism about what was not covered.
- **Peak and ending:** the indemnity preview is the peak; the posted indemnity beside the premium paid is the ending. Remove the feeling that the payout was arbitrary.

## Juice and feedback moments

- **Planting window blocked** (level 1): the strip turns amber with `too wet - final plant day 151` and the notice countdown; reduced motion: same; sound: none.
- **APH years highlighted** (level 1): the bars used in the average light up with their values; reduced motion: the table row emphasis; sound: none.
- **Indemnity posted** (level 3): the pending row resolves into `paid $12,980.00` and the status closes; reduced motion: final amount; sound: document stamp, opt-in.
- **Duplicate notice refused** (level 1): the existing claim slides beside the attempt; reduced motion: same; sound: none.

## Open questions

- Should short APH histories be backfilled visibly, or is that too much insurance jargon for the first season?
- Is a prevented-planting event common enough to teach before a student gives up on the season?
- How should the game make "paid for not planting" feel like protection rather than a jackpot?

## Acceptance criteria

- [ ] A student can see the coverage basis and file a prevented-planting notice without JSON or tool names.
- [ ] APH history, coverage level and price basis are shown together and explained.
- [ ] The premium split between farmer and subsidy is visible.
- [ ] The notice and acreage-report deadlines are visible before they pass, and the acreage report's filed state is shown on the claim card.
- [ ] A yield typed by the player cannot inflate the guarantee, and the UI says so.
- [ ] A second notice for the same event shows the existing claim and pays nothing.
- [ ] The indemnity posts once and is inspectable in the journal/inbox and on the claim card.
- [ ] A late or incomplete claim is explained with its next action.
- [ ] No raw tool name, JSON or policy id appears on the claim card; the claim is described by crop, acres and cause.
- [ ] Every number is bounded and unit-labelled: acres cap at the field and insured acres, the guarantee carries bu/ac and $, and the indemnity is `(estimate)` until posted.
- [ ] Current state sits beside the choice: APH basis, coverage level, premium split and acreage-report state are visible while filing.
- [ ] The claim ends in an in-dialog receipt comparing the single indemnity with the premium paid.
- [ ] A 360 px render of the coverage and claim cards has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- APH averaging, short-history backfill, coverage levels, premium rates and subsidy shares are engine calibration.
- The multi-day event and its loss determination come from the event system.
- Dedupe keys and Night settlement are engine rules.
- Acreage-report requirements are compliance rules.
