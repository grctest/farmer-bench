# Neighbour Orchard (NPC competitor) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/competitor-02-npc-orchard.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Neighbours desk still publishes an unofficial relative-NAV table, a per-buyer basis panel with honest "not published" fallbacks, shared-capacity drawers with the farm's booked units and share, and tight-week tips, and the arena is seeded and deterministic; no gap from the previous report is fully retired. The basis panel still filters on record kind (`competitor-plan.ts:210`), carries no day, direction or settled/estimate status (`:200-205`), attributes nothing to Orchard (`BASIS_ATTRIBUTION_NOTE`, `:233-234`), broker capacity is still explicitly unmodelled (`:279-292`), Orchard's size band and enterprises still never render (`neighbours-desk.tsx:459-461`), the sale estimate still folds the whole haircut into one "engine quote" line (`sale-estimate.ts:106-114`), `storeOrSell` still states basis is not included (`market-teach.ts:83-84`, `:326-351`), and competitor rows still expose private cash and last-action fields (`competitor-arena.ts:185-192`). New this audit: the Market desk has no neighbour or basis entry at all, so the only basis surface is buried in the Neighbours office desk; the basis attribution note is unconditional even when no arena exists; the basis table has no 360 px scroll container; and Orchard Ridge is duplicated as a community neighbour and as an arena competitor.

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
| Neighbours card on the market screen | no | no | no | no neighbour suggestion or objective in `suggestions.ts` or `tutorial.ts:99-175`; `market-desk.tsx:810-889` has no neighbour/basis entry; the desk is reached only through the office tab (`office-dialog.tsx:199-203`, `:280`) |
| Orchard row with description, acreage band, enterprises, published band | no | partial | no | table `neighbours-desk.tsx:407-486`; band only read from a `band/rating/tier` fact (`competitor-plan.ts:65`), so it prints `not reported` (`neighbours-desk.tsx:459-461`); `cropIds` become record links (`sessions/records.ts:170-185`) and are not rendered; the catalog carries acres and crops (`competitors.json:18-30`) |
| Relative NAV labelled unofficial | yes | yes | no | panel and caption `neighbours-desk.tsx:407-410`; note `competitor-plan.ts:77-78`; delta and ratio `:115-121`; no other surface in the app repeats it (`relativeNav` is called once, `neighbours-desk.tsx:277`) |
| Basis panel per buyer | yes | yes | no | `neighbours-desk.tsx:640-679`; `basisPanel` `competitor-plan.ts:208-226`; cents are money-formatted with no ¢/bu suffix (`neighbours-desk.tsx:665-669`) |
| Basis attribution to Orchard | no | no | no | `BASIS_ATTRIBUTION_NOTE` says neighbours supply the arena in aggregate (`competitor-plan.ts:233-234`; shown `neighbours-desk.tsx:676-678`) |
| Basis history with supply markers | no | no | no | no chart on the desk; close history in `market-teach.ts:127-159` covers prices, not basis |
| Broker capacity with NPC share and player share | no | no | no | `brokerCapacityStatus` prints "not modelled" (`competitor-plan.ts:279-292`; `neighbours-desk.tsx:633-635`) |
| Elevator capacity by owner | partial | partial | no | declared table `neighbours-desk.tsx:576-623`; source `competitor-arena.ts:219-235`; heading says "NPC contractor shares" while the units are elevator bookings (`neighbours-desk.tsx:582`) |
| Sale preview with basis component and reason | no | no | no | `estimateSale` rows cover quantity, base, grade, standing, moisture, dockage, bin mixing, haircut and net (`sale-estimate.ts:36-121`), never basis |
| Store-or-sell advice that weighs basis | partial | partial | no | `storeOrSell` (`market-teach.ts:326-351`) and its `NOT_INCLUDED` line (`:83-84`) explicitly exclude basis |
| Settlement receipt itemising base and basis | partial | partial | no | generic receipt stage `action-dialog.tsx:1043-1105`; a Basis row appears only when the ticket publishes one (`settlement-desk.tsx:60-66`; `contract-book.tsx:179-181`) |
| Stale basis warning before confirm | no | no | no | no stale state anywhere; `BasisRow` carries only buyer, cents and a raw status (`competitor-plan.ts:200-205`) |
| No-arena honest state | yes | yes | no | `neighbours-desk.tsx:411-412` |
| Determinism visible | partial | partial | no | seeded-bookings note `neighbours-desk.tsx:624-627`; seeding `competitor-arena.ts:153-169`; no replay comparison in the UI |
| AI cockpit competitor rows and sell/store reasoning | no | no | partial | log stream only (`components/ai/log-panel.tsx:128`); the decision trace lives in Run detail (`decision-trace-panel.tsx:190-291`, `RunDetail.tsx:668`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

No gap from the previous report is fully retired: every prior item is still open at its relocated reference. New findings are marked (new).

- **The basis panel filters on record kind.** `/basis/i.test(record.kind)` (`competitor-plan.ts:210`) means a normal `contract` record carrying `basisCentsPerUnit` never appears, so the panel can show "No basis quotes reported" while a basis contract sits in the contract book (`contract-book.tsx:179-181`).
- **No basis history, direction or day.** `BasisRow` exposes only buyer, cents and status (`competitor-plan.ts:200-205`), so the prompt's "last moved day 12 by regional supply" announcement cannot match anything visible.
- **No per-neighbour attribution exists**, and the desk says so (`BASIS_ATTRIBUTION_NOTE`, `competitor-plan.ts:233-234`); naming Orchard specifically is an engine aggregation question, not a UI one.
- **Broker capacity is not modelled** (`competitor-plan.ts:279-292`); the prompt's broker detail has no data behind it.
- **Orchard's size band and enterprises never render.** The band column falls back to `not reported` (`neighbours-desk.tsx:459-461`) and the crop links are dropped by the table (`sessions/records.ts:170-185`).
- (new) **Orchard Ridge exists twice.** `neighbour-orchard` (`neighbours.json:16-27`, 45 acres) and `npc-orchard` (`competitors.json:18-30`, 180 acres) share the display name "Orchard Ridge"; the relative table can show two rows, one with NAV and one "not published".
- **The sale estimate's single "Haircut (engine quote)" line** (`sale-estimate.ts:106-114`) folds basis, grade, standing and dockage together; a student cannot see the basis component or its reason.
- **`storeOrSell` advises storing or selling while stating basis is not included** (`market-teach.ts:83-84`, `:326-351`) - the exact factor the prompt wants taught is excluded from the advisory.
- **`relativeNav` repeats the full unofficial note in every row** (`competitor-plan.ts:119`), so the table's Note column (`neighbours-desk.tsx:473`) is noisy rather than informative.
- **Private competitor state is exposed.** The arena row is spread whole (`competitor-arena.ts:185-192`; `advanced-systems-state.ts:158-171`) and the generic records walk copies every scalar (`sessions/records.ts:245-306`), so the Selected record panel prints `cashCents`, `lastActionDay` and exact `acres` (`neighbours-desk.tsx:205-236`).
- **No basis line on the sale screen, no confirmation when basis moved, and no broker/channel alternative from a capacity refusal** (`sale-estimate.ts:36-121` has no basis row; `BasisRow` has no day or stale flag).
- (new) **The Market desk has no Neighbours or Basis entry.** The only basis surface is the Neighbours office desk (`neighbours-desk.tsx:640-679`); `market-desk.tsx` filters market records and shows a `basis` hint only when a selected record happens to carry such a field (`market-desk.tsx:58`).
- (new) **The basis attribution note is unconditional.** `BASIS_ATTRIBUTION_NOTE` still credits neighbours with aggregate supply even when no arena exists; there is no "no neighbours this run" variant in the basis panel (`neighbours-desk.tsx:676-678` vs the empty state at `:411-412`).
- (new) **The basis table is not scroll-wrapped.** Only the relative-NAV table has `overflow-auto` (`neighbours-desk.tsx:414`); the basis table (`:644-674`) does not.
- (new) **Basis is told three different ways.** The basis panel reads only `/basis/` records (`competitor-plan.ts:210`), the Contract book prints contract basis (`contract-book.tsx:179-181`), and the Settlement desk prints ticket basis (`settlement-desk.tsx:60-66`) - none of them join, and the sale preview uses none.

## Proposed UX

- **Neighbours card in the market desk** (one compact card: nearest neighbour, arena active or not, `Open the Neighbours desk`) so the prompt's Guided path exists without duplicating the desk.
- **Orchard row** with `Orchard Ridge`, "Mixed orchard and direct-market operation", a size chip from published acres as a range (`Small · under 250 ac`), enterprise words from the catalog crops, a standing band, and NAV. Bands are words plus a numeric range in a title, never colour alone.
- **Basis line on the sale preview** under the price ladder: `Base $4.20/bu + Basis +35¢/bu = $4.55/bu cash`, with an `estimate` chip. When basis is absent it reads `Basis not published` and the final price is withheld, never computed at zero.
- **Basis detail drawer** opened from the basis line: a sparkline with a data table beneath, markers where the arena advanced, a caption "Neighbours are seeded actors; the band is a range, not their ledger", and one sentence "What this means for you: a higher basis raises the cash price you receive; a lower basis cuts it."
- **Attribution sentence** in the basis panel that names the aggregate honestly: `Regional supply: the shared arena (Orchard Ridge and 3 other neighbours) moved basis to +35¢ on day 12`. If the engine still aggregates, the sentence says `attributed to the shared arena, not to a single neighbour` instead of inventing a cause - and when no arena exists it says "no neighbours this run".
- **Broker capacity line**: `Broker capacity: not modelled in this run` with a link to the elevator drawer that *is* modelled; never a fake number.
- **Relative NAV strip** keeps the unofficial caption, drops the repeated per-row note in favour of one header sentence, and adds a text summary (`Orchard is 0.6x your NAV`).
- **Stale basis dialog**: if the basis at confirmation differs from the preview, show `Basis moved from +35¢ to +28¢/bu` with the old and new cash price side by side, `Cancel` as the default focus and Escape cancelling; confirming records the new price on the receipt.
- **Primary flow:** open Market -> read the basis line on a sale -> open basis detail -> follow the supply note to Orchard's row -> choose sell or store with both prices visible -> confirm -> read the receipt with base, basis and realised price.

## Data and server needs

- Publish basis per buyer with a day stamp, a direction and a status (`settled`/`estimate`) instead of a bare cents field (`competitor-plan.ts:200-205`).
- Attribute regional supply at least to the arena aggregate, with a per-neighbour breakdown if the arena can publish one; today neighbours are summarised in aggregate (`competitor-arena.ts:200-263`).
- Model or explicitly decline broker capacity in the contractor/sales projection; `npcContractorCapacityPct` exists (`protocol.ts:1734`) while broker capacity has no field at all.
- Add a competitor size band and enterprise list to the public projection, or derive a labelled range from `acres` (`competitor-arena.ts:81-101`; `schemas.ts:1119-1136`).
- Redact `cashCents`, `lastActionDay` and exact `acres` from public competitor rows (`competitor-arena.ts:185-192`; `sessions/records.ts:216-232`).
- Split the lot haircut into published components (basis, grade, standing, dockage) so the sale ladder can show each (`sale-estimate.ts:36-121`).
- Carry the basis into the sale receipt and the storage receipt, with the value at the moment of commitment (`action-dialog.tsx:1043-1105`; `settlement-desk.tsx:60-66`).
- Join the Contract book's `basisCentsPerUnit` into the basis panel rather than filtering on the record kind (`contract-book.tsx:179-181`; `competitor-plan.ts:210`).

## Accessibility

- The basis chart ships with a full data table and a one-line text summary of the latest move; the sparkline is decorative, the table is the content.
- Prices are tabular, right-aligned and unit-suffixed (¢/bu, $/bu); a missing basis reads "not published", never 0.
- Tables are keyboard sortable with visible focus and `aria-sort`; the Orchard row is a real row, not a hover card.
- Colour never distinguishes basis up from down: an arrow plus the signed number and the word "up"/"down" carry it.
- At 360 px the basis table stacks under the sale preview, price lines above the quantity stepper, with no horizontal overflow - currently the basis table has no scroll wrapper at all (`neighbours-desk.tsx:644-674`); Sell and Store stay 44 px targets.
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
- [ ] An absent arena is shown honestly, including in the basis attribution note.
- [ ] At 360 px the basis table and sale preview do not overflow, and axe is clean with the sale confirmation open.
- [ ] A test would fail if the basis were silently recomputed at zero or if a neighbour were mixed into the official board.

## Core dependencies (out of scope)

- Basis formation, per-neighbour supply, NPC seeded economics and arena advancement live in the core/runner (`competitor-arena.ts:153-169`, `:266-334`); the UI can only present what the arena publishes.
- Broker capacity needs a core projection before any broker drawer can be real.
- Official-board versus neighbour reporting is a scoring-server concern; the UI must not offer a control that mixes them.
