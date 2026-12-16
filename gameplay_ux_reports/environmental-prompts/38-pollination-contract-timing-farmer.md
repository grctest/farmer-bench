# Pollination contract timing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/38-pollination-contract-timing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - offers, hive assignment, a 25% booking deposit and full-versus-booking settlement all exist in the engine, and the Apiary desk Pollination tab and Neighbours apiary channel print a contract's overlap days, delivery basis and settlement risk, but the player cannot see the rental window against a bloom range, the offer's alignment, the deposit before accepting, the hive meter or a settlement ticket.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/38-pollination-contract-timing-farmer.e2e.ts` · 10 expected · 4 unexpected · 0 flaky · 230 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each offer shows the rental window, hive requirement, fee and booking fee | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv… (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-e967d-rement-fee-and-booking-fee-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-e967d-rement-fee-and-booking-fee-/error-context.md) |
| The contract detail draws the rental window and the bloom range together with the… | gap holds | gap: there is no contract detail card, so the rental window and bloom range are never drawn on one axis with the overlap shaded and described; F38-04 also counts bloomOverlapDays per tick (four per day), so any published overlap would read four times too high [assertion: Error: expect(locator).toBeVisible() failed] |
| Bloom projections are ranges labelled as estimates | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') resolved to 2 el… (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-57276-nges-labelled-as-estimates-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-57276-nges-labelled-as-estimates-/error-context.md) |
| Accepting assigns hives and previews the relocation | gap holds | gap: there is no Accept flow, no hive assignment and no relocation stress preview; the pollination tab is read-only, and F38-02 shows acceptance actually relocates hives for free with no reposition cost, move stress or notice [assertion: Error: expect(locator).toBeVisible() failed] |
| Settlement pays the full fee on overlap and the booking fee otherwise, with the reason | gap holds | gap: no settlement ticket exists; neither a full-fee nor a booking-fee outcome with its reason is ever shown - F38-05 counts raw colonies as coverage instead of health-weighted hives, and F38-06 silently keeps a deposit larger than the computed settlement [assertion: Error: expect(locator).toBeVisible() failed] |
| The season ledger reconciles contracts | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-82ea3-edger-reconciles-contracts-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-82ea3-edger-reconciles-contracts-/error-context.md) |
| No raw tool name, JSON or contract id appears on a player surface; the Accept dialog… | gap holds | gap: contract records are listed with a raw id in monospace, and there is no Accept dialog or settlement receipt to show the deal; F38-02 leaves the relocation unstressed and F38-06 leaves the deposit reconciliation out of the ticket [assertion: Error: expect(locator).toBeVisible() failed] |
| Every number is bounded and unit-labelled: the hive meter shows assigned of required,… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv… (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-c7002-s-carry-the-estimate-label-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-38-p-c7002-s-carry-the-estimate-label-/error-context.md) |
| Hive options are grouped with disabled reasons, and no default assignment is a hive on… | gap holds | gap: there is no hive assignment picker, so hives are neither grouped Available / On another contract / Too weak nor disabled with reasons; results stage 3 confirms the engine does already reserve only unreserved colonies [assertion: Error: expect(locator).toBeVisible() failed] |
| The offer inbox and Accept dialog have no horizontal overflow at 360 px and are axe… | gap holds | gap: there is no offer inbox or Accept dialog, so only the Apiary desk could be measured [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: accepting with a hive shortfall is blocked with the gap… | gap holds | gap: there is no Accept button to block on a hive shortfall and no settlement reason line; F38-02 also means a successful accept hides a free hive relocation [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Each offer shows the rental window, hive requirement, fee and booking fee` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv….
- **New truth** - `Bloom projections are ranges labelled as estimates` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') resolved to 2 el….
- **New truth** - `The season ledger reconciles contracts` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `Every number is bounded and unit-labelled: the hive meter shows assigned of required,…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv….



### Notes

- 3 tests stop at a strict-mode violation on the non-exact `getByText`: `getByText('Pollination overlap')` matched 2 elements - `<div data-slot="card-title" ...>Pollination overlap</div>` and `<p ...>No pollination overlap is published. Weather risk…</p>` (2 tests) - and `getByText('Bloom calendar')` matched `<div data-slot="card-title" ...>Bloom calendar</div>` plus `<p ...>No bloom calendar is published yet.</p>` (1 test).
- The season-ledger test times out after 20 s on `getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' })` with `Error: element(s) not found`; the captured snapshot still reads `Day 1 · Year 1` / `Next: afternoon.` with `Do it` and `End run` disabled, and no Season recap dialog is present after `advanceDay`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the offer: rental window, required hives, fee and booking fee, and the target field's bloom projection.
- Judge alignment: rental window versus projected anthesis from growing-degree days, with uncertainty as a range.
- Accept deliberately: hives assigned against the requirement, with relocation and its stress previewed.
- Settle honestly: full fee only on rental/flowering overlap, otherwise the booking fee, with the reason.
- Track the contract: active contracts, assigned colonies and days remaining.
- Learn timing: the season ledger shows which contracts paid in full and why.
- Guided Farm surfaces: the contract offers inbox, the contract detail card with two timelines, the hive assignment panel and the settlement ticket.
- Manual: `inspect_contracts`, `get_field_status`, `accept_contract`, and `manage_bees` hive assignment.
- AI cockpit: the apiary job view with offer inputs, projected bloom days, settlement deltas and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Offer inbox with window, fee, booking fee, hives, alignment | no | partial | no | `manage_bees action=offers` builds GDD-timed offers (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:65-204`); no Guided surface lists offers - the guided select only names "Read pollination offers" (`src/_astro/src/game/action-fields.ts:256`) |
| Contract detail: rental window vs bloom range, overlap shaded | no | no | no | Offers carry `startDay`/`endDay` and a `settlementRisk` label (`registry-apiary-contracts.ts:110-130`, `:190-194`); no surface draws two timelines |
| Bloom projection as a labelled range | no | partial | no | The window is GDD-derived (`registry-apiary-contracts.ts:96-115`) and the risk reads `projected bloom from <stage>` (`:125-130`); it is a point window, not a range with uncertainty |
| Hive assignment against the requirement, with meter | no | partial | no | Accept takes `hiveCount`, validates against `maxHives`, and assigns the first healthy unreserved colonies (`registry-apiary-contracts.ts:420-446`); `coverageShortfall` is stored (`:483-489`); no meter |
| Relocation preview with stress | no | partial | no | At signing colonies are briefed onto the field seam (`registry-apiary-contracts.ts:496-516`); move stress costs exist (`src/farmbench/engine/bees.ts:575-605`); no dialog shows arrival or stress |
| Settlement: full fee vs booking fee, with reason | no | partial | no | Delivery vs booking is decided from fulfilled colonies (`bees.ts:1680-1745`); the note explains bloom, forage, coordination and spray (`:1797-1836`); the booking share is 25% (`src/farmbench/engine/apiary-booking-fee.ts:4`); nothing renders the note |
| Track active contracts, assigned colonies, days remaining | partial | partial | no | Pollination tab rows show overlap, basis and risk per colony (`src/_astro/src/components/game/apiary-desk.tsx:676-708`); the Neighbours channel repeats them (`src/_astro/src/components/game/neighbours-desk.tsx:739-800`); no start/end or days left |
| Season ledger reconciling contracts | no | no | no | The recap folds apiary into herd value (`src/_astro/src/game/season-recap.ts:161-167`) |
| Settlement ticket / receipt | no | partial | no | `settlementCents`, `feeFactor`, `settlementRiskFactor` and `deliveryBasis` are returned on the contract (`bees.ts:1815-1840`); the generic ticket only renders cents-shaped keys (`src/_astro/src/game/settlement-preview.ts:37-52`) |
| Empty state | no | n/a | n/a | No offer surface exists to own one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No offer surface.** Offers are produced only by the tool (`registry-apiary-contracts.ts:65-204`); the guided form's offer id and hive count are text inputs, and nothing lists an offer's window, fee, booking share or hives required.
- **No two-timeline card.** The GDD window is computed as start and end days (`registry-apiary-contracts.ts:96-115`), while the overlap that decides settlement accumulates invisibly at `bees.ts:1552-1570`.
- **The alignment badge is a risk label.** `settlementRisk` is one string priced by a factor table (`bees.ts:475-490`); it is never shown as likely-overlap / uncertain / likely-miss with a range.
- **The booking fee is invisible before acceptance.** The 25% deposit appears only as `feeDepositCents` at `registry-apiary-contracts.ts:462-476` and in the ledger posting (`:517-536`).
- **No hive assignment meter.** Assignment is automatic (`registry-apiary-contracts.ts:430-446`); a shortfall is stored (`:483-489`) but never shown as "3 of 5 hives".
- **No settlement ticket.** The delivery basis and fee factors (`bees.ts:1797-1840`) are engine strings in the turn result; the player sees the cash change only.
- **No contract history.** Settled contracts disappear into state; no season ledger groups them by outcome (`season-recap.ts:161-167`).
- **AI cockpit groups apiary calls under `other`.** `domainOfTool` has no `manage_bees` mapping (`src/_astro/src/game/decision-trace.ts:6-101`), and the transcript lists tool names only (`src/_astro/src/islands/RunDetail.tsx:646-653`).

## Proposed UX

- **Apiary desk > Contracts tab** (the Pollination tab grows into it): offers sorted by closing day, each card carrying field and crop, fee per hive, the booking fee as a labelled share, hives required and an alignment badge - "likely overlap", "uncertain", "likely miss" - taken from the engine's risk label, never recomputed.
- **Contract detail.** Two horizontal timelines on one day axis: the rental window and the projected bloom range. The overlap is shaded and captioned "estimate from growing-degree days". Beside them: days remaining, assigned hives, the deposit in dollars and the risk factor implied.
- **Hive assignment panel.** Hive rows with strength, distance and current contract, grouped Available / On another contract / Too weak with disabled reasons; a meter "4 of 5 hives assigned" and one line on what a shortfall does to the fee.
- **Accept dialog.** Repeats the window, the overlap range, the fee and booking floor, the relocation and its stress, and the deposit; Accept stays disabled with the gap written beside it ("3 of 5 hives") until the requirement is met or a shortfall is explicitly allowed.
- **Settlement receipt.** Inside the contract card: period, fulfilled colonies, overlap days, fee per hive, forage scale, coverage, risk factor, booking-fee line when it applies, and the net. One sentence: "Full fee: the rental covered anthesis" or "Booking fee: bloom ended before the rental began".
- **Season ledger.** Each contract with window, bloom outcome, amount paid and a one-word reason, plus the total.
- **Primary flow.** (1) An offer arrives and the inbox badge counts it. (2) The player opens the detail and compares the timelines. (3) They assign hives and read the overlap range, deposit and move stress. (4) They accept; the contract runs and the overlap updates. (5) The receipt settles and explains, and the ledger records it.
- **Empty state.** "No offers right now. Offers appear around the bloom season." with a link to Bloom.

## Data and server needs

- A typed contract slice in the apiary desk view (still `readonly apiary?: unknown`, `src/_elysia/app/src/protocol.ts:2359`): offer id, field, crop, start/end day, fee, max and required hives, settlement risk and factor, acres, observation-only.
- Publish the projected bloom range with uncertainty from the phenology model instead of a stage label (`registry-apiary-contracts.ts:96-115` is engine).
- Publish overlap days and settlement kind on accepted contracts (`bees.ts:1552-1570`, `:1680-1745`).
- Expose the booking-fee share and deposit cents in the offer projection (`apiary-booking-fee.ts:4`).
- Add `hiveCount`, assigned colony ids and `coverageShortfall` to the accepted-contract view (`registry-apiary-contracts.ts:483-489`).
- Return the settlement note and factor breakdown as structured fields, not only the note string (`bees.ts:1797-1840`).
- Map `manage_bees` to an apiary domain in the AI trace (`decision-trace.ts:6-101`).

## Accessibility

- The two timelines use labels, patterns and distinct line styles, not colour alone.
- Dates are day numbers with month names where a calendar exists; the overlap is described in words as well as shaded.
- Money uses currency and tabular figures; the booking fee is labelled as a share ("booking fee 25%, $X").
- Reduced motion: the timelines render complete and never animate.
- Keyboard: offers are a list, the detail reads in order, Accept is a single confirm; Escape cancels before commit and focus returns to the offer card.
- The settlement receipt is announced as a live region, and at 360 px the two timelines stack vertically on the same day scale with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** crops flower for a window, bees pollinate while flowers are open, and contracts pay for hives during a rental.
- **Likely misconception:** "The rental window is the bloom window." Flowering depends on growing-degree days and weather - the two-timeline card exists to separate them.
- **First success:** accept a contract whose overlap is likely and watch the full fee settle.
- **Teaching order:** offer -> rental window -> bloom projection -> overlap -> hive requirement -> settlement -> booking fee.
- **Safe practice:** Practice mode; inspect before accepting, and the booking fee is shown up front.

## Usability risks

- **Trust risk: the bloom projection is read as a date** - prevention: always a range with "estimate" and the growing-degree basis; recovery: the receipt shows projected versus actual bloom.
- **Signing without enough hives** - prevention: the accept dialog shows assigned versus required and writes the gap beside the disabled button; recovery: assign more before the window ends.
- **Hives are relocated without noticing the stress** - prevention: the accept preview shows move stress and arrival; recovery: the contract card tracks recovery.
- **The booking fee is a surprise** - prevention: it is on the offer card and in the accept preview; recovery: the receipt names it as the floor.
- **An uncertain overlap is dressed as certain** - prevention: the badge always pairs its word with the range and the estimate label; recovery: the receipt compares projection and outcome.
- **Accept is disabled with no reason** - prevention: the gap is written beside it; recovery: Assign more opens the hive picker from the same dialog.

## Emotional experience and pacing

- **Before:** the small thrill of an offer.
- **During:** careful comparison, a little math, a decision.
- **After:** satisfaction when the overlap pays; a clean lesson when it does not.
- **Peak and ending:** the peak is a full-fee settlement; the ending is the season ledger. Remove: the feeling of being tricked by an invisible clock.

## Juice and feedback moments

- **Offer arrives** (level 1): the inbox card slides in with a stamp; reduced motion: appears in place; sound: none.
- **Contract signed** (level 2): the two timelines lock together and the seal chip lands; reduced motion: static seal; sound: one paper sound, opt-in.
- **Settlement** (level 3, milestone): the receipt lines settle in order to the final net; reduced motion: final numbers; sound: a soft register, opt-in.

## Open questions

- Should the game show the growing-degree projection to new players, or reveal it after a wrong contract?
- How long should an offer stay open?
- Should a booking-fee settlement be preventable with a warning, and how loud?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each offer shows the rental window, hive requirement, fee and booking fee.
- [ ] The contract detail draws the rental window and the bloom range together with the overlap.
- [ ] Bloom projections are ranges labelled as estimates.
- [ ] Accepting assigns hives and previews the relocation.
- [ ] Settlement pays the full fee on overlap and the booking fee otherwise, with the reason.
- [ ] The season ledger reconciles contracts.
- [ ] No raw tool name, JSON or contract id appears on a player surface; the Accept dialog shows the deal - window, overlap range, fee, booking-fee floor, relocation stress - before commitment and settlement ends in a receipt.
- [ ] Every number is bounded and unit-labelled: the hive meter shows assigned of required, the booking fee is labelled a share, and bloom days carry the estimate label.
- [ ] Hive options are grouped with disabled reasons, and no default assignment is a hive on another contract.
- [ ] The offer inbox and Accept dialog have no horizontal overflow at 360 px and are axe clean for serious/critical violations.
- [ ] A test names the behaviour: accepting with a hive shortfall is blocked with the gap shown, and a booking-fee settlement states its reason.

## Core dependencies (out of scope)

- Offer generation, contract tracking, flowering stage at settlement and the booking-fee share are engine-owned (`registry-apiary-contracts.ts:65-204`; `bees.ts:1552-1840`; `apiary-booking-fee.ts:4`).
- The growing-degree bloom projection comes from the phenology model; the UI displays the range and never computes its own (`phenology.ts`; `registry-apiary-contracts.ts:96-115`).
- Free hive relocation on acceptance is engine behaviour; the UI can only surface it (`registry-apiary-contracts.ts:496-516`).
- Structured settlement factors must be published by the engine before the receipt can itemize them honestly (`bees.ts:1742-1840`).
