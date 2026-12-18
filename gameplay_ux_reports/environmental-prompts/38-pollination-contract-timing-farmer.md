# Pollination contract timing farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/38-pollination-contract-timing-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and only as read-only facts. The Apiary desk's Pollination tab prints per-colony overlap days, delivery basis and settlement risk, and keeps an honest "weather risk unavailable" state (`src/_astro/src/components/game/apiary-desk.tsx:660-733`); the projection also exposes an apiary channel with no invented NPC supply pressure (`src/_astro/src/game/apiary-plan.ts:584-624`). But there is no offer inbox, no two-timeline overlap card from growing-degree days, no hive-assignment meter, no accept dialog with a booking-fee floor, and no settlement ticket with projected-vs-actual bloom. The `ContractBook` component is for grain forward/basis/HTA contracts (`src/_astro/src/components/game/contract-book.tsx:123-260`), not pollination agreements. The player can see that a colony overlaps a bloom; they cannot judge or sign an offer.

## What the prompt asks for

- Offer inbox: rental window, required hives, fee and booking fee, with an alignment badge (likely overlap / uncertain / likely miss), capped and searchable.
- Contract detail with rental window and projected bloom range from growing-degree days on one axis, overlap shaded and labeled estimate.
- Accept dialog: assigned vs required hives as a bounded meter, disabled with the visible gap ("3 of 5 hives"), showing relocation stress and the booking-fee floor before commit.
- Hive assignment picker grouped Available / On another contract / Too weak, each disabled group with a reason; no default on another contract.
- Settlement ticket: full fee on overlap, booking fee otherwise, with the reason line and projected vs actual bloom in a receipt stage.
- Journal alerts when an offer arrives, projection shifts and the contract settles.
- Season ledger reconciling contracts by outcome and amount paid.
- Honest unavailable state when a bloom projection is not published.
- Accessible 360 px stacked timelines, keyboard list, Escape and focus return, live-region settlement, 44 px targets.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-colony overlap and delivery basis | yes | partial | partial | Overlap days, delivery basis and settlement risk rows (`src/_astro/src/components/game/apiary-desk.tsx:686-708`; `src/_astro/src/game/apiary-plan.ts:517-543`) |
| Contract records listed | partial | partial | no | Flat list filtered by regex on kind/id, no terms (`apiary-desk.tsx:671-674`, `:713-729`) |
| Offer inbox with fee/window/requirement | no | partial | no | No offer concept; `inspect_contracts` is an engine tool, not a UI (`src/_astro/src/components/game/contract-book.tsx:123-260` is grain) |
| Two-timeline projection | no | no | no | No bloom range or GDD projection in the frontend (`apiary-desk.tsx:438-568`) |
| Alignment badge / estimate label | no | no | no | Settlement risk raw string, no estimate label (`apiary-desk.tsx:696-705`) |
| Hive assignment meter + disabled gap | no | partial | no | No assignment UI; generic action buttons (`apiary-desk.tsx:274-313`) |
| Accept dialog with booking-fee floor | no | partial | no | Generic action dialog, no fee floor (`src/_astro/src/components/game/action-dialog.tsx:172-219`) |
| Settlement ticket / receipt stage | no | partial | partial | Grain settlement receipts only (`src/_astro/src/components/game/market-depth.tsx:856-925`) |
| Projection unavailable honesty | yes | partial | no | "No pollination overlap is published" and weather risk unavailable (`apiary-desk.tsx:681-684`) |
| No invented supply pressure | yes | partial | partial | Explicit "No modelled supply pressure" readout (`src/_astro/src/game/apiary-plan.ts:558-559`, `:621`) |
| Season ledger | no | no | no | Recap has no pollination block (`src/_astro/src/game/season-recap.ts:1001-1035`) |
| No raw ids as labels | no | partial | no | Contract and colony ids printed verbatim (`apiary-desk.tsx:721-723`, `:689`) |

## Gaps

- **No offer surface.** The Contracts card is a regex-filtered record list with a generic QuickActions row (`apiary-desk.tsx:713-729`); no window, fee or requirement.
- **No projection timeline.** Bloom windows exist on the Bloom tab (`apiary-desk.tsx:487-498`) but are never compared to a rental window on a shared axis.
- **No acceptance flow.** `inspect_contracts` and `accept_contract` exist in the engine tool layer (`src/farmbench/tools/livestock/apiary.ts`) but are not wired into a guided dialog.
- **No hive assignment.** The projection has no "assigned vs required" value; hives are only sorted by need/honey (`apiary-desk.tsx:374-383`).
- **No settlement ticket.** Grain receipts show net and lot id, not fee/pollination factor/booking-fee lines (`market-depth.tsx:877-909`).
- **No cancellation/late-copy surface.** `POLLINATION_CONTRACT_CANCELLED` exists in `language.ts:425` but no contract card presents it.
- **AI trace has no apiary domain.** Contract calls fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).
- **Raw ids printed.** Contract and colony ids are monospace labels (`apiary-desk.tsx:689`, `:721-723`).

