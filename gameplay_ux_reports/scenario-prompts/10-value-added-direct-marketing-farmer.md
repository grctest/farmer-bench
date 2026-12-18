# Value-added processing + direct marketing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Processing desk is one of the richer desks in the current tree: a Guided batch wizard picks a line, an input lot and a quantity and previews it; line cards show today's capacity used/remaining and a "next best action"; the Packhouse card grades lots and gives every finished lot a dated shelf life with an amber/red aging ladder and a Dispose/Sell-for-sale salvage action; and the Market desk's BuyerBoard compares net-by-buyer estimates with published fee bands (`src/_astro/src/components/game/processing-desk.tsx:297-397,470-692`, `src/_astro/src/components/game/processing-batch-wizard.tsx:21-371`, `src/_astro/src/components/game/market-depth.tsx:523-702`). What is missing is the prompt's *marketing* half: there is no comparable-card "market stall" of direct / CSA / food-hub / specialty-contract / spot outlets, no numeric labour/energy charge in the batch preview (it literally says "posted by the engine"), no provenance or chain-audit picker, no promise checklist for cleanout / refuge / IP, and no year-end product-mix recap that reconciles raw cost, capital, labour, energy, spoilage and channel friction.

## What the prompt asks for

- Build or service a washing/packing or processing line, seeing daily capacity, condition and cost before paying.
- Run a batch that consumes real raw lots in whole kg, respects capacity, carries provenance and chain-audit evidence, and rolls back cleanly on rejection.
- Show days remaining, storage condition and spoilage state for every finished lot; never let a spoiled lot quietly reach a buyer.
- Compare direct, CSA, food-hub, specialty-contract and spot outlets on the same finished lot with engine-priced offers and every fee itemised.
- Keep the premium promises (cleanout, refuge, identity preservation, samples, specialty documents) as a dated checklist, not paperwork afterthoughts.
- Close the year with a recap that reconciles raw cost, line capital, labour, energy, spoilage, channel friction, receivables and inventory.
- A Processing desk with "Today's run", line cards, a cooler strip, a batch builder, a market stall and a promise checklist; journal and inbox carry each batch and sale.
- Confirmation preview names input kg, expected yield, labour/energy, capacity used, shelf-life date and outlet net; each batch or sale ends in an in-dialog receipt.
- Full keyboard path with focus trapped and restored; no colour-only spoilage or premium; kg/lb/$/hours/kWh units with tabular figures; a shelf-sorted table view.
- Reduced motion, 8th-grade copy with first-use explanations of "yield ratio", "identity preservation" and "cleanout"; 360 px single column, 44 px targets, axe-clean, names matching visible labels.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processing desk with line cards and "Guided batch" | yes | partial | n/a | `processing-desk.tsx:694-757` (`ProcessingDesk`, guided-batch button at `:753-755`); line grid at `:773-785`; Office tab `office-dialog.tsx:151-155` |
| Line capacity used/remaining, condition and next best action | yes | partial | partial | `processing-desk.tsx:297-397` (`LineCard`), gauge `:343-351`, `nextAction` text `:328-333`, `capacityPlan` `:399-468` |
| Line build / service verb with prefill | partial | partial | partial | `processing-desk.tsx:718-727,920-932` quick actions filtered by `PROCESSING_TOOL` `:28-29`; prefill `:78-90`; no cost/size preview in the desk itself |
| Raw-lot batch builder with lot picker, kg and quantity bound | partial | partial | no | `processing-batch-wizard.tsx:47-50,158-238,319-360`; quantity bounded `1..maxQuantity` `:83-88`, max = min(lot kg, capacity) `:75-82`; lots labelled by id/product/grade/kg/value `:205-233` |
| Preview of yield, shelf life, cost and capacity | partial | partial | n/a | `processing-plan.ts:538-617` (`batchPreview`): batch line `:591-594`, "Shelf life: N days" `:595`, estimated gross `:597-603`, but Cost is only the words "posted by the engine (labour + energy)" `:604-608` |
| Capacity-overrun explanation and tomorrow's slot | yes | partial | n/a | `processing-plan.ts:566-580` warning "Only N kg runs today… rest stays for tomorrow"; line card `:328-333` |
| Cooler strip with per-lot days left, grade, spoilage and disposal | partial | partial | no | `processing-desk.tsx:470-692` (`PackhouseCard`), grade ladder `:553-620`, expired disposal/salvage `:641-677`; owned finished lots only via `valueAdded.finishedLots` `:213-216`, no unified cooler strip |
| Spoilage never hidden; salvage shown before sale | yes | partial | n/a | `processing-desk.tsx:247-252` "Spoiled past its shelf life… salvage value"; `:359-365` spoiled batch count; SalePanel blockers `:253-285` |
| Comparable outlet cards (direct/CSA/food-hub/contract/spot) on one lot | no | partial | no | `market-desk.tsx:1271-1299` one `BuyerBoard`; `market-depth.tsx:543-551,593-690` compares buyers only by standing multiplier; `:685-688` "standing is the only modelled difference between buyers" |
| Fee itemisation and settled-vs-estimate labelling | partial | partial | n/a | `market-depth.tsx:692-702` fee bands; `:764-844` itemised settlement rows base/adjustments/fees/net; `market-depth.tsx:366-369` "Net/unit is the engine quote… final settlement comes from the elevator ticket" |
| Specialty-document / cleanout / refuge / IP promise checklist | no | no | no | No promise checklist component; `processing-desk.tsx` has no checklist; `glossary.ts` has no `identity-preservation`, `cleanout` or `refuge` entries (compare `glossary.ts:684-715` seed isolation/refuge) |
| In-dialog receipt after a batch or sale | partial | partial | n/a | The wizard's confirm opens the generic form (`processing-batch-wizard.tsx:307-314`, `confirmLabel="Open processing form"`); receipt is the shared `action-dialog.tsx:115,167,492` stage, not a batch-specific seal |
| Rejection preserves inputs and consumes nothing | yes | yes | partial | `action-dialog.tsx:264-284` dirty-guard and preview stage; over-capacity quantity rejected inline `processing-batch-wizard.tsx:353-358`; `ProcessingDesk` quick actions `disabled` with `title=reason` `:923-931` |
| Suggestion cards for "sell before it ages" / next batch | partial | n/a | no | `suggestions.ts:103-459` has harvest/plant/feed/apiary/deadline cards but no processing or shelf-life suggestion; line card `nextAction` `:369-371` is the closest |
| Year-end product-mix recap | no | n/a | no | `season-recap.ts:796-911` breaks out crops/animals/apiary/equipment by domain, not product lines, lines, labour, energy or channel friction |

