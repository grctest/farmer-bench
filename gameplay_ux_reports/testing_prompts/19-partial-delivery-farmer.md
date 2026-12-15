# Partial delivery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/19-partial-delivery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the live-head sale already takes an integer `head` stepper bounded to the herd, and a refused sale returns a typed code with an in-dialog receipt and a `before = after` state witness, but there is no delivery dialog with a conservation line (the engine publishes neither the starting nor the remaining herd value), no buyer is chosen on the sale path at all, and a pasted fraction is rounded silently instead of being refused in words.

## What the prompt asks for

- A fractional head count is rejected or safely rounded, never invented or destroyed, with the whole-head rule stated.
- A delivery above the herd is blocked and the maximum head is shown.
- Removed value plus remaining value equals the starting value for every accepted delivery.
- A blacklisted buyer is refused before any reputation multiplier or quote is computed.
- All standing reads use the single standing accessor with a neutral compliance weight; a caller field never decides standing.
- A rejection leaves the herd, the ledger and the dialog exactly as they were; the form keeps its values.
- The refusal carries a specific code in plain language and the next valid action.
- Herd card: head count, average value per head, total value, pen note; delivery dialog: stepper plus removed/remaining/starting line; buyer card: standing, blacklist banner, recent purchases; refusal card; ledger receipt with named accounts; session integrity chip; empty state.
- Pre-commit preview of head removed, value removed, value remaining and buyer eligibility, with the price labelled an estimate until standing passes.
- In-dialog receipt after settlement or refusal, kept until dismissed, with Retry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Whole-head integer stepper | partial | yes | no | `action-fields.ts:811-813` declares `head` integer, min 1; `action-inputs.tsx:509-518` clamps and rounds; the control is one required field in the generic form (`action-dialog.tsx:576-590`) |
| Head bounded to the herd | yes | yes | no | `action-catalog.ts:2555-2562` errors with "This herd has N head." when `head` exceeds the selected herd |
| Fractional input refused in words | partial | partial | no | `action-inputs.tsx:574-580` rounds on blur with no message; nothing says "you cannot deliver half an animal" |
| Conservation line (removed + remaining = starting) | no | no | no | `integrity-plan.ts:778-806` reads `headCount`/`remainingHead` from a witness; `integrity-desk.tsx:1105-1150` renders head only and states the starting value is not published |
| Herd value after the attempt | no | no | no | `observe.ts:1418-1438` `HerdObservation` carries head but no `valueCents`; the herd board shows head only (`animals-desk.tsx:2960-2980`) |
| Buyer standing and blacklist before a quote | partial | yes | no | `buyer-card.tsx:24-31,105-116`; `market-desk.tsx:995-1005`; `sell-livestock` has no buyer input (`action-catalog.ts:509-518`) |
| Refusal before the multiplier | yes | yes | no | engine reads standing from state (`registry-livestock.ts:2804-2815`); the sale form never shows a multiplier |
| Typed refusal, code in words | yes | yes | partial | `outcome-banner.tsx:430-520` headline, sentence and raw code; `language.ts:23-40` explains the livestock codes |
| Zero state change after refusal | yes | yes | partial | `outcome-banner.tsx:331-348` renders state `before = after`; `integrity-plan.ts:398-426` classifies the witness |
| Retry keeps the form values | partial | yes | no | `action-dialog.tsx:449-455` "Do another" resets the stage and touched set but the choice values persist in the parent |
| Ledger receipt with named accounts | partial | yes | no | `action-dialog.tsx:883-980` `ReceiptStage` money lines; `action-dialog.tsx:1010-1080` `SettlementDetails` |
| Buyer card grouped by standing, reasons written | partial | no | no | `buyer-card.tsx:119-164` one card per buyer; `buyerSuspension` names list vs band; no grouping |
| Session integrity chip | yes | yes | no | `outcome-banner.tsx:331-348` "before = after"; the Integrity desk repeats it per probe (`integrity-desk.tsx:1080-1095`) |
| Empty delivery state | no | no | no | the journal has no delivery ledger; the Animals desk has no "No deliveries today" card |

