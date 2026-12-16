# Year boundary and multi-season memory - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/06-year-boundary-and-multi-season-memory.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk reopens an itemized carryover ledger with a NAV delta table, the Work Orders and Integrity desks surface paused orders, and a season recap exists at season end; but there is no New Year briefing, no source-year attribution, no carried-versus-advisory split and no per-item enabling action, and the carryover record is a bounded, silently truncated engine blob.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/06-year-boundary-and-multi-season-memory.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 245 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every carried item names its source year, current effect and enabling action | gap holds | gap: rows are labelled by path only ("Money · Loan · Principal") - no source year, source record id, current effect or enabling action is carried [assertion: Error: expect(locator).toBeVisible() failed] |
| Advisory projections are visually and verbally distinct from persisted damage | gap holds | gap: no projection chip or "does not change your farm" note separates advisory rows from persisted ones - rows are grouped only as money/count/state/other [assertion: Error: expect(locator).toBeVisible() failed] |
| No carried field resets silently at day 365 | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Year-boundary carry-over' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--673b4-resets-silently-at-day-365-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--673b4-resets-silently-at-day-365-/error-context.md) |
| The closing and opening NAV reconcile on one basis | gap holds | gap: the "Opening change" table compares two finance projections from the same observation - a projection cross-check, not a closing-to-opening reconciliation with bucket deltas linked to records [assertion: Error: expect(locator).toBeVisible() failed] |
| A carried obligation posts once, with no duplicate charge | gap holds | gap: no payable row shows a once-only boundary posting or a duplicate-charge guard, and no interest-saved preview exists - gate 9 confirms postUncoveredObligation posts once per year through the once-keyed ledger [assertion: Error: expect(locator).toBeVisible() failed] |
| A carried hold or quarantine still refuses a sale in the new year | gap holds | gap: the briefing shows no carried hold or quarantine and no refused outlet - there is no carried-hold banner anywhere, although gate 8 confirms a carried disease, withdrawal or hold still blocks the sale gate [assertion: Error: expect(locator).toBeVisible() failed] |
| The briefing filters by section, source year and carried versus advisory without hiding… | gap holds | gap: there is no New Year briefing and no section, source-year or carried-versus-advisory filter - the Records dialog filters by search and kind only [assertion: Error: expect(locator).toBeVisible() failed] |
| A payment amount is bounded to the outstanding principal, defaults to the full balance… | gap holds | gap: no payable payment dialog previews the interest saved or bounds the amount to the principal - obligations are a flat deadline row list [assertion: Error: expect(locator).toBeVisible() failed] |
| Every pre-boundary fix dialog shows current value, cost, expected reduction and… | gap holds | gap: no rip, prune, treat, pay or renew dialog is offered with current value, cost, expected reduction and residual carry [assertion: Error: expect(locator).toBeVisible() failed] |
| The New Year briefing has no horizontal overflow at 360 px and every row action is a 44… | gap holds | gap: there is no New Year briefing with row actions, so its 44 px targets cannot be verified [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations on the briefing and the payable wall | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `No carried field resets silently at day 365` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Year-boundary carry-over' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The `Year-boundary carry-over` heading is absent from the desk.
<!-- test-run-evidence:end -->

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
| Carried ledger with source year and effect | partial | partial | no | Finance "Year boundary" flattens at most 40 labelled rows (`finance-desk.tsx:1332-1369`, `carryover-plan.ts:34`, `:166-186`); rows carry no source year, effect or action; paused orders (`work-orders-desk.tsx:26-74`, `:232`, `:387-455`); Integrity card (`integrity-desk.tsx:702-770`, `:1698`) |
| Advisory distinct from persisted | no | no | no | rows are grouped only as money/count/state/other (`carryover-plan.ts:36-41`, `:79-88`); elsewhere the weed screen does split persisted and projected seedbank (`pest-desk.tsx:1256-1266`) |
| One NAV basis that reconciles | partial | partial | no | NAV buckets with a residual pass/fail (`finance-desk.tsx:754-757`, `:1290-1329`); the boundary table compares two finance projections from the same observation (`finance-desk.tsx:762-773`, `carryover-plan.ts:193-213`) |
| Debt carries, charges once, shows interest | partial | partial | no | obligations from deadlines (`finance-desk.tsx:715-720`), emergency loans (`finance-desk.tsx:740`, `finance-plan.ts:829-897`); no interest-saved preview, no duplicate-charge warning |
| Standing follows you | partial | partial | no | buyer facts and suspension cause (`buyer-card.tsx:38-91`, `:24-31`); no event that moved it, no next-year term |
| Carried disease and holds still bind | partial | partial | no | shared sale gate per family (`sale-gate-banner.tsx:35-99`); no carried-hold banner in a briefing |
| Nothing resets silently | no | no | no | no boundary report; a row past the 40 cap is dropped with no truncated flag (`carryover-plan.ts:117`) |
| Year-end summary and New Year briefing | partial | no | no | season recap dialog only at a completed season (`season-recap.ts:66`, `season-recap.tsx:105-195`); no opening briefing |
| Field history and perennial block | partial | partial | no | field history rows (`crop-desk.tsx:1582`, `crop-plan.ts:1018`, `observation.ts:3789-3800`); vintage timeline (`perennial-desk.tsx:400-423`) |
| Records carryover filter | no | no | no | records dialog filters by search and kind only (`records-dialog.tsx:51-75`) |
| Notices with their year stamp | partial | partial | no | deadlines sorted by urgency in the journal rail (`journal-panel.tsx:556-592`); no archive-versus-current split |
| Payable wall with a bounded payment | no | no | no | no payable wall; payment bounds live in the generic form schema (`action-dialog.tsx:541-820`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- `desks.carryover` is `unknown` (`protocol.ts:2430`); the UI flattens it to depth 6 and 40 rows (`carryover-plan.ts:34`, `:60`) and then silently stops (`:117`), so the player has no way to know something was dropped.
- Rows are labelled by path (`"Money · Loan · Principal"`) but carry no `sourceYearIndex`, no source record id, no current effect and no enabling action; the Finance panel renders them as a plain definition list (`finance-desk.tsx:1346-1369`).
- Nothing distinguishes an engine value from a model projection. The WEED screen separately labels "now" and "projection" (`pest-desk.tsx:1256-1266`), but the boundary ledger would show a seedbank forecast beside a real payable with identical styling.
- The "Opening change" table compares `desks.finance` with `context.finance` from the same observation (`finance-desk.tsx:762-773`), so it is a projection cross-check, not a closing-to-opening reconciliation; when both agree every delta is zero and the table teaches nothing.
- The NAV buckets shown above it (`finance-desk.tsx:1290-1329`) and the boundary deltas use different shapes, so a NAV move cannot be traced from the delta to a bucket or a record.
- Prior-year notices share the journal rail with current deadlines (`journal-panel.tsx:556-592`) and are not archived by year.
- The season recap has no carryover section (`season-recap.tsx:105-195`) and appears only when the session is already completed (`season-recap.ts:66`), never at the opening of the new year.
- No payable wall: obligations are a flat row list built from deadlines (`finance-desk.tsx:715-720`), with no principal, interest marker, due day or "what happens if unpaid", and no preview of interest saved by a part payment.
- No advisory card, no standing event card and no carryover filter in Records; the perennial block card exists but is not tied to a carried care debt (`perennial-desk.tsx:34`, `:400-423`).
- The Integrity carryover table shows paused, hold-left, overdue and bump columns (`integrity-desk.tsx:735-770`) - the best-attributed surface so far - but it lives in a diagnostics tab, not in the player's year opening.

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

- Type `desks.carryover` (`protocol.ts:2430`) as a `CarryoverView`: `day`, `yearIndex`, `closingNav`, `openingNav`, per-section entries with `kind`, `label`, `sourceYearIndex`, `sourceRecordKind`, `sourceRecordId`, `valueCents` or `value`, `unit`, `advisory`, `model`, `enablingTool`, `state` (carried/fixed/cleared/unknown), totals per section and per kind, and a `truncated` flag.
- Raise or page the 40-row cap (`carryover-plan.ts:34`) or make truncation explicit per section; a briefing that hides rows is worse than a long one.
- Add a closing NAV bucket set to the same projection as `navBreakdown` (`finance-desk.tsx:754-757`) so closing and opening reconcile bucket by bucket.
- Split notices into current and archived with their year stamp, and expose a standing-event list (buyer, neighbour, event, score change, term applied).
- Project payables as rows (principal, accrued interest, due day, cap or consequence) instead of only generic deadlines.
- Keep the field-history projection (`observation.ts:3789-3800`) and extend it with advisories labelled as projections.
- Keep `redactSeeds` (`observation.ts`): holds, payables and gate codes must survive redaction.

## Accessibility

- Keyboard path: Year Book -> section rail (arrow keys) -> row -> source record -> action; Escape closes a section before the dialog.
- Carried and advisory states are icon plus text plus year stamp, never colour alone; the projection chip is a word.
- Every number carries its unit and basis; NAV buckets are listed, never implied; figures are tabular.
- Reduced motion: the year transition is a static summary; no sweeping animation is required (`global.css:216-221` already disables the seeded animations).
- Plain words for carryover, seedbank, compaction, standing and payable with first-use tooltips (`glossary.ts:347-476`).
- At 360 px the briefing reads as headed sections, one section at a time, and the NAV bucket table never scrolls sideways.
- Axe reports no serious or critical violations on the briefing and the payable wall.

## Player mental model and learnability

- **Prerequisites:** a year is a long cycle, actions late in one season affect the next, and a projection is not a promise.
- **Likely misconception:** "A new year is a clean start." The correction: the briefing is the old year's ledger reopened with the same numbers.
- **First success:** finding one carried item in the briefing and clearing it with a planned action before week two.
- **Teaching order:** notices -> soil legacy -> stored lots -> disease and holds -> debt -> standing -> perennial blocks.
- **Safe practice:** practice mode with a two-year run and a labelled projection beside its persisted field.

## Usability risks

- **A stale notice reads as a current deadline** - prevention: year-stamped notices with an archive state; recovery: the Journal shows only current rows and links the archived one.
- **A projection is read as a debt** - prevention: a distinct projection chip and "does not change your farm" copy, separated from carried rows; recovery: the field record separates persisted and advisory values.
- **Carried items are buried in a long briefing** - prevention: sections ranked by money and deadline with a one-line summary at the top; recovery: the filter and the Records carryover view.
- **Trust risk: NAV changes at rollover with no explanation** - prevention: closing and opening show the same buckets with a delta line; recovery: each delta links to its record.
- **A fixed item still shows as carried** - prevention: row state comes from the same year-stamped record the engine reads, never a local cleared flag; recovery: reopening the briefing shows the resolved row with its receipt.
- **A partial payment is read as settled** - prevention: the payable row keeps the remaining principal and interest marker after a part payment; recovery: the finance desk shows the posting and the balance.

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

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every carried item names its source year, current effect and enabling action.
- [ ] Advisory projections are visually and verbally distinct from persisted damage.
- [ ] No carried field resets silently at day 365; truncation is stated.
- [ ] The closing and opening NAV reconcile on one basis, with each delta linked.
- [ ] A carried obligation posts once, with no duplicate charge.
- [ ] A carried hold or quarantine still refuses a sale in the new year.
- [ ] The briefing filters by section, source year and carried versus advisory without hiding a hold or payable.
- [ ] A payment amount is bounded to the outstanding principal, defaults to the full balance and shows the interest saved before confirm.
- [ ] Every pre-boundary fix dialog shows current value, cost, expected reduction and residual carry before confirm, and its receipt repeats them.
- [ ] The briefing has no horizontal overflow at 360 px and every row action is a 44 px target.
- [ ] Axe reports no serious or critical violations on the briefing and the payable wall.

## Core dependencies (out of scope)

- Rollover order, carryover durations and which stamps persist are engine rules; the briefing displays them.
- NAV, forced-liquidation and terminal payout bases are engine scoring truth.
- Standing, buyer terms and community multipliers are engine models; the card shows the result.
- Perennial profiles, rotation intervals and soil legacy factors are engine calibration; the UI reads them.