## Gaps

- `src/_astro/src/components/game/processing-plan.ts:604-608` — the batch preview prints "cost: posted by the engine (labour + energy)" instead of a bounded charge, so the player cannot see the margin line the prompt calls the correction to the "processing is free money" misconception.
- `src/_astro/src/components/game/processing-batch-wizard.tsx:148-153` — `process_value_added_batch` has no quantity argument; the wizard deliberately does not prefill one because the engine consumes the lot up to remaining capacity. The quantity the player types in `:326-335` therefore is not a guarantee, but the preview never says so plainly.
- `src/_astro/src/components/game/processing-desk.tsx:213-216,247-252` — the SalePanel is read-only ("Sale (read-only)") and works from `valueAdded.finishedLots`; there is no "market stall" where finished lots are compared across outlet types, and no way to stage a specialty contract or direct share from this desk.
- `src/_astro/src/components/game/market-depth.tsx:685-688` — buyer comparison is explicitly limited to "standing is the only modelled difference between buyers"; the five outlet cards the prompt asks for cannot be produced from the published wire slice.
- `src/_astro/src/components/game/processing-batch-wizard.tsx:214-231` — the raw-lot picker exposes `entry.id`, `productId`, grade, kg and value but not provenance (source field/lot, batch id, chain-audit evidence), so provenance cannot be inspected from the lot tile.
- `src/_astro/src/game/glossary.ts` — no entries for "yield ratio", "cleanout", "identity preservation", "food hub", "CSA" or "shelf life" for processed goods; the prompt's first-use teaching is unavailable.
- `src/_astro/src/game/suggestions.ts:103-459` — `buildSuggestions` has no processing, spoilage or contract-window card, so a lot inside its last shelf-life days is only discoverable by opening the desk.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — the receipt is generic ("Tool receipt" at `:1083`); there is no batch seal that restates lot id, kg, yield, labour, energy, shelf-life date and outlet net in one place.
- `src/_astro/src/components/game/processing-desk.tsx:918-940` — quick actions are catalog verbs with `title=reason`, but there is no "build a line" cost/size preview comparable to the batch wizard's Review step.
- `src/_elysia/app/src/protocol.ts:2742` — although `valueAdded` is typed (`:2796`), many lot-level fields (provenance, chain-audit evidence, specialty documents) are not projected as structured rows, so the UI could not render a promise checklist even if designed.

