# Year boundary and multi-season memory - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/06-year-boundary-and-multi-season-memory.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk reopens an itemized carryover ledger with a NAV delta table, the Work Orders and Integrity desks surface paused orders with a day basis, and a season recap exists at season end; but there is no New Year briefing, no source-year attribution, no carried-versus-advisory split and no per-item enabling action, and the carryover record is a bounded, silently truncated engine blob read differently by three desks.

## Since the last report

- **Remains** - no New Year briefing exists. The only "Year-boundary carry-over" heading is a diagnostics card in the Integrity desk (`src/_astro/src/components/game/integrity-desk.tsx:697-779`, mounted at `:1735`); the Finance panel is titled "Year boundary" (`src/_astro/src/components/game/finance-desk.tsx:1467`). The prior Playwright probe could not find the heading in the Farm office dialog; that run was not repeated this pass.
- **Remains** - rows are still labelled by path only ("Money · Loan · Principal") with no source year, source record id, current effect or enabling action (`src/_astro/src/components/game/finance-desk.tsx:1481-1504`).
- **Remains** - nothing distinguishes an engine value from a model projection. Rows are grouped only as money/count/state/other (`src/_astro/src/game/carryover-plan.ts:79-90`), while the weed screen separately labels "now" and "projection" (`src/_astro/src/components/game/pest-desk.tsx:1267-1280`).
- **Remains** - the "Opening change" table still compares `desks.finance` with `context.finance` from the same observation (`src/_astro/src/components/game/finance-desk.tsx:894-906`), so it is a projection cross-check, not a closing-to-opening reconciliation; when both agree every delta is zero.
- **Remains** - the NAV buckets (`src/_astro/src/components/game/finance-desk.tsx:1432-1465`) and the boundary deltas (`:1506-1569`) still use different shapes, so a NAV move cannot be traced from the delta to a bucket or record.
- **Remains** - prior-year notices still share the journal rail with current deadlines (`src/_astro/src/components/game/journal-panel.tsx:800-893,907-944`) and are not archived by year.
- **Remains** - the season recap has no carryover section (`src/_astro/src/components/game/season-recap.tsx:158-261`) and appears only when the session is already completed (`src/_astro/src/game/season-recap.ts:105-109`), never at the opening of the new year (`src/_astro/src/islands/GameScreen.tsx:300,1211-1213`).
- **Partly fixed** - the Obligations panel now shows a due day, an amount and an action per row (`src/_astro/src/components/game/finance-desk.tsx:1679-1724`), but there is still no principal, no interest marker, no "what happens if unpaid" and no payment preview of interest saved.
- **Remains** - no advisory card, no standing-event card and no carryover filter in Records (`src/_astro/src/components/game/records-dialog.tsx:74-86`); the perennial block card exists but is not tied to a carried care debt (`src/_astro/src/components/game/perennial-desk.tsx:240,401-424`).
- **Remains** - the Integrity carryover table is still the best-attributed surface (`src/_astro/src/components/game/integrity-desk.tsx:735-779`) but lives in a diagnostics tab, not in the player's year opening.
- **Newly found** - the note under the delta table says the carryover rows explain the deltas (`src/_astro/src/game/carryover-plan.ts:45-46`), but the deltas are computed from `desks.finance` versus `context.finance` (`src/_astro/src/components/game/finance-desk.tsx:894-906`) while the rows come from `desks.carryover` - the rows cannot explain those deltas.
- **Newly found** - a legacy with no published value simply disappears from the ledger: non-finite numbers, blanks and unsupported types are dropped (`src/_astro/src/game/carryover-plan.ts:92-99,114-125`), not shown as "not reported this year".
- **Newly found** - `kindFor` classifies by JS type plus a key regex (`src/_astro/src/game/carryover-plan.ts:81-90`), so a money-valued row whose key misses `MONEY_KEY` is grouped as a count and printed without a currency.
- **Newly found** - the Work Orders paused/overdue table has no source year stamp and no link to the order record (`src/_astro/src/components/game/work-orders-desk.tsx:382-449`), even though it is the most actionable carryover view.

## What the prompt asks for

