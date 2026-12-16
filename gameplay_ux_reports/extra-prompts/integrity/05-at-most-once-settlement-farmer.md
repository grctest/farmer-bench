# At-most-once settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/05-at-most-once-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine settles an ecosystem credit at most once through a typed marker, a shared ledger once-key and a stable notice id, but the dashboard never shows the marker, the receipt, the Night skip or a dual-path proof to the player.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/integrity/05-at-most-once-settlement-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 202 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Settling a record and then advancing to Night produces exactly one cash credit and one… | gap holds | gap: there is no ecosystem credit card or settle action, and the Night settlement card publishes no per-obligation receipt to count one cash credit and one other_income posting [assertion: Error: expect(locator).toBeVisible() failed] |
| The Night summary states why a settled record was skipped | gap holds | gap: the Night settlement card says per-obligation receipts are not published, so it can never state why a settled record was skipped [assertion: Error: expect(locator).toBeVisible() failed] |
| The completion marker is visible on the receipt | gap holds | gap: no settlement receipt exists, so the "credits settled" completion marker is never shown [assertion: Error: expect(locator).toBeVisible() failed] |
| A record with no amount shows "unavailable", never a guessed value | gap holds | gap: an unpublished amount reads "Not published" or "not reported", never the word "unavailable" [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw record id, account code or tool name appears on the credit card; the practice… | gap holds | gap: there is no credit card; the ledger prints raw account ids and posting ids in its first layer, and no verified date is shown [assertion: Error: expect(locator).toBeVisible() failed] |
| The settle preview names the amount, the account in words and the Night skip before… | gap holds | gap: no settle action or preview exists; nothing states the amount, the account in words or "Night will skip this record" before commitment [assertion: Error: expect(locator).toBeVisible() failed] |
| Every skipped Night row states "already settled - receipt #..." and never appears as… | gap holds | gap: the Night summary has no rows at all - the card only notes that per-obligation receipts are not published [assertion: Error: expect(locator).toBeVisible() failed] |
| The Night summary works at 360 px without horizontal overflow | gap holds | gap: there is no Night summary table of settled and skipped rows to stack at 360 px [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the at-most-once rule: settling then advancing to Night yields exactly one… | UNEXPECTED FAIL | Error: POST /sessions/4608ef2c-ff94-4a72-99d2-a34cf4d913ab/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_7d3d167e-d947-4364-a493-a34072c9e731","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"settle_ecosystem_credits","message":"Unknown argument recordId"}]}} · expect(received).toBe(… (artifact: ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-05-52e1a-ash-credit-and-one-posting-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-05-52e1a-ash-credit-and-one-posting-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A test names the at-most-once rule: settling then advancing to Night yields exactly one…` fails before its gap marker: Error: POST /sessions/4608ef2c-ff94-4a72-99d2-a34cf4d913ab/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_7d3d167e-d947-4364-a493-a34072c9e731","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"settle_ecosystem_credits","message":"Unknown argument recordId"}]}} · expect(received).toBe(….

### Notes

- The turn is rejected at the API boundary with HTTP 400 `{"code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"settle_ecosystem_credits","message":"Unknown argument recordId"}]}}` for the spec's deliberate `settle_ecosystem_credits` call with `recordId: 'ux-no-such-record'`; the spec then expects a tool-level refusal whose payload matches `UNKNOWN_RECORD`, but no turn result is returned.

<!-- test-run-evidence:end -->

## What the prompt asks for

- See which verified records can be paid, what each pays and why.
- Settle once through the explicit tool, which writes a completion marker.
- Night auto-settlement sees the marker and skips the same record with a reason.
- One cash credit and one `other_income` posting per record, followable.
- Insurance claims and energy contracts shown as related comparators, not merged into this control.
- A seeded year proving each ecosystem credit credited once, or naming the double credit.
- A credit card, a receipt with a "paid once" seal, a Night summary and a dual-path probe.
- A settle preview that names the amount, the account in words and the Night skip before commitment.
- A record picker by practice and verified date, never a raw record id.
- Status as icon + word (eligible, settled, skipped), keyboard tables and a 360 px layout.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credit card with eligibility, amount and status | partial | partial | no | ecosystem records fall through the generic Programs list (`programs-desk.tsx:33-36`, `642-662`); no credit-specific card |
| Settle once with a preview | partial | partial | no | `eco-credits` opens the shared dialog (`action-catalog.ts:1284-1286`); the deal summary is cash lines only (`action-dialog.tsx:694-729`) |
| Completion marker visible | no | no | no | marker written at `ecosystem-markets.ts:391-407`; no component renders `settledYearIndex` / `settledDay` / note |
| Night skips a settled record with a reason | no | no | no | Night close lists finance/payroll rows only (`day-recap-dialog.tsx:25-69`); the settled-day block (`180-242`) has no skipped-settled row |
| One cash credit and one `other_income` posting | yes | yes | no | engine posts both legs with an once-key (`ecosystem-markets.ts:417-421`, `advanced-systems.ts:2242-2267`); the UI shows the trial balance (`integrity-desk.tsx:456-601`) but not per record |
| Related payouts shown separately | no | no | no | insurance lives in its own desk and energy in the power panel; no ecosystem strip links them |
| Dual-path probe | no | no | no | the Integrity desk's replay family (`integrity-plan.ts:340-371`, `464-478`) witnesses a repeated call, not the two settlement paths |
| Receipt with posting id | partial | partial | no | `market-depth.tsx:544-590` shows persisted sale receipts; no ecosystem receipt exists |
| Record picker by practice and date | partial | partial | no | the field is labelled "Credit record" (`action-fields.ts:897-900`) and options come from records by kind (`entity-options.ts:410-448`) |
| Empty state and export | no | no | no | no ecosystem credit surface exists |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

- The Programs desk is a generic record browser: an ecosystem record shows its raw fields, not a credit amount, an eligibility reason or a settled state.
- The settle action requires `field_id` and optionally `recordId` (`action-fields.ts:420`); nothing in the form says which records are eligible, what each pays, or that Night will skip the record afterwards.
- The engine writes one marker from every path (`ecosystem-markets.ts:391-407`) and one stable notice id (`410-415`), but no card displays either.
- Night auto-settlement posts the credit and pushes a notice (`ecosystem-markets.ts:736-790`), yet the recap shows only aggregate finance rows, so a skip and a lost payment look identical.
- `ALREADY_SETTLED`, `NOT_VERIFIED` and `NOTHING_TO_SETTLE` are not in the language table (`language.ts:3-371`); `explainCode` falls back to the de-underscored code (`language.ts:377-392`).
- There is no receipt tying a cash delta and an `other_income` delta to a record id, and no way to search the ledger for one.
- The dual-path probe and the related-payouts strip are absent, and there is no export of credit evidence.

## Proposed UX

- **Credit card** on the Ecosystem (Programs) desk: practice and verified date first, then amount, an icon + word status (`eligible`, `settled`, `skipped`), the marker line "settled year 1, day 212", and a receipt link.
- **Settle preview** in the action dialog: "Settling now pays $X once to Other income. Night will skip this record." with the record's practice and verified date.
- **Receipt**: a "paid once" seal, cash delta, `other_income` delta, posting id, and the marker text; it stays until dismissed.
- **Night summary**: a settled row and a skipped row per record, each skipped row reading "already settled - receipt #..., no payment" and opening its own short receipt.
- **Dual-path card** in Integrity > Try it: path A (settle now), path B (Night), cash credits counted, ledger postings counted - one card, two counts.
- **Related payouts strip**: the insurance claim and the energy contract as clearly separate one-offs, each opening its own desk.
- **Record picker** lists eligible records by practice and verified date with the amount, never a bare record id.
- **Empty state**: "No verified credits yet. A verified practice will appear here."
- Primary flow: notice the credit -> read the amount and why -> choose Settle now or wait for Night -> confirm the preview -> read the receipt -> advance to Night -> see the skip row -> open the dual-path probe.

## Data and server needs

- An `EcosystemCreditView`: record id, practice label, verified date, amount cents, status, settled marker (year/day), notice id, posting id and the once-key.
- A Night-close slice with one row per ecosystem record touched: `paid` or `skipped`, reason and receipt id.
- A ledger lookup or receipt route keyed by the record's once-key so the receipt and the ledger line can be compared.
- A dual-path probe route that runs the explicit tool and the Night pass against a practice snapshot and returns payment and posting counts.
- Related insurance and energy payout views, and an export of the record-by-record payment table.
- If the engine publishes no amount, the card keeps an honest `unavailable` state.

## Accessibility

- Money carries a sign and an account label ("Other income +$X"); the receipt id is copyable.
- Status is icon + word - eligible, settled, skipped - never colour alone.
- The Night summary is a keyboard table; Enter opens a row's receipt or skip reason, Escape returns to its row.
- Reduced motion: the receipt stamp appears without a flourish; sound is opt-in.
- Plain words first - "already paid" before "idempotent".
- 360 px: the Night summary stacks settled and skipped rows as labelled lines with no horizontal overflow; Settle is a 44 px target.
- The "paid once" seal's accessible name reads "settled once" and matches its visible text.

## Player mental model and learnability

- **Prerequisites:** a credit is one-time money for a verified practice, and a ledger records each payment.
- **Likely misconception:** settling manually and letting Night run will pay twice. The receipt and the skip row show one payment in two places.
- **First success:** settle a credit and then see Night skip it.
- **Teaching order:** eligible -> settle -> receipt -> Night skip -> dual-path probe.
- **Safe practice:** the dual-path probe runs on a practice snapshot with a test record.

## Usability risks

- **A double payment looks like two incomes** - prevention: one receipt per record and the marker shown; recovery: search the ledger by record id.
- **A Night skip looks like a lost payment** - prevention: "already settled" with a receipt link; recovery: open the receipt.
- **Related payouts are conflated** - prevention: a separate strip with different labels; recovery: open each payout.
- **A receipt that does not match the ledger** - prevention: the receipt shows its posting id and amount; recovery: compare the ledger line.
- **A missing amount read as zero** - prevention: an "unavailable" card, never `$0`; recovery: open the eligibility evidence.
- **A disabled Settle with an invisible reason** - prevention: a settled record keeps the control visible with its receipt link; recovery: open the receipt.
- **A second posting hidden as a different line** - prevention: one receipt per record with the marker shown; recovery: search the ledger by record id.

## Emotional experience and pacing

- **Before:** hopeful - a verified practice should pay.
- **During:** cautious, watching the two paths approach the same record.
- **After:** relief when Night skips what was already paid.
- **Peak and ending:** the peak is the Night skip that proves one payment; the ending is a reconciled credit ledger.

## Juice and feedback moments

- **Credit settled** (level 2): the receipt stamps once with the amount; reduced motion: static stamp; sound: a quiet chime, opt-in.
- **Night skips a settled record** (level 1): the row greys with "already settled"; reduced motion: instant; sound: none.
- **Dual-path probe shows one payment** (level 2): both paths in one card with a single count; reduced motion: static card; sound: none.

## Open questions

- Should the explicit settlement tool exist if Night settles anyway?
- How long should a settled credit stay visible on the desk?
- Should related one-off payouts share this ledger view or stay separate?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Settling a record and then advancing to Night produces exactly one cash credit and one `other_income` posting.
- [ ] The Night summary states why a settled record was skipped.
- [ ] The completion marker is visible on the receipt.
- [ ] A record with no amount shows "unavailable", never a guessed value.
- [ ] No raw record id, account code or tool name appears on the credit card; the practice and verified date come first.
- [ ] The settle preview names the amount, the account in words and the Night skip before commitment; the receipt shows the marker and posting id after.
- [ ] Every skipped Night row states "already settled - receipt #..." and never appears as paid.
- [ ] The Night summary works at 360 px without horizontal overflow.
- [ ] A test names the at-most-once rule: settling then advancing to Night yields exactly one cash credit and one posting.

## Core dependencies (out of scope)

- Ecosystem credit computation, Night auto-settlement and the completion marker are engine authority; the UI displays the receipt and the ledger line.
- The related insurance and energy payouts are engine-owned comparators; the desk shows their results without merging them into this control.
- If the engine does not publish a credit amount, the card keeps an honest unavailable state.
