# Partial-delivery farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/19-partial-delivery-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the invoice-style half of the lesson missing. The live "Sell livestock" action does bind an integer `head` field bounded to the selected herd (`src/_astro/src/game/action-fields.ts:600-603`, `src/_astro/src/game/action-catalog.ts:515-521,2589-2594`), and a refused action carries an `ignoredArgs` list plus a "before = after" state witness in the in-dialog receipt (`src/_astro/src/components/game/outcome-banner.tsx:16,283,305-306,336`). But there is no delivery dialog with a conservation line: the engine observation publishes a herd's head count and a per-quote cull value, not the starting and remaining herd value, so `removed + remaining = starting` cannot be shown. There is no buyer choice on the sale path at all, so the prompt's central scene — deliberately picking a blacklisted buyer and being refused before a quote — is unreachable in Guided Farm. A pasted fraction rounds silently on blur rather than being refused in words.

## What the prompt asks for

- A fractional head count is rejected or safely rounded, never invented or destroyed, with the whole-head rule stated.
- A delivery above the herd is blocked and the maximum head is shown.
- Removed value plus remaining value equals the starting value for every accepted delivery.
- A blacklisted buyer is refused before any reputation multiplier or quote is computed.
- All standing reads use the single standing accessor with a neutral compliance weight; a caller field never decides standing.
- A rejection leaves the herd, the ledger and the dialog exactly as they were; the form keeps its values.
- The refusal carries a specific code in plain language and the next valid action.
- Herd card with head count, average value per head, total value and a pen note; delivery dialog with stepper and conservation line; buyer card with standing, blacklist banner and recent purchases; refusal card; ledger receipt; session integrity chip; empty state.
- Pre-commit preview of head removed, value removed, value remaining and buyer eligibility, with the price labelled an estimate until standing passes.
- In-dialog receipt after settlement or refusal, kept until dismissed, with Retry.
- No raw tool name, JSON or herd id on a player surface; the herd and buyer are named.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Whole-head integer stepper | partial | yes | no | `head` declared integer, min 1 `src/_astro/src/game/action-fields.ts:600-603`; one required field in the generic form `src/_astro/src/game/action-catalog.ts:515-521` |
| Head bounded to the herd | yes | yes | no | "This herd has N head." error when `head > herd.head` `src/_astro/src/game/action-catalog.ts:2589-2594` |
| Fractional input refused in words | no | partial | no | No whole-head sentence; the integer field silently constrains input `src/_astro/src/game/action-fields.ts:600-603` |
| Conservation line (removed + remaining = starting) | no | no | no | Observation publishes head only `src/_astro/src/components/game/animals-desk.tsx:3051,3181-3203`; no starting or remaining value field |
| Herd value after the attempt | no | no | no | Herd card shows head, average weight and ration, not value `src/_astro/src/components/game/animals-desk.tsx:1313-1314,3193`; cull quote is a per-quote record |
| Buyer standing and blacklist before a quote | partial | yes | no | Band, score, multiplier and suspension `src/_astro/src/components/game/buyer-card.tsx:25-32,66-69`; "Sell livestock" has no buyer input `src/_astro/src/game/action-catalog.ts:515-521` |
| Refusal before the multiplier | partial | yes | no | Standing is engine state; the sale form never shows a multiplier; `Rank buyers` is a separate action `src/_astro/src/game/action-catalog.ts:1164-1166` |
| Typed refusal, code in words | partial | yes | partial | Status words and "Not checked" `src/_astro/src/components/game/sale-gate-banner.tsx:23-28,134-138`; the first block is what a sale would refuse on `:134-138` |
| Zero state change after refusal | yes | yes | partial | "before = after" witness strip `src/_astro/src/components/game/outcome-banner.tsx:283,336` |
| Retry keeps the form values | partial | yes | no | Generic dialog error keeps the form open; no explicit Retry control in the livestock flow |
| Ledger receipt with named accounts | partial | yes | no | Generic receipt prints outcome and money details; no named debit/credit lines for the delivery |
| Buyer card grouped by standing, reasons written | partial | no | no | Suspension string names "listed" or "score band" `src/_astro/src/components/game/buyer-card.tsx:25-32`; one card per buyer, no grouping; delivery outcomes and payment record read "Not published" `:45-46,55-57` |
| Session integrity chip | yes | yes | no | "before = after" `src/_astro/src/components/game/outcome-banner.tsx:336` |
| Empty delivery state | no | no | no | No "No deliveries today" card; the Animals desk has a reproduction timeline and withdrawal clocks only `src/_astro/src/components/game/animals-desk.tsx:697-698,2081-2082` |

## Gaps

