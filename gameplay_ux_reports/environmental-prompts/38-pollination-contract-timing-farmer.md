# Pollination contract timing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/38-pollination-contract-timing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - offers, hive assignment, a booking-fee deposit and full-versus-booking settlement all exist in the engine, and the Neighbours desk can print a contract's hives, days and pay, but the player cannot see the rental window against the bloom projection, the settlement risk behind an offer, or why a contract paid what it did.

## What the prompt asks for

- The offer: rental window, required hives, fee and booking fee, and the target field's bloom projection.
- Alignment judged by comparing the rental window with projected anthesis from growing-degree days, with uncertainty as a range.
- Deliberate acceptance: hives assigned against the requirement, relocation and its stress previewed.
- Honest settlement: full fee only when rental and flowering overlap, otherwise the booking fee, with the reason.
- Contract tracking: active contracts, assigned colonies and days remaining.
- Learning from the season ledger: which contracts paid in full and why.
- Screens: offer inbox with an alignment badge, contract detail with two timelines, hive assignment meter, settlement ticket, season ledger, empty state.
- Manual: `inspect_contracts`, `get_field_status`, `accept_contract`, and `manage_bees` hive assignment.
- AI cockpit: the apiary job view with offer inputs, projected bloom days, settlement deltas and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Offer inbox with fee, booking fee, hives and alignment | no | partial | no | `manage_bees action=offers` builds offers from GDD (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:65-204`); the only Guided rendering is the Neighbours "Apiary channel" contract list, which shows id, hives, duration and pay for accepted contracts (`neighbours-desk.tsx:644-672`) |
| Contract detail: rental window vs bloom range, overlap shaded | no | no | no | Offers carry `startDay`/`endDay` plus a `settlementRisk` label (`registry-apiary-contracts.ts:110-130,190-194`); no surface draws the two timelines |
| Bloom projection as a labelled range | no | partial | no | The offer start/end is GDD-derived (`registry-apiary-contracts.ts:96-115`) and the risk label reads `projected bloom from <stage>` (`:125-130`); it is a point window, not a range with uncertainty |
| Hive assignment against the requirement | no | partial | no | The accept form takes `hiveCount`, validates against `maxHives`, and assigns the first healthy unreserved colonies (`registry-apiary-contracts.ts:420-446`); `coverageShortfall` is stored (`:483-489`); there is no assignment meter |
| Relocation preview with stress | no | partial | no | At signing the colonies are briefed onto the field seam (`registry-apiary-contracts.ts:496-516`); move stress constants exist (`src/farmbench/engine/bees.ts:494-499`); no dialog shows arrival day or stress |
| Settlement: full fee vs booking fee, with the reason | no | partial | no | Delivery vs booking is decided from fulfilled colonies (`bees.ts:1680-1745`); the note explains bloom, forage, coordination and spray (`bees.ts:1797-1836`); the booking share is 25% (`src/farmbench/engine/apiary-booking-fee.ts:4`); nothing renders the note |
| Track active contracts and days remaining | partial | partial | no | The Neighbours list shows accepted contracts with duration but not start, end or days left (`neighbours-desk.tsx:648-672`); `inspect_contracts` returns the raw state (`registry-apiary-contracts.ts:219-224`) |
| Season ledger reconciling contracts | no | no | no | No recap groups contracts by outcome (`src/_astro/src/game/season-recap.ts:146-150`) |
| Empty state | no | no | no | No offer surface exists to have one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No offer surface.** The only apiary UI is the Neighbours contract list (`neighbours-desk.tsx:644-672`), and it is fed by an untyped `desks.apiary` (`protocol.ts:936`) filtered for scalar keys, so offer objects never appear.
- **No two-timeline card.** The GDD window is computed at `registry-apiary-contracts.ts:96-115` but only as start and end days; the overlap that decides settlement is accumulated invisibly at `bees.ts:1552-1570`.
- **The alignment badge is a risk label.** `settlementRisk` is one string ("crop in bloom", "projected bloom from flowering", fallbacks) priced by a factor table (`bees.ts:475-490`); it is not shown as likely-overlap / uncertain / likely-miss.
- **The booking fee is not visible before acceptance.** The 25% deposit is only discovered as `feeDepositCents` at `registry-apiary-contracts.ts:462-476` and in the ledger posting (`:517-536`).
- **No hive assignment meter.** Assignment is automatic (`registry-apiary-contracts.ts:430-446`), and a shortfall is stored (`:483-489`) but never shown as "3 of 5 hives".
- **No settlement ticket.** The settlement note (`bees.ts:1797-1836`) and the fee factor (`:1742-1750`) are engine strings in the turn result; the player sees only the cash change.
- **No season ledger.** The recap folds apiary into herd value (`season-recap.ts:146-150`).
- **AI cockpit groups apiary calls under `other`.** `domainOfTool` has no `manage_bees` mapping (`decision-trace.ts:24-93`), and the transcript lists tool names only (`RunDetail.tsx:607-620`).

## Proposed UX

- **Apiary desk > Contracts tab.** Offers sorted by closing date, each card carrying the field and crop, the fee per hive, the booking fee as a labelled share, the hives required and an alignment badge: "likely overlap", "uncertain", "likely miss" - derived from the engine's risk label, never recomputed client-side.
- **Contract detail.** Two horizontal timelines on one axis: the rental window and the projected bloom range. The overlap is shaded and captioned as an estimate. Beside them: days remaining, assigned hives, and the settlement risk with the factor it implies.
- **Hive assignment panel.** Hive rows with strength, distance and current contract; a meter "4 of 5 hives assigned"; a shortfall warning that says the fee is pro-rated by coverage (`bees.ts:1742-1750`).
- **Accept dialog.** Preview of the assigned colonies, the relocation and its stress, the deposit in dollars, and the projected overlap as a range. Accept is the only confirm.
- **Settlement ticket.** Fee, pollination factor, forage, risk factor, the booking-fee fallback line when it applies, and the net. One plain sentence: "Full fee: the rental covered anthesis" or "Booking fee: bloom ended before the rental began".
- **Season ledger.** Each contract with its window, bloom outcome, amount paid and a one-word reason, plus a total.
- **Primary flow.** (1) An offer arrives in the inbox. (2) The player opens the detail and compares the two timelines. (3) They assign hives and read the overlap estimate, the deposit and the move stress. (4) They accept; the contract runs and the bloom stage updates. (5) The ticket settles and explains the result; the ledger records it.
- **Empty state**: "No offers right now. Offers appear around the bloom season."

## Data and server needs

- A typed contract view in the apiary desk slice (replacing `protocol.ts:936`): offer id, field, crop, start/end day, fee, max and required hives, risk label and factor, acres.
- Publish the projected bloom range (start and end with uncertainty) from the phenology model instead of only a label; the UI must not compute its own (`registry-apiary-contracts.ts:96-115` is engine).
- Publish the overlap days and settlement kind on accepted contracts (`bees.ts:1552-1570,1680-1745`).
- Expose the booking-fee share and deposit cents in the offer projection (`apiary-booking-fee.ts:4`).
- Add `hiveCount`, assigned colony ids and coverage shortfall to the accepted-contract view (`registry-apiary-contracts.ts:483-489`).
- Provide a settlement note and factor breakdown in structured form, not only in the contract note string (`bees.ts:1797-1836`).
- Map `manage_bees` into an apiary domain for the AI trace (`decision-trace.ts:24-93`).

## Accessibility

- The two timelines use labels, patterns and distinct line styles, not colour alone.
- Dates are day numbers with month names where a calendar exists.
- Money uses currency and tabular figures; the booking fee is labelled as a share.
- The overlap is described in words as well as shaded.
- Reduced motion: the timelines render complete and never animate.
- Keyboard: offers are a list, the detail reads in order, Accept is a single confirm.

## Player mental model and learnability

- **Prerequisites:** crops flower for a window, bees pollinate while flowers are open, and contracts pay for hives during a rental.
- **Likely misconception:** "The rental window is the bloom window." Flowering depends on growing-degree days and weather - the two-timeline card exists to separate them.
- **First success:** accepting a contract whose overlap is likely and watching the full fee settle.
- **Teaching order:** offer -> rental window -> bloom projection -> overlap -> hive requirement -> settlement -> booking fee.
- **Safe practice:** Practice mode; inspect before accepting, and the booking fee is shown up front.

## Usability risks

- **Trust risk: the bloom projection is read as a date** - prevention: always a range with "estimate" and the growing-degree basis; recovery: the settlement shows projected versus actual.
- **Signing without enough hives** - prevention: the accept dialog shows assigned versus required; recovery: assign before the window ends.
- **Hives are relocated without noticing the stress** - prevention: the accept preview shows move stress and arrival day; recovery: the contract card tracks recovery.
- **The booking fee is a surprise** - prevention: it is on the offer card and in the settlement preview.

## Emotional experience and pacing

- **Before:** the small thrill of an offer.
- **During:** careful comparison, a little math, a decision.
- **After:** satisfaction when the overlap pays; a clean lesson when it does not.
- **Peak and ending:** the peak is a full-fee settlement; the ending is the season ledger. Remove: the feeling of being tricked by an invisible clock.

## Juice and feedback moments

- **Offer arrives** (level 1): the inbox card slides in with a stamp; reduced motion: appears in place; sound: none.
- **Contract signed** (level 2): the two timelines lock together and the seal chip lands; reduced motion: static seal; sound: one paper sound, opt-in.
- **Settlement** (level 3, milestone): the ticket lines settle in order to the final net; reduced motion: final numbers; sound: a soft register, opt-in.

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

## Core dependencies (out of scope)

- Offer generation, contract tracking, flowering stage at settlement and the booking-fee share are engine-owned (`registry-apiary-contracts.ts:65-204`, `bees.ts:1552-1840`, `apiary-booking-fee.ts:4`).
- The growing-degree bloom projection comes from the phenology model; the UI displays the range and never computes its own (`phenology.ts`, `registry-apiary-contracts.ts:96-115`).
- Free hive relocation on acceptance is engine behaviour; the UI can only surface it (`registry-apiary-contracts.ts:496-516`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No offer surface.** The only apiary UI is the Neighbours contract list (`neighbours-desk.tsx:644-672`), and it is fed by an untyped `desks.apiary` (`protocol.ts:936`) filtered for scalar keys, so offer objects never appear.
  - **No two-timeline card.** The GDD window is computed at `registry-apiary-contracts.ts:96-115` but only as start and end days; the overlap that decides settlement is accumulated invisibly at `bees.ts:1552-1570`.
  - **The alignment badge is a risk label.** `settlementRisk` is one string ("crop in bloom", "projected bloom from flowering", fallbacks) priced by a factor table (`bees.ts:475-490`); it is not shown as likely-overlap / uncertain / likely-miss.
  - **The booking fee is not visible before acceptance.** The 25% deposit is only discovered as `feeDepositCents` at `registry-apiary-contracts.ts:462-476` and in the ledger posting (`:517-536`).
  - **No hive assignment meter.** Assignment is automatic (`registry-apiary-contracts.ts:430-446`), and a shortfall is stored (`:483-489`) but never shown as "3 of 5 hives".
  - **No settlement ticket.** The settlement note (`bees.ts:1797-1836`) and the fee factor (`:1742-1750`) are engine strings in the turn result; the player sees only the cash change.
  - **No season ledger.** The recap folds apiary into herd value (`season-recap.ts:146-150`).
  - **AI cockpit groups apiary calls under `other`.** `domainOfTool` has no `manage_bees` mapping (`decision-trace.ts:24-93`), and the transcript lists tool names only (`RunDetail.tsx:607-620`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
