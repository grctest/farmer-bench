# Dairy-cull and replacement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine publishes a `culls` slice with a state-derived class, months-late, reason and a read quote per head (`src/farmbench/engine/observe-views.ts:1554-1587`), and the catalog has the verbs a turnover loop needs: buy, cull, auction and send-to-processing (`src/_astro/src/game/action-catalog.ts:385-389`, `:1192-1224`). The Market desk shows Culls and Auctions as raw `EngineSlice`s (`src/_astro/src/components/game/market-desk.tsx:1329-1338`) and the Animals desk renders an ordered sale gate (`src/_astro/src/game/herd-plan.ts:855-880`). But there is no roster table with empty stalls and cull-score chips, no cull card separating quote from outlet net, no replacement sheet with age/weight/price basis, no arrival checklist with standstill/quarantine/certificate rows, no outlet comparison with commission/spread/slots/receivable, and no season turnover budget. The heifer-versus-milker pricing mismatch (DC-01) is not surfaced anywhere.

## What the prompt asks for

- **Roster:** age, production, condition, SCC, cull class and value, empty stalls, replacement due, processing-slot capacity.
- **Cull signals honestly:** state-derived class and value; a player label can only worsen a quote, never improve it.
- **Source replacements:** buy or rear heifers with honest age, weight and performance baselines within housing caps and cash.
- **Arrival discipline:** purchase movements, six-day arrival standstill, quarantine, withdrawal and certificate before resale/processing.
- **Best outlet:** live sale, auction or processor delivery with commission, bid spread, slot capacity and receivable visible.
- **Turnover vs production:** replacement rate and target as real decisions against lost milk and empty-stall days.
- **Compare:** disciplined, overholding, overpaying and gate-blocked turnover by milk, cull receipts, replacement cost, receivables, cash and NAV.
- **Deal on one screen:** quote, outlet net, replacement price, stall change, standstill and certificate gates; Back keeps herd and outlet.
- **Receipt:** seal, head, outlet, gross, each deduction, net/price and stall count after.
- **No invented money:** a missing quote reads "quote not published", never $0.00; DC-01 price basis must be flagged.
- **Bounded head:** whole number 1 to herd head, default flagged head, quote total updating.
- **Accessibility:** keyboard focusable roster cells, no colour-only status, tabular money, 360 px cards, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cull/buy/auction/process verbs | yes | yes | partial | `action-catalog.ts:385-389`, `:1192-1224` |
| State-derived cull class and read quote | partial | partial | partial | `culls` slice with `cullClass`, `readQuoteCentsPerHead` (`observe-views.ts:1554-1587`); raw at `market-desk.tsx:1334-1338` |
| Roster table with empty stalls and cull chips | no | partial | no | No roster component; herd cards in `animals-desk.tsx` show welfare/condition, not stalls |
| Cull quote separated from outlet net | no | partial | no | `action-catalog.ts:1217-1224` `cull` verb; no quote-vs-net view |
| Replacement sheet with age/weight/price basis | no | partial | no | `buy_livestock` at `action-catalog.ts:385-389`; tool-form overrides hide `lactationDay` for non-dairy (`lib/tool-form-overrides.ts:79-91`) |
| Arrival checklist (standstill/quarantine/certificate) | partial | partial | no | `standstillReadout` (`herd-plan.ts:1309-1319`) and gate rows (`:855-880`); no checklist card |
| Outlet comparison with commission/spread/slots/receivable | no | partial | partial | `manage_livestock action=auction` (`:1199-1208`); `send_to_processing` (`:1191-1197`); no comparison view |
| Receivable as "coming on day N" | partial | partial | no | `settlement-plan.ts:158-160` reads receivable records; `desk-views.ts:19-21` types `ReceivableView` |
| Sale gate parity across outlets | partial | partial | no | One ordered gate `herd-plan.ts:855-880`; not duplicated per outlet |
| DC-01 heifer-price mismatch flagged | no | no | no | No surface shows price basis or flags a lactating purchase charged as heifer |
| Missing quote "not published", never $0 | partial | partial | no | Pattern in `dairy-plan.ts:434-441`; not applied to cull |
| Season turnover budget | no | no | no | `season-recap.ts:210-213` has NAV/herd value only |
| In-dialog receipt | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) |
| Bounded head stepper | no | partial | no | `action-fields.ts:846-856` generic `head`, no max or default |

## Gaps