Legend: yes = the surface exists and reads the engine value; partial = reachable but buried, incomplete or only after the fact; no = absent from that surface.

## Gaps

- **No delivery dialog.** `Sell livestock` is a generic `ActionDialog` with a herd target and a `head` field (`action-catalog.ts:509-518`); there is no stepper card, no per-head value, no preview line beside the count.
- **No conservation.** The sale result publishes `head`, `netHeadRemoved`, `herdValueRemovedCents` and `netRevenueCents` (`registry-livestock.ts:3035-3070`), but never the starting or remaining herd value, and the observation has no herd value to subtract from (`observe.ts:1418-1438`). `ConservationCard` therefore shows head only and says so (`integrity-desk.tsx:1121-1150`).
- **Buyers are off the sale path.** The blacklist lives on the Market desk (`market-desk.tsx:995-1005`) and the Neighbours desk buyer card (`buyer-card.tsx:119-164`), so a player cannot deliberately pick the blacklisted buyer and be refused - the prompt's central scene is unreachable in Guided Farm.
- **Silent rounding.** Pasting `2.5` leaves the field at 2.5 until blur, then it becomes 3 with no sentence (`action-inputs.tsx:574-580`), which violates "never hide a rounding decision".
- **Disabled Confirm is quiet.** `ready` is a boolean (`action-dialog.tsx:181-186`) and the only explanation is the error list below the form (`action-dialog.tsx:800-830`); the first failing rule is not named on the button.
- **No pen-capacity note** on the herd card when a herd is split across pens; housing is a separate gauge (`animals-desk.tsx:2900-2960`).
- **No average value per head** anywhere for a herd; the cull quote on the Sell tab is a per-quote record, not a herd value (`animals-desk.tsx:2008-2021`).

## Proposed UX

- **Delivery card inside the sale dialog** (the `sell-livestock` `ActionDialog`): a header with the herd name, species and `N head`, then a stepper `[-] 3 head [+]` bounded 1..N, with `unit: 'head'` and the integer rule in one line under it.
- **Conservation strip** directly under the stepper: `removed 3 head + remaining 17 head = 20 head` and, when the engine publishes value, `$2,400 + $13,600 = $16,000`. When value is not published, show `Herd value: not published` with the reason, never a UI estimate (`UX_LENS` honesty rule).
- **Buyer step before confirm**: a compact list of buyers grouped Eligible / Barred, each row with the standing band, the multiplier on eligible rows only, and a barred row disabled with its reason and no quote. The current buyer is pinned.
- **Refusal card**: the code in words, the rule in one sentence, the herd and buyer named, and one button for the enabling action, reusing the remedy mechanism in `sale-gate-banner.tsx:76-87`.
- **Retry** returns to the form with every value intact and the refusal kept in the receipt until dismissed.
- Primary flow: notice the herd head and buyer badge -> open Sell -> set head -> read the conservation strip -> pick a buyer -> Review -> Confirm -> receipt with the posting and the new herd line, or refusal with Retry.

## Data and server needs

- Publish `herd.valueCents` in `HerdObservation` (`observe.ts:1418-1438`) and pass it through the herd desk view, so the herd card and the delivery card share one number.
- Return `valueRemainingCents` (and ideally `startingValueCents`) in the live sale result beside `herdValueRemovedCents` (`registry-livestock.ts:3035-3070`), or add a dry-run preview that returns the four conservation figures.
- Expose the counterparty standing list, with `blacklisted` and `blacklistCause`, on the action view for livestock sales instead of only in `sales.buyerStanding` (`desk-views.ts`).
- Keep the cull quote and multiplier engine-owned: the UI reads them, it never recomputes them.

## Accessibility

- Keyboard path herd picker -> stepper -> buyer list -> Review -> receipt; the `[-]`/`[+]` buttons are already 40 px on touch (`action-inputs.tsx:536-570`) and must stay at least 44 px at 360 px.
- A refused delivery returns focus to the stepper, not the dialog top, and announces the refusal in a polite live region (`outcome-banner.tsx` uses `role="status"` for held outcomes).
- Head counts always carry the unit `head`; money always carries the currency label (`money` from `lib/format`); the three conservation values align in one column at 360 px with tabular figures.
- Blacklist is icon plus text plus colour (`buyerSuspension`), never a red row alone; the badge's accessible name includes the reason.
- Reduced motion: the conservation line simply appears with final numbers; no shake on refusal.

