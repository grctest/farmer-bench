# Neighbour Orchard (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-02-npc-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk already publishes an unofficial relative-NAV table, a per-buyer basis panel with honest "not published" fallbacks, shared-capacity drawers with the farm's booked units and share, and tight-week tips, and the arena is seeded and deterministic; but no surface attributes a basis move to Orchard, there is no basis history or supply marker, broker capacity is explicitly unmodelled, and the sale preview and receipt never break out the basis component.

## What the prompt asks for

- Make Orchard's influence legible: its acreage and demand shift the market basis and broker capacity, shown as attributed regional supply rather than a hidden multiplier.
- Keep the NPC scripted and seeded - it never reads the player's live farm - and publish a band (a range), never a leak of its private ledger.
- Show relative NAV beside the farm as an unofficial comparison that is excluded from the official board and result card.
- Give the player real responses: sell earlier or later, use a different broker or channel, store grain, or take the basis.
- Make determinism visible: the same seed and replay produce the same neighbour behaviour.
- Guided Farm: a Neighbours card on the market screen, plus a basis-change note when a sale opens ("Regional supply from Orchard moved the basis").
- Manual: Market -> Neighbours and Basis panels, broker detail with capacity, a More Tools index entry, and the sale screen's basis line with unit (¢/bu), read-only.
- Screens: basis detail (line over time, supply markers, seeded-actor caption, "what this means for you"), Orchard row (name, one-line description, acreage band, enterprises, published band, relative NAV), broker capacity (available, booked by neighbours, the player's remaining share), and a sale preview with base price, basis component and final price plus the reason for the basis.
- Feedback: the basis and its direction before commitment; the realised price with the basis broken out after; a warning plus explicit re-confirm if basis moves between preview and confirmation; plain-language attribution, never an anonymous "market factor"; relative NAV excluded from results and ranking.
- In-dialog receipts: a sale receipt itemises quantity x (base + basis) = realised price, names the broker and the basis at settlement; a storage receipt names the bin, bushels stored and the basis at the moment of storage, and both stay until dismissed.
- Failure and recovery: no capacity (name another broker, channel or week), stale basis (warn and refresh), no arena active ("no neighbours this run", generic basis explanation), competitor view error (inline retry, stale rows marked), and nothing changes on a failed sale.
- Accessibility: basis chart with a data-table alternative and text summary, labelled bands, tabular right-aligned prices with units, keyboard-sortable tables, reduced motion disabling chart transitions, a 360 px stack with no horizontal overflow, 44 px Sell/Store targets, axe-clean with the sale confirmation open, and names that match visible content.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbours card on the market screen | no | no | no | no neighbour suggestion or objective in `suggestions.ts` or `tutorial.ts`; the desk is reached only through the office tab (`office-dialog.tsx:187`, `:268`) |
| Orchard row with description, acreage band, enterprises, published band | no | partial | no | table `neighbours-desk.tsx:406-485`; band only read from a `band/rating/tier` fact (`competitor-plan.ts:64`), so it prints `not reported`; `cropIds` become record links (`sessions/records.ts:168-195`) and are not rendered; the catalog carries acres and crops (`catalog/data/competitors/competitors.json`) |
| Relative NAV labelled unofficial | yes | yes | no | panel and caption `neighbours-desk.tsx:406-409`; note `competitor-plan.ts:76-77`; delta and ratio `:92-121`; board separation `season/reports.ts:95`, `:114-118` |
| Basis panel per buyer | yes | yes | no | `neighbours-desk.tsx:636-675`; `basisPanel` `competitor-plan.ts:209-227`; cents are money-formatted with no ¢/bu suffix (`neighbours-desk.tsx:51-57`) |
| Basis attribution to Orchard | no | no | no | `BASIS_ATTRIBUTION_NOTE` says neighbours supply the arena in aggregate (`competitor-plan.ts:234-235`; shown `neighbours-desk.tsx:672-674`) |
| Basis history with supply markers | no | no | no | no chart on the desk; close history in `market-teach.ts:125-157` covers prices, not basis |
| Broker capacity with NPC share and player share | no | no | no | `brokerCapacityStatus` prints "not modelled" (`competitor-plan.ts:280-293`; `neighbours-desk.tsx:629-631`) |
| Elevator capacity by owner | partial | partial | no | declared table `neighbours-desk.tsx:575-619`; source `competitor-arena.ts:219-235`; heading says "NPC contractor shares" while the units are elevator bookings (`neighbours-desk.tsx:581`) |
| Sale preview with basis component and reason | no | no | no | `estimateSale` rows cover base, grade, standing, moisture, dockage, haircut and net (`sale-estimate.ts:44-120`), never basis |
| Store-or-sell advice that weighs basis | partial | partial | no | `storeOrSell` (`market-teach.ts:329-353`) and its `NOT_INCLUDED` line (`:81-82`) explicitly exclude basis |
| Settlement receipt itemising base and basis | partial | partial | no | generic receipt stage `action-dialog.tsx:883-921`; a Basis row appears only when the ticket publishes one (`settlement-desk.tsx:57-58`; `contract-book.tsx:167-169`) |
| Stale basis warning before confirm | no | no | no | no stale state anywhere; `basisPanel` carries only a raw `status` string |
| No-arena honest state | yes | yes | no | `neighbours-desk.tsx:410-412` |
| Determinism visible | partial | partial | no | seeded-bookings note `neighbours-desk.tsx:620-623`; seeding `competitor-arena.ts:54-100`; no replay comparison in the UI |
| AI cockpit competitor rows and sell/store reasoning | no | no | partial | log stream only (`components/ai/log-panel.tsx`); the decision trace lives in Run detail (`decision-trace-panel.tsx:163`, `RunDetail.tsx:580`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The basis panel filters on record *kind* (`/basis/i.test(record.kind)`, `competitor-plan.ts:211`), so a normal `contract` record carrying `basisCentsPerUnit` never appears; the panel often shows "No basis quotes reported" while a basis contract exists in the contract book.
- No basis history, direction or day: `BasisRow` exposes only buyer, cents and status (`competitor-plan.ts:201-206`), so the prompt's "last moved day 12 by regional supply" announcement cannot match anything visible.
- No per-neighbour attribution exists, and the desk says so (`BASIS_ATTRIBUTION_NOTE`); the prompt asks for Orchard specifically, which is an engine aggregation question, not a UI one.
- Broker capacity is not modelled (`competitor-plan.ts:280-293`); the prompt's broker detail has no data behind it.
- Orchard's size band and enterprises never render: the band column falls back to `not reported`, and crop links are dropped by the table.
- The sale estimate's single "Haircut (engine quote)" line (`sale-estimate.ts:105-113`) folds basis, grade, standing and dockage together; a student cannot see the basis component or its reason.
- `storeOrSell` advises storing or selling while stating basis is *not included* (`market-teach.ts:81-82`) - the exact factor the prompt wants taught is excluded from the advisory.
- `relativeNav` repeats the full unofficial note in every row (`competitor-plan.ts:118`), so the table's Note column is noisy rather than informative.
- `publicCompetitorRows` spreads the whole competitor (`competitor-arena.ts:185-192`), including `cashCents` and `lastActionDay` (`:84-100`); the Selected record panel then prints them (`neighbours-desk.tsx:199-235`), contradicting "no private ledger leak".
- No basis line on the sale screen, no confirmation when basis moved, and no broker/channel alternative from a capacity refusal.

## Proposed UX

- **Neighbours card in the market desk** (one compact card: nearest neighbour, arena active or not, `Open the Neighbours desk`) so the prompt's Guided path exists without duplicating the desk.
- **Orchard row** with `Orchard Ridge`, "Mixed orchard and direct-market operation", a size chip from published acres as a range (`Small · under 250 ac`), enterprise words from the catalog crops, a standing band, and NAV. Bands are words plus a numeric range in a title, never colour alone.
- **Basis line on the sale preview** under the price ladder: `Base $4.20/bu + Basis +35¢/bu = $4.55/bu cash`, with an `estimate` chip. When basis is absent it reads `Basis not published` and the final price is withheld, never computed at zero.
- **Basis detail drawer** opened from the basis line: a sparkline with a data table beneath, markers where the arena advanced, a caption "Neighbours are seeded actors; the band is a range, not their ledger", and one sentence "What this means for you: a higher basis raises the cash price you receive; a lower basis cuts it."
- **Attribution sentence** in the basis panel that names the aggregate honestly: `Regional supply: the shared arena (Orchard Ridge and 3 other neighbours) moved basis to +35¢ on day 12`. If the engine still aggregates, the sentence says `attributed to the shared arena, not to a single neighbour` instead of inventing a cause.
- **Broker capacity line**: `Broker capacity: not modelled in this run` with a link to the elevator drawer that *is* modelled; never a fake number.
- **Relative NAV strip** keeps the unofficial caption, drops the repeated per-row note in favour of one header sentence, and adds a text summary (`Orchard is 0.6x your NAV`).
- **Stale basis dialog**: if the basis at confirmation differs from the preview, show `Basis moved from +35¢ to +28¢/bu` with the old and new cash price side by side, `Cancel` as the default focus and Escape cancelling; confirming records the new price on the receipt.
- **Primary flow:** open Market -> read the basis line on a sale -> open basis detail -> follow the supply note to Orchard's row -> choose sell or store with both prices visible -> confirm -> read the receipt with base, basis and realised price.

## Data and server needs

- Publish basis per buyer with a day stamp, a direction and a status (`settled`/`estimate`) instead of a bare cents field (`competitor-plan.ts:209-227`).
- Attribute regional supply at least to the arena aggregate, with a per-neighbour breakdown if the arena can publish one; today neighbours are cleared in aggregate (`competitor-arena.ts:198-262`).
- Model or explicitly decline broker capacity in the contractor/sales projection; `npcContractorCapacityPct` exists (`protocol.ts:1565`) while broker capacity has no field at all.
- Add a competitor size band and enterprise list to the public projection, or derive a labelled range from `acres` (`competitor-arena.ts:84-100`).
- Redact `cashCents` and `lastActionDay` from public competitor rows (`competitor-arena.ts:185-192`).
- Split the lot haircut into published components (basis, grade, standing, dockage) so the sale ladder can show each (`sale-estimate.ts:44-120`).
- Carry the basis into the sale receipt and the storage receipt, with the value at the moment of commitment.

## Accessibility

- The basis chart ships with a full data table and a one-line text summary of the latest move; the sparkline is decorative, the table is the content.
- Prices are tabular, right-aligned and unit-suffixed (¢/bu, $/bu); a missing basis reads "not published", never 0.
- Tables are keyboard sortable with visible focus and `aria-sort`; the Orchard row is a real row, not a hover card.
- Colour never distinguishes basis up from down: an arrow plus the signed number and the word "up"/"down" carry it.
- At 360 px the basis table stacks under the sale preview, price lines above the quantity stepper, with no horizontal overflow; Sell and Store stay 44 px targets.
- Reduced motion removes chart transitions and count-ups; the marker and the final numbers remain.
- Axe must be clean with the sale confirmation and the stale-basis dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has sold one commodity and has seen a price; basis can be introduced from the sale preview without prior knowledge.
- **Likely misconception:** "the basis is a random market factor" or "Orchard sets my price". The basis detail attributes supply to the shared arena in plain words and the caption says neighbours are seeded.
- **First success:** open a sale, read the basis line, follow the supply note to Orchard's row, and choose sell-now or store with both prices visible.
- **Teaching order:** what basis is -> who moves it locally -> how to read capacity -> when to sell versus store.
- **Safe practice:** the sale preview is non-binding until confirmed, so a student can compare sell-now and store scenarios before committing.

## Usability risks

- **Selling on a basis that moved since preview** - prevention: the confirmation re-reads basis and shows the new cash price beside the old; recovery: Cancel restores the original preview and Escape cancels rather than confirms.
- **Reading Orchard's band as a leaked ledger** - prevention: acreage is a labelled range, never an exact private figure; recovery: the caption says the band is published, not private state.
- **Reading relative NAV as a rank** - prevention: the strip is marked unofficial, has no rank number and never appears on the result card; recovery: the official leaderboard is a separate screen.
- **Assuming Orchard caused the basis when the arena is inactive** - prevention: the note says "no neighbours this run"; recovery: the basis explanation falls back to generic market text.
- **A missing basis read as zero** - prevention: `Basis not published` and a withheld final price; recovery: the last known basis with its day and a refresh button.
- **The stale-basis dialog trapping the player** - prevention: Cancel is a real exit, Escape cancels, focus returns to the sale form; recovery: the old preview is restored intact.

## Emotional experience and pacing

- **Before:** curiosity - "why did my price move?"
- **During:** focus at the sell-or-store decision, with basis direction and capacity in view.
- **After:** confidence when the realised price matches the preview and the basis is broken out.
- **Peak and ending:** the moment a supply marker lines up with a basis move is the peak; the receipt with base, basis and realised price is the ending. Remove any feeling that prices are arbitrary.

## Juice and feedback moments

- **Basis line settles after a sale** (level 2, Guided Farm; level 1 in Manual): the basis row eases to its new value with an up/down arrow and the signed cents; reduced motion: value swaps instantly with a static highlight; sound: none.
- **Supply marker aligns with a basis move** (level 1): the marker and the caption appear together; reduced motion: same; sound: none.
- **Capacity shortage** (level 1): the broker or elevator line shows remaining units and one alternative; reduced motion: same; sound: none.

## Open questions

- Do students learn basis faster from the chart or from the "what this means for you" sentence?
- Should the supply note name Orchard by default or only when the player opens basis detail?
- What is the smallest basis swing students notice, and does the preview need a direction arrow rather than a signed number alone?

## Acceptance criteria

- [ ] A student can see that neighbour supply affects basis and capacity without reading JSON or a tool name.
- [ ] Basis changes are attributed in plain language, and an unattributed move says so instead of inventing a cause.
- [ ] The sale preview shows base, basis and cash price with units, and the receipt repeats them after settlement.
- [ ] A missing basis reads "not published" and withholds the final price.
- [ ] A basis that moved after preview requires explicit re-confirmation; Escape cancels and the old price stays visible.
- [ ] Relative NAV is labelled unofficial and excluded from the score and result card.
- [ ] Orchard's row shows a labelled size range and enterprise words, never private cash or an exact hidden figure.
- [ ] Broker capacity is either shown with its NPC share or honestly marked not modelled.
- [ ] An absent arena is shown honestly.
- [ ] At 360 px the basis table and sale preview do not overflow, and axe is clean with the sale confirmation open.
- [ ] A test would fail if the basis were silently recomputed at zero or if a neighbour were mixed into the official board.

## Core dependencies (out of scope)

- Basis formation, per-neighbour supply, NPC seeded economics and arena advancement live in the core/runner; the UI can only present what the arena publishes.
- Broker capacity needs a core projection before any broker drawer can be real.
- Official-board versus neighbour reporting is a scoring-server concern; the UI must not offer a control that mixes them.