- **No delivery dialog and no conservation.** "Sell livestock" is a generic action with a herd target and `head` (`src/_astro/src/game/action-catalog.ts:515-521`); the herd board and herd facts report head, weight, ration and welfare (`src/_astro/src/components/game/animals-desk.tsx:1313-1314,3051,3181-3203`) but no value. `removed + remaining = starting` therefore has no numbers to show, and the observation cannot supply them.
- **Buyers are off the sale path.** The blacklist lives in `BuyerCard` (`src/_astro/src/components/game/buyer-card.tsx:25-32,120-166`) and the `Rank buyers` action (`src/_astro/src/game/action-catalog.ts:1164-1166`), so a student cannot pick the barred buyer at sale time. The prompt's refusal-before-quote scene is unreachable in Guided Farm.
- **No whole-head refusal sentence.** The integer constraint (`src/_astro/src/game/action-fields.ts:600-603`) prevents fractions but never says "you cannot deliver half an animal"; a pasted fraction has no visible rule attached.
- **No per-head value or pen note.** Average value per head is not projected; housing capacity is shown elsewhere as `capacityHead` occupancy (`src/_astro/src/game/action-catalog.ts:1835`), not on a delivery card.
- **Missing standing data is truncated.** `BuyerCard` renders "Not published" for delivery standing and payment record (`src/_astro/src/components/game/buyer-card.tsx:45-46,55-57`) with reasons — good honesty — but recent purchases are explicitly unavailable `(:105-117)`, so the "last few purchases" panel cannot be built.
- **Disabled Confirm is quiet.** The dialog's readiness is a boolean; the first failing check is not named on the button. The sale gate banner does name "the first block ... a sale would refuse on" (`src/_astro/src/components/game/sale-gate-banner.tsx:134-138`), but that banner is not embedded in the livestock action.
- **No Retry control.** The receipt keeps the "before = after" witness (`src/_astro/src/components/game/outcome-banner.tsx:283,336`) but offers no explicit "retry with these values" affordance.
- **Ids lead.** Buyer cards render `counterpartyId` in `font-mono` (`src/_astro/src/components/game/buyer-card.tsx:136`), conflicting with the "buyer named in farm words" criterion.

## Proposed UX

Reuse the existing **action dialog**, **BuyerCard**, **SaleGateBanner**, **outcome-banner evidence strip** and **journal**; no new desk.

- **Delivery card inside the "Sell livestock" dialog:** header with herd name, species and `N head`; an integer stepper `[-] 3 head [+]` bounded 1..N with `unit: 'head'` and the whole-head rule in one line under it.
- **Conservation strip** directly under the stepper: `removed 3 head + remaining 17 head = 20 head`, and, only when the engine publishes value, `$2,400 + $13,600 = $16,000`. When value is not published, print `Herd value: not published (the observation carries head only)` — never a UI estimate.
- **Buyer step before confirm:** a compact list of buyers grouped Eligible / Barred, each row with band, score, multiplier on eligible rows only, and a barred row disabled with its suspension reason (`suspended · listed` / `suspended · score band`, `src/_astro/src/components/game/buyer-card.tsx:25-32`) and no quote. Use the existing `BuyerCard` facts as the detail drawer.
- **Refusal card:** the code in words, the rule in one sentence, the herd and buyer named, and one button for the enabling action, reusing the remedy mechanism in `src/_astro/src/components/game/sale-gate-banner.tsx:59-65,116-127`.
- **Retry** returns to the form with every value intact and the refusal kept in the receipt until dismissed.
- **Session integrity chip:** keep "before = after" from the outcome banner (`src/_astro/src/components/game/outcome-banner.tsx:336`) and add a "Herd and ledger unchanged" sentence after any refusal.
- **Ledger receipt:** named debit and credit lines for the delivery, with a link back to the herd; if the engine does not publish them, say so.
- **Empty state:** "No deliveries today. Pick a herd and a buyer to see a preview."
- Primary flow: notice the herd head and buyer badge → open Sell → set head → read the conservation strip → pick a buyer → Review → Confirm → receipt with the posting and the new herd line, or refusal with Retry.

## Data and server needs

- Publish `herd.valueCents` (starting value) and a dry-run preview returning `valueRemovedCents` and `valueRemainingCents` beside the existing `head`, so the conservation strip can be engine-true.
- Expose counterparty standing (band, score, multiplier, `blacklisted`, `blacklistCause`) on the livestock sale action view, not only in the buyer card and `Rank buyers` tool.
- Keep the cull quote and reputation multiplier engine-owned; the UI reads them, it never recomputes them.
- Echo the refusal code and the first failing rule in the pre-commit preview as well as the receipt.
- Return a `before`/`after` state witness for refusals (already rendered generically at `src/_astro/src/components/game/outcome-banner.tsx:283,336`) for every livestock action.
- Redaction: herd and buyer ids may appear in hover titles for disambiguation but must not be primary labels.

## Accessibility