## Proposed UX

- **Contract offers inbox** on the Apiary desk: cards sorted by closing date, each with field/crop, rental window, fee, booking fee, hives required and an alignment badge pairing its word with the estimate range. Cap at eight per page with a field/crop search.
- **Contract detail card.** Two timelines — rental window and projected bloom range — on the same day axis, overlap shaded and labeled "estimate from growing-degree days", with a text description ("likely overlap days 112–118"). At 360 px the timelines stack vertically on the same day scale.
- **Hive assignment panel.** Rows with strength, distance and current contract, grouped Available / On another contract / Too weak; disabled groups keep their reason. A requirement meter shows assigned of required, and Accept stays disabled with "3 of 5 hives assigned" beside it. An "assign best hives" helper proposes a set with reasoning and every pick overrideable.
- **Accept dialog.** Reuse the **action dialog**: repeat the rental window, overlap range, fee with booking-fee floor and relocation stress; Escape cancels before commit, focus returns to the offer card.
- **Settlement receipt stage.** Open on the contract card (not a toast): full fee or booking fee, the reason line ("bloom ended before the rental began"), and projected vs actual bloom, announced as a live region.
- **Journal + season ledger.** Alerts for offer arrival, projection shift and settlement; ledger of contracts by window, bloom outcome and amount paid.
- **Empty state.** "No offers right now. Offers appear around the bloom season."

## Data and server needs

- Typed apiary/contract projection (desk slices are `unknown` at the wire, `src/_elysia/app/src/protocol.ts:2742`) with offer window, required hives, fee and booking-fee share, closing date and alignment.
- Growing-degree bloom projection as a range with estimate label; the UI must not compute its own.
- Hive assignment state: strength, distance, current contract, groups and disabled reasons; relocation stress and arrival day.
- Settlement outcome with fee type, reason and projected vs actual bloom.
- Redaction: counterparty/field ids stay behind the desk; show field and crop names.

## Accessibility

- Two timelines use labels, patterns and distinct line styles, not color alone; overlap described in words.
- Dates as day numbers with month names; money currency and tabular figures; booking fee labeled as a share.
- Reduced motion: timelines render complete, never animate.
- Keyboard: offers a list, detail reads in order, Accept one confirm; Escape before commit, focus return, live-region settlement.
- 360 px: timelines stack with no horizontal overflow, overlap label text matches visible description; axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** crops flower for a window, bees pollinate while flowers are open, contracts pay for hives during a rental.
- **Likely misconception:** the rental window is the bloom window. The two-timeline card corrects it.
- **First success:** accepting a likely-overlap contract and seeing the full fee settle.
- **Teaching order:** offer → rental window → bloom projection → overlap → hive requirement → settlement → booking fee.
- **Safe practice:** Practice mode; inspect before accepting, booking fee shown up front.

## Usability risks

- **Projection read as a date** - prevention: always a range with "estimate" and GDD basis; recovery: settlement shows projected vs actual.
- **Signing short of hives** - prevention: accept dialog shows assigned/required and gap; recovery: assign before window ends.
- **Relocation stress unnoticed** - prevention: preview shows stress and arrival day; recovery: card tracks recovery.
- **Booking fee a surprise** - prevention: on offer card and settlement preview.
- **Uncertain overlap dressed as certain** - prevention: badge pairs word with range and estimate label.
- **Accept disabled with no reason** - prevention: "3 of 5 hives assigned" beside the button.

## Emotional experience and pacing

- **Before:** the small thrill of an offer.
- **During:** careful comparison, a little math, a decision.
- **After:** satisfaction when overlap pays; a clean lesson when it does not.
- **Peak and ending:** full-fee settlement; the season ledger. Remove the feeling of an invisible clock.

## Juice and feedback moments

- **Offer arrives** (level 1): inbox card slides in with a stamp; reduced motion: appears in place; sound: none.
- **Contract signed** (level 2): timelines lock together, seal chip lands; reduced motion: static seal; sound: paper, opt-in.
- **Settlement** (level 3, milestone): ticket lines settle to final net; reduced motion: final numbers; sound: soft register, opt-in.

## Open questions

- Show GDD projection to new players or reveal after a wrong contract?
- How long should an offer stay open?
- Should a booking-fee settlement be preventable with a warning, and how loud?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each offer shows window, requirement, fee and booking fee.
- [ ] Detail draws rental window and bloom range together with overlap.
- [ ] Bloom projections are ranges labelled estimates.
- [ ] Accepting assigns hives and previews relocation.
- [ ] Settlement pays full fee on overlap, booking fee otherwise, with reason.
- [ ] Accept dialog shows the deal before commit and settlement ends in a receipt.
- [ ] 360 px, no overflow, axe clean; test names shortfall block and booking-fee reason.

## Core dependencies (out of scope)

- Offer generation, contract tracking, flowering stage at settlement and booking-fee share are engine-owned.
- The growing-degree bloom projection comes from the phenology model; the UI displays the range and never computes its own.
- Free hive relocation on acceptance is engine behavior; the UI can only surface it.