## Proposed UX

- **Processing desk header:** keep the existing badges (`processing-desk.tsx:823-832`) but add two: "oldest cooler lot — N days left" and "next contract window". Both are plain text plus icon, never colour alone.
- **Today's run card (new, top of desk):** one line per available line with used/remaining bar, the raw lot it accepts, expected kg and a single "Run this batch…" button that opens the existing `ProcessingBatchWizard`. Reuse the `LineCard` gauge and `nextAction` text (`processing-desk.tsx:328-371`) rather than adding a new board.
- **Batch builder:** keep the four steps (Line → Input → Quantity → Review, `processing-batch-wizard.tsx:291-304`) and extend the existing `PreviewPanel` (`:240-285`) with bounded, unit-labelled rows: raw lot id + grade, kg consumed, expected finished kg + grade, labour $, energy kWh/$, capacity after, shelf-life **date**, provenance line and outlet net with each fee. When the engine does not publish a number, print "not published — posted at settlement", never 0. The note at `:272` already says the engine settles yield/grade/value; make that the visible honesty line.
- **Market stall:** extend the `BuyerBoard` (`market-depth.tsx:523-702`) with an outlet-comparison strip on the selected finished lot — Direct, CSA share, Food hub, Specialty contract, Spot — each card showing eligibility, engine offer, every fee and net estimate, marked "estimate". Reuse the existing fee-band and itemised settlement rows (`market-depth.tsx:692-702,764-844`). Do not invent an offer the engine did not publish; an ineligible outlet is a disabled card with "blocked: spoiled / withdrawal / standing below minimum" on its face.
- **Cooler strip:** promote the Packhouse graded-lot list (`processing-desk.tsx:553-683`) to a first-class strip sorted by days remaining, with row actions Sell and Move. Spoiled rows stay visible, greyed, with reason and Disposal; the `AgingClock` gauge `(:159-196)` supplies text plus number.
- **Promise checklist (new card in the desk):** cleanout, refuge, IP evidence, sample and delivery documents as rows with due date, status, lot and a link to the missing document. This is a checklist, not a new desk; it reuses the `Records` dialog pattern (`records-dialog.tsx:11`) for evidence detail.
- **Receipt:** after Confirm, the shared `action-dialog.tsx` receipt stage (`:115,492`) should present a batch-specific seal: lot id, date, kg in/out, labour/energy, shelf-life date, "Do another" and a journal link. The sale ticket is the existing itemised settlement rows with each line marked settled or estimate.
- **Plan queue:** stage "file IP document → run batch → settle contract" via `PlanTray` (`plan-tray.tsx:15-125`), with move-up/move-down and remove buttons; a waiting step shows its reason.
- **Empty state:** "Nothing in the cooler yet. Build a wash/pack line, then run your first raw lot — the desk shows the batch size it can handle."
- **First-use teaching:** glossary entries for yield ratio, shelf life, identity preservation and cleanout; `SuggestionsPanel` card for a lot in its last shelf days that opens the cooler strip.

## Data and server needs

- Project into `desks.valueAdded` (`protocol.ts:2796`; built at `observation.ts:1396-1432`) structured rows for input kg, expected finished kg and grade, labour and energy charge, shelf-life **date** (not just days), provenance (source fields/lots, line, batch id) and chain-audit evidence.
- Publish an outlet-comparison view per finished lot with outlet kind, eligibility reason, engine offer, itemised fees and net estimate; today's `sales` slice (`observation.ts:854-864`) exposes buyers and standing but not outlet families.
- Add a promise/document list with due day, status, lot and enabling tool to a typed desk slice; keep `redactSeeds` (`observation.ts:269-278,5474`) applied — ids, kg, cents and dates must survive redaction, seeds must not.
- Expose the batch-rejection reason codes as structured results so the journal can preserve inputs and state the next valid action.
- Add a year-end product-mix recap row set (raw cost, line capital, labour, energy, spoilage, channel friction, receivables, inventory). Mark values the engine cannot publish as unavailable rather than estimating them.
- Guided verbs already exist in the catalog (`process_value_added_batch`, `sell_*`, `release_lien`); no new desk is required, only a picker label pass through `toolLabel` (`tool-labels.ts:51-67`).