- **The quote is a raw engine slice.** `market-desk.tsx:1334-1338` prints `sales?.culls` via `EngineSlice`; `observe-views.ts:1575-1585` has the useful fields, but no player-facing cull card separates class, base and deductions or states that the caller cannot raise the quote.
- **No roster.** Nothing shows empty stalls, days-empty, replacement due or processing-slot capacity; the herd cards in `animals-desk.tsx` are production/animal reads, not a turnover roster.
- **No replacement sheet.** Buying is a generic verb (`action-catalog.ts:385-389`); `tool-form-overrides.ts:79-91` actively hides `lactationDay` for non-dairy purchases, so the age/lactation basis a player needs is not in the form.
- **No arrival checklist.** Standstill/quarantine data exists (`herd-plan.ts:1309-1319`, `:855-880`) but is not assembled into a per-herd checklist with release days and certificate state.
- **No outlet comparison.** Auction, processor and live sale are separate verbs (`action-catalog.ts:1191-1224`) with no side-by-side commission, spread, slots, receivable date or net.
- **DC-01 is invisible.** The prompt notes that `buyLivestock` accepts caller `lactating:true`/`lactationDay` at the heifer price; no current surface displays the charged basis or flags the mismatch.
- **No quote-vs-net trust separation.** A player can confuse the read quote with auction net; no column distinction exists.
- **No season comparison.** `season-recap.ts:210-213` has no turnover/replacement budget.

## Proposed UX

Reuse the Office dialog shell (`office-dialog.tsx:264-293`), the Market desk (`market-desk.tsx:810`), the action dialog/receipt (`action-dialog.tsx:1043-1112`), `herd-plan.ts` sale gate (`:855-880`) and `standstillReadout` (`:1309-1319`); add no new desk.

- **Roster table** on the Dairy tab: one row per herd/group with cull-score chip, empty stalls, days-to-dry-off and a primary action; sort by value or lateness; keyboard focusable cells. Source from the `culls` slice (`observe-views.ts:1554-1587`) plus a projected stall count.
- **Cull card:** quote with class, weight, price/head, base and deductions, plus a plain note "this quote comes from the animal's condition - a label cannot raise it". Head stepper 1 to herd head, default flagged head, total updating.
- **Replacement sheet:** available heifers with age, weight, price, housing requirement and a "what you get" line; a warning when a stall is empty and cash is short. Where DC-01 applies, show the actual price basis and flag "priced as heifer though lactating" rather than hiding it.
- **Arrival checklist:** standstill days left, quarantine, withdrawal and certificate, each with status and release day, sourced from `standstillReadout` (`herd-plan.ts:1309-1319`).
- **Outlets comparison:** auction, processor and live-sale columns with commission, spread, slots left and expected net; every column shows the same standstill/quarantine/withdrawal/certificate flags. A blocked outlet is disabled with its gate named; a full processor slot offers the next day and the auction alternative.
- **Review stage:** quote, chosen outlet net, replacement price, stall change, standstill and certificate gates together; Back keeps herd and outlet.
- **In-dialog receipt:** seal, head, outlet, gross, each deduction, net/price and stall count after, dismissed by the player.
- **Season summary:** disciplined, overholding, overpaying and gate-blocked buckets by milk, cull receipts, replacement cost, receivables, cash and NAV; extend `season-recap.ts:210-213`.
- **Empty state:** "The roster is full. When a cow is culled, replace her here to keep the barn milking."

## Data and server needs

- Project the `culls` slice with class, months-late, reason, read quote and a quote day onto `HerdView`; type it in `protocol.ts:1520-1522` instead of `unknown`.
- Publish stall capacity and empty-stall days per herd, and replacement candidates with age, weight, lactation and price basis (including the DC-01 charged basis).
- Publish per-outlet net estimates with commission, bid spread, slot capacity and receivable date; the existing `settlementEstimate` pattern in `market-desk.tsx:246-264` can be extended.
- Publish the same standstill/quarantine/withdrawal/certificate flags on every outlet row (`herd-plan.ts:855-880` holds the shared gate shape).
- Extend `PreviewResult.details` with quote, net, replacement price and stall change; `preview-details.ts:4-8` caps keys/depth and strips `seed`, so keep it compact.
- Keep cull value curves, default weight/price, auction fees/spread, processor capacity, housing caps, standstill rules and sale-gate authority engine-owned (`src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/market-system.ts`).
- DC-01 is an engine issue; the UI shows the price actually charged and flags the basis rather than hiding or correcting it.
- Redaction: no seed/model/operator token in previews; buyer/processor names are farm data and name-first.

## Accessibility