- A carried ledger, not a fresh start: every legacy item with its source year and its current effect.
- Advisory is not debt: a projection such as the weed seedbank forecast or compaction uplift is labelled and never priced as persisted damage.
- One NAV basis: the year-end NAV and the new-year opening NAV use the same basis and reconcile.
- Debt is not forgiven or doubled: unpaid obligations carry, charge once and show their interest.
- Standing follows you: a buyer default or neighbour complaint changes next year's terms.
- Disease and holds still bind: a carried quarantine or withdrawal still refuses a sale.
- Nothing resets silently: a field that clears at the boundary is reported as a gap, not hidden.
- Screens: Year-end summary, New Year briefing, carryover row, advisory row, payable wall, standing card, perennial block card, notices card, teaching empty state.
- Feedback: late-season preview, one counted NAV effect, never hide a carried hold, payable, lowered grade, perennial debt or projection-as-debt; prior-year notices archived; duplicate-posting and unavailable-number honesty; a pre-boundary fix dialog with a receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Carried ledger with source year and effect | partial | partial | no | Finance "Year boundary" flattens at most 40 labelled rows (`src/_astro/src/components/game/finance-desk.tsx:1467-1572`, `src/_astro/src/game/carryover-plan.ts:36,168-187`); rows carry no source year, effect or action; paused orders (`src/_astro/src/components/game/work-orders-desk.tsx:13-41,232,382-449`); Integrity card (`src/_astro/src/components/game/integrity-desk.tsx:697-779,1735`) |
| Advisory distinct from persisted | no | no | no | Rows grouped only as money/count/state/other (`src/_astro/src/game/carryover-plan.ts:36-41,79-90`); elsewhere the weed screen does split persisted and projected seedbank (`src/_astro/src/components/game/pest-desk.tsx:1267-1280`) |
| One NAV basis that reconciles | partial | partial | no | NAV buckets with a residual pass/fail (`src/_astro/src/components/game/finance-desk.tsx:1432-1465`); the boundary table compares two finance projections from the same observation (`:894-906,1506-1569`) |
| Debt carries, charges once, shows interest | partial | partial | no | Obligations from deadlines with due day and amount (`src/_astro/src/components/game/finance-desk.tsx:1679-1724`), emergency credit card (`:413-594,1232-1236`); no interest-saved preview, no duplicate-charge warning |
| Standing follows you | partial | partial | no | Buyer facts and suspension cause (`src/_astro/src/components/game/buyer-card.tsx:25-92`); no event that moved it, no next-year term |
| Carried disease and holds still bind | partial | partial | no | Shared sale gate per family (`src/_astro/src/components/game/sale-gate-banner.tsx:48-140`); no carried-hold banner in a briefing |
| Nothing resets silently | no | no | no | No boundary report; a row past the 40 cap is dropped with no truncated flag (`src/_astro/src/game/carryover-plan.ts:114-125`) |
| Year-end summary and New Year briefing | partial | no | no | Season recap dialog only at a completed season (`src/_astro/src/game/season-recap.ts:105-109`; `src/_astro/src/components/game/season-recap.tsx:104-261`); no opening briefing |
| Field history and perennial block | partial | partial | no | Field history rows (`src/_astro/src/components/game/crop-desk.tsx:1823-1941`, `src/_astro/src/game/crop-plan.ts:1029-1044`); vintage timeline (`src/_astro/src/components/game/perennial-desk.tsx:240,401-424`) |
| Records carryover filter | no | no | no | Records dialog filters by search and kind only (`src/_astro/src/components/game/records-dialog.tsx:74-86`) |
| Notices with their year stamp | partial | partial | no | Deadlines sorted by urgency with a truthful cap (`src/_astro/src/components/game/journal-panel.tsx:800-893`); notices capped with total (`:900-944`); no archive-versus-current split |
| Payable wall with a bounded payment | no | no | no | No payable wall; the payment amount is a generic number field with a floor and no principal ceiling (`src/_astro/src/game/action-fields.ts:978-980`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- `desks.carryover` is `unknown` (`src/_elysia/app/src/protocol.ts:2813`); the UI flattens it to depth 6 and 40 rows (`src/_astro/src/game/carryover-plan.ts:36,62`) and then silently stops (`:114-125`), so the player has no way to know something was dropped.
- Rows are labelled by path (`"Money · Loan · Principal"`) but carry no `sourceYearIndex`, no source record id, no current effect and no enabling action; the Finance panel renders them as a plain definition list (`src/_astro/src/components/game/finance-desk.tsx:1481-1504`).
- Nothing distinguishes an engine value from a model projection. The WEED screen separately labels "now" and "projection" (`src/_astro/src/components/game/pest-desk.tsx:1267-1280`), but the boundary ledger would show a seedbank forecast beside a real payable with identical styling.
- The "Opening change" table compares `desks.finance` with `context.finance` from the same observation (`src/_astro/src/components/game/finance-desk.tsx:894-906`), so it is a projection cross-check, not a closing-to-opening reconciliation; when both agree every delta is zero and the table teaches nothing.
- The NAV buckets shown above it (`src/_astro/src/components/game/finance-desk.tsx:1432-1465`) and the boundary deltas (`:1506-1569`) use different shapes, so a NAV move cannot be traced from the delta to a bucket or a record.
- Prior-year notices share the journal rail with current deadlines (`src/_astro/src/components/game/journal-panel.tsx:800-893,907-944`) and are not archived by year.
- The season recap has no carryover section (`src/_astro/src/components/game/season-recap.tsx:158-261`) and appears only when the session is already completed (`src/_astro/src/game/season-recap.ts:105-109`), never at the opening of the new year.
- No payable wall: obligations are a row list from deadlines (`src/_astro/src/components/game/finance-desk.tsx:1679-1724`) with amount and due day, but no principal, interest marker, consequence if unpaid or part-payment preview.
- No advisory card, no standing event card and no carryover filter in Records; the perennial block card exists but is not tied to a carried care debt (`src/_astro/src/components/game/perennial-desk.tsx:240,401-424`).
- The Integrity carryover table shows paused, hold-left, overdue and bump columns (`src/_astro/src/components/game/integrity-desk.tsx:735-779`) - the best-attributed surface so far - but it lives in a diagnostics tab, not in the player's year opening.
- Three desks read the same `desks.carryover` blob with three different lenses - Finance rows (`src/_astro/src/components/game/finance-desk.tsx:891-906`), Work Orders paused rows (`src/_astro/src/components/game/work-orders-desk.tsx:27-41,232`) and Integrity orders (`src/_astro/src/components/game/integrity-desk.tsx:698-712`) - and none of them is the single ledger the prompt asks for.

## Proposed UX

- **One Year Book dialog**, opened automatically at the first turn of a new year and reopenable from the Journal and Finance desks. Two date stamps at the top: "Closed: year N, day 365" and "Opened: year N+1, day 1", with the NAV line for each on the same basis and a single delta line per bucket.
- **Fixed section order, one screen each:** Notices, Fields and soil, Stored lots, Disease, holds and quarantine, Money (payables, receivables, NAV), Standing, Perennials and blocks. A left rail shows each section with its count and a one-word severity ("3 carry · 1 new").
- **Carryover row:** icon, one plain sentence ("Weed seedbank in F-12 carried from year 2 - projection, not a charge"), the current value with unit, a "from year N" chip, what reads it this year, and one enabling action button. The row's accessible name is the visible sentence.
- **Advisory row:** a distinct "projection" chip, the model that produced it and the line "Does not change your farm." It is visually separated from carried items, never interleaved.
- **Money section:** a payable wall - one card per obligation with principal, interest marker, due day and the consequence if unpaid - and a "Pay toward" control bounded to the outstanding principal, defaulted to the full balance, previewing interest saved and the remainder before confirm.
- **NAV reconciliation strip:** the same buckets at close and open (assets, liabilities, equity lines), a delta per bucket and a link from each delta to the record or carryover row that explains it; a non-zero unexplained residual is shown as a gap, not absorbed.
- **Late-season preview:** from day 330, a compact card on the farm desk lists what will carry if nothing changes and what each available fix would remove, with cost and expected reduction.
- **Pre-boundary fix dialog:** opened from a briefing row or the preview; shows the carried value today, the cost now, the expected reduction and the part that will still carry - line for line against the row that sent you there - and its receipt repeats the same lines with the year stamp.
- **Filter bar:** section, source year, carried versus advisory. A carried hold or payable is always pinned above the filter result so filtering can never hide it.
- **Standing card:** buyer and neighbour standing with the event that moved it and the term it applies next year.
- **Primary flow:** day 365 settles -> the Year Book opens on Notices -> each section is read or skimmed -> a row opens its source record -> a fix is previewed, confirmed and receipted -> the briefing marks the row fixed or still carried -> the Money section's NAV strip reconciles -> the player closes the book with a short "first week" plan built from unplanned carried items.
- **Empty states:** "The first year has nothing to carry yet. The briefing will fill as seasons end." and, for a filtered briefing, "No rows match; carried holds and payables stay pinned above."

## Data and server needs

- Type `desks.carryover` (`src/_elysia/app/src/protocol.ts:2813`) as a `CarryoverView`: `day`, `yearIndex`, `closingNav`, `openingNav`, per-section entries with `kind`, `label`, `sourceYearIndex`, `sourceRecordKind`, `sourceRecordId`, `valueCents` or `value`, `unit`, `advisory`, `model`, `enablingTool`, `state` (carried/fixed/cleared/unknown), totals per section and per kind, and a `truncated` flag.
- Raise or page the 40-row cap (`src/_astro/src/game/carryover-plan.ts:36`) or make truncation explicit per section; a briefing that hides rows is worse than a long one.
- Add a closing NAV bucket set to the same projection as `navBreakdown` (`src/_astro/src/components/game/finance-desk.tsx:887-890,1432-1465`) so closing and opening reconcile bucket by bucket.
- Split notices into current and archived with their year stamp, and expose a standing-event list (buyer, neighbour, event, score change, term applied).
- Project payables as rows (principal, accrued interest, due day, cap or consequence) instead of only generic deadlines.
- Keep the field-history projection (`src/_elysia/app/src/sessions/observation.ts:4685-4703,5372-5373`) and extend it with advisories labelled as projections.
- Keep `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`): holds, payables and gate codes must survive redaction.