## Accessibility

- Keyboard path: Office → Processing → Guided batch → Line → Input → Quantity → Review → Open form; focus is trapped in the wizard's `ChoreWizard` and the action dialog (`use-focus-trap.ts:7-58`, `action-dialog.tsx:312-313`), and restored to the line card on close (`:56`).
- The processing desk has no tablist to fix; the Market desk's `BuyerBoard` uses virtualized rows with `useRowFocusScroll` (`market-depth.tsx:541,967-974`) — keep that when adding outlet cards.
- No colour-only spoilage/premium: the `AgingClock` already emits a sentence (`processing-desk.tsx:191-193`); add the word "Spoiled — N days past" to the tile as well as the red border.
- Units everywhere with tabular figures: `FieldList` uses `tabular-nums` (`processing-desk.tsx:95-105`), `formatValue` adds kg/days/%/°C/$
 (`:42-51`); add kWh and $/kg rows to the batch preview.
- Reduced motion: `juice.ts:4-16` caps Guided Farm at 2 by default and 3 at milestones; cooler-tile transitions and yield count-ups use `fb-rise` only at level ≥2 (`juice.ts:18-33`), and must be skipped for `prefers-reduced-motion`.
- 360 px: the line grid `md:grid-cols-2` (`processing-desk.tsx:773`) already collapses; the outlet cards and sale ticket must wrap rather than scroll the page sideways; every touch target ≥44 px.
- Axe-clean for serious/critical violations with the batch wizard open; every control's accessible name matches its visible text ("Run batch", not `process_value_added_batch`) via `toolLabel` (`tool-labels.ts:66-67`).
- Names must match visible content: replace `font-mono` raw ids in picker rows with "Carrot lot — grade A — 400 kg" while keeping the id in the receipt/inspector only.

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold as-is or transformed; a batch consumes inputs and a day of line capacity; a price is not the same as a net.
- **Likely misconception:** processing is free money, and the quantity typed into the wizard is exactly what runs. The preview must put labour, energy, shrink and shelf-life date next to the kg figure, and must say when the engine caps the run at remaining capacity (`processing-plan.ts:566-580`).
- **First success:** run one small batch and see a finished lot with its own id, grade and date in the cooler — the existing `AgingClock` and `Lot inspector` (`processing-desk.tsx:159-196,373-386`) already provide this.
- **Teaching order:** raw lot → one batch → cooler and shelf life → direct sale → promise checklist → specialty contract → year-end recap.
- **Safe practice:** practice mode with a small raw lot; the batch is previewed without committing, a direct sale is reversible before settlement, and the `action-dialog.tsx` dirty guard (`:264`) keeps a discarded draft out of the ledger.

## Usability risks

- **Wrong raw lot consumed** - prevention: confirm header names lot id, product, grade and kg (`processing-batch-wizard.tsx:240-285`); recovery: cancel before Confirm, then open the batch receipt to see exactly what was consumed.
- **Shelf life forgotten until spoilage** - prevention: cooler strip sorted by days remaining plus a header "oldest lot" badge (`processing-desk.tsx:311-317`); recovery: an amber "sell or process today" card naming the lot and eligible outlet.
- **Quoted premium read as guaranteed** - prevention: every outlet row marked "estimate" and the premium conditional on IP/cleanout evidence; recovery: the settlement ticket reconciles each premium line.
- **Trust risk — the quoted register price read as settled cash** - prevention: `market-depth.tsx:366-369` already distinguishes quote from ticket; reuse that wording beside every outlet card and never show a net as settled before the receipt; recovery: journal shows quote and settlement side by side.
- **A cooler lot with no temperature reading shows a green condition** - prevention: "condition not measured — last reading day N" rather than a green tick; recovery: a "take a reading" action on the lot row.
- **Disabled sale with no visible reason** - prevention: the sale button reads "blocked: withdrawal N days" or "no movement certificate" and links to the gate row (pattern in `sale-gate-banner.tsx:97-129`); recovery: the SalePanel keeps the hold list after the dialog closes (`processing-desk.tsx:253-285`).
- **Spoiled lot offered by an outlet** - prevention: filter spoiled lots at the outlet card, not only in the sale gate; recovery: the UI blocks the sale and the journal explains why even if the engine gate is weaker.