- Keyboard: roster cells focusable, sort/filter by keyboard, dialogs trap focus (`action-dialog.tsx:166`) and restore it; dirty Escape at `:262-271`.
- No colour-only status: cull class, standstill and withdrawal carry an icon and a word.
- Money in tabular figures with cents; head counts as integers.
- Quote and outlet comparison have text summaries.
- Reduced motion removes row transitions; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; standstill, receivable, commission and bid spread explained on first use.
- At 360 px the roster becomes one card per cow with no horizontal overflow and 44 px sort/outlet/stepper targets.
- Axe serious/critical clean; each column header and row's accessible name agrees with its visible value.

## Player mental model and learnability

- **Prerequisites:** a cow has a productive life and a cull value; a stall can stand empty; a replacement costs money and needs housing.
- **Likely misconception:** "A cull is just selling a cow." It is a value decision with an outlet choice, a gate and a stalemate with the replacement. The card shows quote, outlet net and stall impact together.
- **First success:** culling one low-value cow and filling her stall with a healthy replacement.
- **Teaching order:** roster and quote -> outlets -> purchase -> standstill -> rate decision.
- **Safe practice:** practice herd; a cull quote is free to read; the purchase is confirmed after preview; nothing is irreversible without a confirm.

## Usability risks

- **Cull made on a stale quote** - prevention: quote shows its day and refreshes before confirm; recovery: confirm re-reads the price.
- **Outlet net read as the quote** - prevention: quote and net per outlet are separate columns; recovery: comparison explains commissions.
- **Lactating purchase priced as a heifer (DC-01)** - prevention: sheet shows age, lactation and price basis; recovery: purchase line flags it and the journal records it.
- **Trust risk: a gate blocks one outlet but not another** - prevention: comparison shows identical flags on every outlet; recovery: blocked column links to the release day.
- **Missing cull quote reads as $0** - prevention: "quote not published", never $0.00 (`dairy-plan.ts:434-441` pattern); recovery: roster marks the cow not currently quotable.
- **Buy disabled with no visible reason** - prevention: replacement row names housing-full or cash-short on its face; recovery: empty-stall count and cash line link to the fix.

## Emotional experience and pacing

- **Before:** managerial calm, a roster to optimize.
- **During:** a small pang at the cull, a purposeful choice at the market, a check at the gate; decision surface at level 1 (`juice.ts:11-15`).
- **After:** satisfaction when the barn is full again; frustration when a gate blocks the sale.
- **Peak and ending:** the first clean cull-and-replace with no empty-stall days is the peak; the year-end roster value is the ending. Remove the feeling that a cull is a pure loss: show the stall refilled and the milk restored.

## Juice and feedback moments

- **Cull receipt posts** (level 2): roster row retires and stall counter drops once; reduced motion: static change; sound: a soft truck door, opt-in.
- **Replacement arrives** (level 2): new row slides in and stall counter rises; reduced motion: static row; sound: none.
- **Processor pickup receivable** (level 1): receivable line appears on the finance strip; reduced motion: static; sound: none.
- **Standstill release** (level 3, earned): checklist item clears and sale re-enables; reduced motion: static clear; sound: one warm tone, opt-in.

## Open questions

- Should the roster be per-cow or per-group at standard detail?
- Is the replacement market better as a shop list or an advisor's recommendation?
- How visible should the heifer-versus-milker pricing mismatch be before it is fixed in the engine?

## Acceptance criteria

- [ ] A student can cull and replace without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] The cull quote is state-derived and a player label cannot raise it.
- [ ] Every outlet shows the same standstill, quarantine, withdrawal and certificate flags.
- [ ] Empty stalls and days empty are visible before a purchase.
- [ ] A replacement's age, weight, lactation and price basis are shown before purchase.
- [ ] Auction commission and bid spread are itemized on the net.
- [ ] Processor slots and pickup receivables are visible and finite.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or animal id appears on roster/card/sheet; herds and outlets are labelled choices.
- [ ] Cull head is bounded, unit-labelled and defaulted; quote total updates from it.
- [ ] A blocked outlet is disabled with its gate named; a missing quote reads "not published", never $0.
- [ ] The review shows quote, outlet net, replacement price and stall change before commitment, ending in an in-dialog receipt.
- [ ] At 360 px the roster has no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Cull value curves, default cull weight/price, auction fees and bid spread, processor capacity, housing caps, standstill rules and sale-gate authority are engine-owned (`src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/market-system.ts`); the UI displays their results.
- The `buyLivestock` path accepting caller `lactating:true`/`lactationDay` at the fixed heifer price (DC-01) is an engine issue; the UI shows the price actually charged and flags the basis. No engine, scoring or catalog change is proposed.