## Accessibility

- Keyboard path: Year Book -> section rail (arrow keys) -> row -> source record -> action; Escape closes a section before the dialog. Today the Finance panel is a static definition list with no row actions (`src/_astro/src/components/game/finance-desk.tsx:1481-1504`).
- Carried and advisory states are icon plus text plus year stamp, never colour alone; the projection chip is a word. No projection chip exists yet.
- Every number carries its unit and basis; NAV buckets are listed, never implied; figures are tabular (`src/_astro/src/components/game/finance-desk.tsx:1514` uses `tabular-nums`).
- Reduced motion: the year transition is a static summary; no sweeping animation is required (`src/_astro/src/styles/global.css:216-221` already disables the seeded animations).
- Plain words for carryover, seedbank, compaction, standing and payable with first-use tooltips: the glossary has NAV (`src/_astro/src/game/glossary.ts:348`), Collateral (`:364`) and Standstill (`:286`) but no carryover, seedbank, compaction, payable or standing entry - verified this pass.
- At 360 px the briefing reads as headed sections, one section at a time, and the NAV bucket table never scrolls sideways. Today the Finance year-boundary table is a four-column table (`src/_astro/src/components/game/finance-desk.tsx:1514-1564`), which is the width risk.
- Axe was not re-run this pass (static reading only). The prior run passed on the briefing and payable wall because neither exists.