## Emotional experience and pacing

- **Before:** maker's anticipation — raw lots on the bench, a clean line, the day's plan.
- **During:** focused, tactile attention: kg in, kg out, dates, a document due.
- **After:** pride when the batch receipt and sale ticket agree; a small pang when a lot is lost.
- **Peak and ending:** first specialty contract settled with all its evidence (juice 3 at this rare, player-caused, numerically shown milestone); the year-end product-mix recap is the ending (juice 0 — evidence surface).
- **Feeling to remove:** clerical fog. Every promise is one checklist row with a date and a visible effect on the premium, never a drawer of paper.

## Juice and feedback moments

- **Batch minted** (level 2): finished lot slides into the cooler strip with id and date; yield counts to the settled kg; reduced motion: tile appears with final numbers and a brief highlight; sound: soft kitchen chime, opt-in.
- **Spoilage warning** (level 2): cooler tile turns amber with days left and the action; reduced motion: static amber tile; sound: one low note, opt-in.
- **Specialty contract settled** (level 3): premium line lights once, checklist folds to all-clear, net counts to settled value; reduced motion: final ticket with all-clear stamp; sound: quiet warm completion, opt-in.
- **Market day** (level 2): sold lots leave the stall and the day's total settles; reduced motion: final total; sound: soft market murmur, opt-in.
- All ceilings follow `juice.ts:11-15`; decision surfaces (line, lot, quantity, Review) stay at level 1 and are calm.

## Open questions

- How many recipes and line kinds can a student compare before the desk collapses to a single "best next batch" suggestion? The current `compareStrip` (`processing-plan.ts:378`) shows every compatible line at once.
- Is the cooler strip or the market stall the better place to teach shelf life — where the loss happens, or where the money is?
- Should direct outlets be named regular customers, or stay an abstract channel capacity? The wire currently publishes buyer standing only (`market-depth.tsx:685-688`).
- Does showing the labour/energy charge before the run change the perceived fairness of spoilage, or merely add clutter?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A batch preview names raw lot, grade, kg consumed, expected finished kg, labour $, energy kWh/$, capacity after and shelf-life date.
- [ ] The cooler shows days remaining for every finished lot, and a spoiled lot stays visible with a reason and a disposal action.
- [ ] No outlet presents a spoiled or withdrawal-blocked lot as sellable.
- [ ] Direct/CSA/food-hub/contract/spot are compared on the same lot with engine offers and itemised fees; missing offers say "not published".
- [ ] The promise checklist shows each specialty document with due date and delivery window it protects.
- [ ] A rejected batch preserves inputs and consumes nothing.
- [ ] A finished lot's provenance is inspectable from its tile.
- [ ] No raw tool name, JSON or id on the Processing desk; pickers are labelled by product, grade and channel (`tool-labels.ts:66-67`).
- [ ] Every number (kg, yield, hours, kWh, shelf-life days, $) is bounded, unit-labelled and defaulted; yield and premium are marked estimates and missing is "not published".
- [ ] The builder shows the full deal before Confirm and every batch/sale ends in an in-dialog receipt (`action-dialog.tsx:115,492`).
- [ ] With the builder open: axe serious/critical clean, keyboard path completes, 360 px has no horizontal overflow.
- [ ] A test names the guard: a batch larger than the lot is refused without consuming anything, and a spoiled lot is blocked at every outlet.

## Core dependencies (out of scope)

- Line capacity, yield ratios, finished-good pricing, spoilage haircuts and settlement are engine authority; the UI only displays them (`processing-plan.ts:538-617`).
- Raw-lot provenance, integer kg, unit conversion and one-time Night spoilage are engine state; the UI cannot invent a chain-audit record.
- Direct-channel capacity, specialty-contract terms, IP/cleanout/refuge evidence and collection timing are engine rules; the UX assumes structured results, not free text.
- `process_value_added_batch` consuming up to remaining capacity with no quantity argument (`processing-batch-wizard.tsx:148-153`) is an engine contract; a UI-side "exact kg" promise would require an engine change and is therefore not designed here.
- Any value the engine does not publish (e.g. a condition-adjusted resale value for a line) keeps an honest unavailable state.