## Player mental model and learnability

- **Prerequisites:** a herd is a countable group of whole animals with a value, and a buyer can refuse to trade.
- **Likely misconception:** that a fraction of an animal can be sold for a fraction of the value, or that switching buyer resets a check.
- **First success:** a fractional attempt refused in words, then a whole-head sale whose conservation strip balances.
- **Teaching order:** whole head -> conservation strip -> buyer standing -> blacklist -> retry without losing the form.
- **Safe practice:** one herd in practice mode; a refused delivery costs nothing and keeps the form.

## Usability risks

- **A fractional value slips through the stepper** - prevention: integer field with the visible `head` unit and the rule in words; recovery: the refusal snaps the count to the nearest valid number and says so.
- **A blacklist refusal reads as a bug** - prevention: the barred buyer row states the reason and the alternative buyers; recovery: the refusal card names the standing cause.
- **A half-applied change survives an error** - prevention: the `before = after` witness in the receipt; recovery: reopen the receipt from the journal.
- **Trust risk: value is minted when a delivery splits** - prevention: the conservation strip always shows the engine's removed and remaining figures; recovery: the ledger receipt reconciles the two sides.
- **A disabled Confirm hides the failing check** - prevention: the button names the first failing rule (head above herd, buyer blacklisted, posting unbalanced); recovery: the fix control sits beside it.

## Emotional experience and pacing

- **Before:** optimism - this delivery looks easy.
- **During:** friction as the stepper refuses and the buyer list says no, with the reason visible each time.
- **After:** fairness - the herd is intact and the reason is clear.
- **Peak and ending:** the peak is the conservation strip balancing on a first honest delivery; the ending is a clean ledger. Remove the suspicion that the farm quietly took an animal.

## Juice and feedback moments

- **Conservation strip balances** (level 2): removed and remaining lock to the starting value, the equals sign settling last; reduced motion: final numbers; sound: none.
- **Delivery settles** (level 2): the herd head badge steps down and the receipt rows post in order; reduced motion: final rows; sound: a soft truck tick, opt-in.
- **Held exploit: a fractional delivery mints value** (level 3): a static "Finding: value was not conserved" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should buyers be named individuals or one aggregate market with a standing score - and does the livestock sale need a buyer choice at all, or is the auction the buyer?
- Should a blacklist be permanent or recoverable through later good sales, and does the buyer card need a history to make that legible?
- Is the conservation math always visible, or revealed on demand once the player has seen it balance once?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or receipt and can be inspected.
- [ ] A fractional head count is refused or rounded with a sentence, never silently.
- [ ] Removed value plus remaining value equals the starting value for every accepted delivery, or the starting value is honestly marked unavailable.
- [ ] A blacklisted buyer is refused before any multiplier or quote, and the reason is visible.
- [ ] A rejection leaves the session usable with no half-applied mutation (`before = after`).
- [ ] The refusal carries a specific, non-destructive code in words and a next valid action.
- [ ] The dialog shows no raw tool name, JSON or herd id in place of a name; the herd and buyer are named.
- [ ] The head count is an integer field with the unit `head`, bounded to the herd, and every money value has a currency label.
- [ ] A refusal ends in an in-dialog receipt that keeps the form values and offers Retry.
- [ ] At 360 px the delivery card has no horizontal overflow, and axe reports no serious or critical violations with the refusal open.

## Core dependencies (out of scope)

- Head and value removal, including the conservation rule, is engine behaviour at the handler boundary (`removeHeadAndValue` in `livestock-value.ts`).
- Buyer standing and the reputation price multiplier are engine authority; the UI only reads them.
- Ledger balance and state invariants are engine checks; the UI can only show their verdict.
- The tool-code taxonomy for rejections is engine-owned.
- Publishing a herd's starting value is an observation change; until then the conservation line is head-only.