## Player mental model and learnability

- **Prerequisites:** a year is a long cycle, actions late in one season affect the next, and a projection is not a promise.
- **Likely misconception:** "A new year is a clean start." The correction: the briefing is the old year's ledger reopened with the same numbers.
- **First success:** finding one carried item in the briefing and clearing it with a planned action before week two.
- **Teaching order:** notices -> soil legacy -> stored lots -> disease and holds -> debt -> standing -> perennial blocks.
- **Safe practice:** practice mode with a two-year run and a labelled projection beside its persisted field.

## Usability risks

- **A stale notice reads as a current deadline** - prevention: year-stamped notices with an archive state; recovery: the Journal shows only current rows and links the archived one (`src/_astro/src/components/game/journal-panel.tsx:800-893` sorts by urgency but keeps no archive split).
- **A projection is read as a debt** - prevention: a distinct projection chip and "does not change your farm" copy, separated from carried rows; recovery: the field record separates persisted and advisory values. The carryover ledger has no such split (`src/_astro/src/game/carryover-plan.ts:79-90`).
- **Carried items are buried in a long briefing** - prevention: sections ranked by money and deadline with a one-line summary at the top; recovery: the filter and the Records carryover view. Today 40 rows are capped silently (`src/_astro/src/game/carryover-plan.ts:114-125`).
- **Trust risk: NAV changes at rollover with no explanation** - prevention: closing and opening show the same buckets with a delta line; recovery: each delta links to its record. Today the delta compares two finance projections and the rows cannot explain it (`src/_astro/src/components/game/finance-desk.tsx:894-906`; `src/_astro/src/game/carryover-plan.ts:45-46`).
- **A fixed item still shows as carried** - prevention: row state comes from the same year-stamped record the engine reads, never a local cleared flag; recovery: reopening the briefing shows the resolved row with its receipt.
- **A partial payment is read as settled** - prevention: the payable row keeps the remaining principal and interest marker after a part payment; recovery: the finance desk shows the posting and the balance. Neither marker exists (`src/_astro/src/components/game/finance-desk.tsx:1679-1724`).