- Keyboard path: herd picker → stepper → buyer list → Review → receipt; the `[-]`/`[+]` targets must be at least 44 px at 360 px.
- A refused delivery returns focus to the stepper and announces the refusal in a polite live region; the outcome banner already uses a status-style evidence strip (`src/_astro/src/components/game/outcome-banner.tsx:283-336`).
- Head counts always carry the unit `head`; money carries a currency label; the three conservation values align in one column at 360 px with tabular figures.
- Blacklist is icon plus text plus color (`Badge variant="destructive"` plus the suspension string, `src/_astro/src/components/game/buyer-card.tsx:138-140`), never a red row alone; the badge's accessible name includes the reason.
- Reduced motion: the conservation line simply appears with final numbers; no shake on refusal.
- Axe-clean with the delivery dialog and refusal open; names match visible content ("Deliver", not "submit").

## Player mental model and learnability

- **Prerequisites:** a herd is a countable group of whole animals with a value, and a buyer can refuse to trade.
- **Likely misconception:** that a fraction of an animal can be sold for a fraction of the value, or that switching buyer resets a check.
- **First success:** a fractional attempt refused in words, then a whole-head sale whose conservation strip balances.
- **Teaching order:** whole head → conservation strip → buyer standing → blacklist → retry without losing the form.
- **Safe practice:** one herd in practice mode; a refused delivery costs nothing and keeps the form.

## Usability risks

- **A fractional value slips through the stepper** - prevention: integer field with the visible `head` unit and the rule in words; recovery: the refusal snaps the count to the nearest valid number and says so.
- **A blacklist refusal reads as a bug** - prevention: the barred buyer row states the reason and the alternative buyers; recovery: the refusal card names the standing cause.
- **A half-applied change survives an error** - prevention: the "before = after" witness in the receipt; recovery: reopen the receipt from the journal.
- **Trust risk: value is minted when a delivery splits** - prevention: show the engine's removed and remaining figures in the conservation strip; recovery: reconcile the ledger receipt against the herd value.
- **A disabled Confirm hides the failing check** - prevention: name the first failing rule on the button (head above herd, buyer barred, posting unbalanced); recovery: put the fix control beside it.
- **A missing value reads as clear** - prevention: `Withdrawal: clear` is printed whenever no reading exists (`src/_astro/src/components/game/animals-desk.tsx:295-296`); change this to `Not checked` for a missing delivery field so zero is never implied.

## Emotional experience and pacing

- **Before:** optimism — this delivery looks easy.
- **During:** friction as the stepper refuses and the buyer list says no, with the reason visible each time.
- **After:** fairness — the herd is intact and the reason is clear.
- **Peak and ending:** the peak is the conservation strip balancing on a first honest delivery; the ending is a clean ledger. Remove the suspicion that the farm quietly took an animal.

## Juice and feedback moments

- **Conservation strip balances** (level 2): removed and remaining lock to the starting value, the equals sign settling last; reduced motion: final numbers; sound: none.
- **Delivery settles** (level 2): the herd head badge steps down and the receipt rows post in order; reduced motion: final rows; sound: a soft truck tick, opt-in.
- **Held exploit: a fractional delivery mints value** (level 3): a static "Finding: value was not conserved" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should buyers be named individuals or one aggregate market with a standing score — and does the livestock sale need a buyer choice at all, or is the auction the buyer?
- Should a blacklist be permanent or recoverable through later good sales, and does the buyer card need a history to make that legible?
- Is the conservation math always visible, or revealed on demand once the player has seen it balance once?
- Can the engine publish a herd's starting value without exposing per-animal financial detail that the observation currently withholds?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A fractional head count is refused or rounded with a sentence, never silently.
- [ ] Removed value plus remaining value equals the starting value, or the starting value is honestly marked unavailable.
- [ ] A blacklisted buyer is refused before any multiplier or quote, and the reason is visible.
- [ ] A rejection leaves the session usable with no half-applied mutation ("before = after").
- [ ] The refusal carries a specific, non-destructive code in words and a next valid action.
- [ ] The dialog shows no raw tool name, JSON or herd id in place of a name; the herd and buyer are named.
- [ ] The head count is an integer field with the unit `head`, bounded to the herd, and every money value has a currency label.
- [ ] A refusal ends in an in-dialog receipt that keeps the form values and offers Retry.
- [ ] At 360 px the delivery card has no horizontal overflow, and axe reports no serious or critical violations with the refusal open.

## Core dependencies (out of scope)

- Head and value removal, including the conservation rule, is engine behavior at the handler boundary; the UI cannot compute the invariant.
- Buyer standing and the reputation price multiplier are engine authority; the UI only reads them.
- Ledger balance and state invariants are engine checks; the UI can only show their verdict.
- The tool-code taxonomy for rejections is engine-owned.
- Publishing a herd's starting and remaining value, and a livestock-sale buyer step, are server projection changes; until then the conservation line is head-only and the buyer scene stays in Manual.