## Emotional experience and pacing

- **Before:** seasonal fatigue mixed with the urge to finish things.
- **During:** the weight of reading the briefing - some of it earned, some preventable.
- **After:** resolve when the carry is planned; relief when it is smaller than feared.
- **Peak and ending:** the peak is a briefing that is fully legible and fully attributed; the ending is the first planned action of the new year. Remove the feeling of being ambushed.

## Juice and feedback moments

- **Year wraps** (level 3, once per boundary): the summary gathers into one dated card; reduced motion: static card; sound: a low seasonal bell, opt-in.
- **Carryover row stamps** (level 1): each row gets its "from year N" chip as it is read; reduced motion: chips present immediately; sound: none.
- **Obligation paid** (level 2): the payable line settles to zero and the interest marker dims; reduced motion: final numbers; sound: one quiet ledger click, opt-in.

## Open questions

- How long can the New Year briefing be before a student stops reading it - and does a section rail change that?
- Should advisory projections share a screen with persisted carryover at all, or live in a separate "what may come" tab?
- Which carried item should the game force the player to confront first - the most expensive or the nearest deadline?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - The carryover rows are path labels, not tool names (`src/_astro/src/components/game/finance-desk.tsx:1481-1504`); the raw enabling tool still prints in the Obligations panel (`:1722-1724`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - The generic action dialog does (`src/_astro/src/components/game/action-dialog.tsx:470-544`); no boundary fix dialog exists.
- [ ] The result is visible in the journal/inbox and inspectable. - Journal exists; no boundary posting receipt.
- [ ] Every carried item names its source year, current effect and enabling action. - No (path labels only).
- [ ] Advisory projections are visually and verbally distinct from persisted damage. - No.
- [ ] No carried field resets silently at day 365; truncation is stated. - No truncation flag (`src/_astro/src/game/carryover-plan.ts:114-125`).
- [ ] The closing and opening NAV reconcile on one basis, with each delta linked. - No; the delta compares two finance projections (`src/_astro/src/components/game/finance-desk.tsx:894-906`).
- [ ] A carried obligation posts once, with no duplicate charge. - Engine-side; no UI marker or duplicate warning.
- [ ] A carried hold or quarantine still refuses a sale in the new year. - The shared gate does it (`src/_astro/src/components/game/sale-gate-banner.tsx:48-140`); no briefing shows it.
- [ ] The briefing filters by section, source year and carried versus advisory without hiding a hold or payable. - No briefing and no such filter (`src/_astro/src/components/game/records-dialog.tsx:74-86`).
- [ ] A payment amount is bounded to the outstanding principal, defaults to the full balance and shows the interest saved before confirm. - No payable payment dialog.
- [ ] Every pre-boundary fix dialog shows current value, cost, expected reduction and residual carry before confirm, and its receipt repeats them. - No such dialog.
- [ ] The briefing has no horizontal overflow at 360 px and every row action is a 44 px target. - No briefing; the four-column boundary table is the width risk (`src/_astro/src/components/game/finance-desk.tsx:1514-1564`).
- [ ] Axe reports no serious or critical violations on the briefing and the payable wall. - Not verified this pass; neither surface exists.

## Core dependencies (out of scope)

- Rollover order, carryover durations and which stamps persist are engine rules; the briefing displays them.
- NAV, forced-liquidation and terminal payout bases are engine scoring truth.
- Standing, buyer terms and community multipliers are engine models; the card shows the result.
- Perennial profiles, rotation intervals and soil legacy factors are engine calibration; the UI reads them.
