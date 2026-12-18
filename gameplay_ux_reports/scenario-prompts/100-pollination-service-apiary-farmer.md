# Pollination-service apiary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/100-pollination-service-apiary-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — and the apiary half is much stronger than the pollination half. An Apiary desk with Hives, Bloom, Forage, Pollination and Siting tabs exists (`src/_astro/src/components/game/apiary-desk.tsx:35-43,830-953`), a farmstead Apiary card shows hives/in-bloom/needs-attention (`src/_astro/src/components/game/farm-board.tsx:360-404`), and the Bloom tab publishes dated bloom windows with a mown-forage blackout (`:438-567`). But the Pollination tab is still the weakest surface: it lists overlap rows and raw contract records by regex on id/kind (`apiary-desk.tsx:660-733`), the `ApiaryHive` projection has no `reserved`, `contractId` or `reservedUntilDay` field (`src/_astro/src/game/apiary-plan.ts:41-81`), and there is no offers board, no reserved-versus-free split, no booking-fee-versus-full-fee ticket and no standing history. The wire itself types `desks.apiary` as `unknown` (`src/_elysia/app/src/protocol.ts:2742`).

## What the prompt asks for

- See one board with open offers, bloom windows, required hives, reserved colonies, fees, delivery dates and buyer standing.
- Accept a contract that fits living colonies, understanding that reserved hives cannot serve another field or a honey flow.
- Place hives inside the bloom window, record delivery evidence, and see the fee and standing effect of a miss.
- Distinguish the per-hive fee, the booking-fee fallback and the moment the full pollination fee settles.
- Keep hives alive and strong through the contract; a weak hive still occupies its reservation.
- Close a contract, read the standing change and be ready for the next bloom, without double-crediting a field or fee.
- An Apiary card and Pollination board, Contracts tab with Offers / Active / History / Standing, bloom strip per field, colony reservation list, suggestion cards, journal and inbox results.
- Full keyboard path, non-colour status, units ("6 hives", "$42/hive", "bloom day 148-162"), text summaries, reduced motion, first-use glossary.
- Confirm dialog that names field, bloom window, hives reserved, fee and booking-fee fallback; in-dialog receipt on accept and settle.
- Rejection copy for too few colonies, missed window, reserved hives, dead colony, duplicate field contract and unavailable release, each kept in the journal.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary card on farmstead + Apiary desk | yes | n/a | no | `farm-board.tsx:360-404` (`ApiaryCard`, aria-label with hives/bloom/attention); `apiary-desk.tsx:830-953`, mounted via `office-dialog.tsx:103-107,270` |
| Pollination board with offers, hives required, fee per hive | no | partial | no | `apiary-desk.tsx:660-733` has only overlap rows and a bare contract list; offers are generic catalog verbs, no fee column |
| Bloom windows with next opening and blackout | yes | partial | no | `apiary-desk.tsx:438-567` (`BloomTab`), `DateWindow` `:487-497`, next-window text `:503-508`, blackout alert `:455-477`; edges labelled estimates `:499-502` |
| Reserved vs free colonies with reservation end date | no | partial | no | `apiary-plan.ts:41-81` `ApiaryHive` has `placement`, `inBloom`, `deliveryBasis` but no reservation fields; `apiary-desk.tsx:200-260` shows only needs chips |
| Accept a contract with hive-count bound and preview | no | partial | no | `apiary-desk.tsx:728` `QuickActions` from `manage_bees` verbs; no accept dialog, no "10 available" bound, no fee preview |
| Delivery evidence / record delivery | partial | partial | no | `apiary-desk.tsx:188-195` shows `Delivery basis` and `Settlement risk` per hive; `:690-705` per-hive overlap; placing is a generic `manage_bees` action |
| Booking fee vs full pollination fee ticket | no | no | no | No settlement ticket in `apiary-desk.tsx`; the generic itemised settlement rows at `market-depth.tsx:764-844` are sale receipts, not apiary contracts |
| Hive strength / death during a contract as contract risk | partial | partial | no | `apiary-plan.ts:348-408` `hiveNeeds` covers starvation, winter feed, water, mites, queen, splits; none tied to an active contract |
| Standing with events and next threshold | partial | partial | no | `apiary-desk.tsx:171` "Buyer standing" as a single fact; no history, threshold or delta |
| Bloom strip per field on map/field card | partial | n/a | no | `apiary-desk.tsx:513-547` field nectar list by id and crop; no strip on `farm-board.tsx` or field card |
| Alerts: bloom soon, too few colonies, sick reserved hive | partial | partial | no | `suggestions.ts:280-300` "Check the hives", `:341-356` "Renotify the apiary"; no contract-window or reservation warning |
| Night hive-move card with distance, timing, labour | no | partial | no | Generic work orders (`work-orders-desk.tsx:226-496`) and crew panel; no hive-move-specific card |
| Empty state that teaches colonies | partial | n/a | no | `apiary-desk.tsx:384-395` "No hives yet. Place a hive near bloom…"; pollination tab says no overlap published `:680-684`, not offer-aware |
| Glossary for bloom window, booking fee, standing | no | no | no | `glossary.ts` has `standstill`, `varroa-treatment-window` but no pollination/booking-fee/hive-reservation entries |
| AI contracts view of calls and rejected codes | no | no | partial | AI cockpit is a raw job/log stream (`job-list.tsx:26-71`); no apiary-specific grouping |

## Gaps

- `src/_elysia/app/src/protocol.ts:2742` — `readonly apiary?: unknown;` keeps the desk off the typed wire contract, so the UI can only parse defensively (`apiary-plan.ts:342-347,517-541`).
- `src/_astro/src/game/apiary-plan.ts:41-81` — `ApiaryHive` contains no `reserved`, `contractId` or `reservedUntilDay`; a hive committed to a field is visually identical to a free hive, and honey actions cannot be shown as blocked (`apiary-desk.tsx:111` "Honey" is just a kg fact).
- `src/_astro/src/components/game/apiary-desk.tsx:671-674` — contracts are found by `/contract|pollinat|apiary/i.test(kind + id)` and printed as id + label at `:718-726`; the record's hives, fee, delivery day and settlement are never opened.
- `src/_astro/src/components/game/apiary-desk.tsx:904-927` — the tablist sets `role="tab"`/`aria-selected` but has no arrow/Home/End key handling, unlike the herd page (`animals-desk.tsx:1961-1979`); a keyboard user must Tab through every tab.
- `src/_astro/src/components/game/apiary-desk.tsx:60-76` — `Chip` encodes state by tone colour only (`TONE_CHIP`), with no icon or word for reserved/delivered/missed/standing.
- No booking-fee fallback or full-settlement ticket anywhere in `src/_astro`; no contract settlement line distinguishes the two.
- `src/_astro/src/game/apiary-plan.ts:119-124` — `PollinationRow` carries only `colonyId`, `bloomOverlapDays`, `deliveryBasis`, `settlementRisk`; no fee, blooms required per acre or reservation end.
- `src/_astro/src/game/apiary-plan.ts:555-559` — `apiaryChannel` explicitly reports that the NPC arena shares elevator/contractor capacity only and moves no pollination contracts; a neighbour-driven offer board cannot be fabricated.
- `src/_astro/src/game/suggestions.ts:103-459` — no suggestion card for a bloom opening in N days with hives required; the deadline card `:436-446` is generic.
- `src/_astro/src/game/glossary.ts` — no "booking fee", "hive reservation" or "pollination contract" entry, so the prompt's first-use teaching cannot be invoked.

## Proposed UX

- **Pollination board (top of the Pollination tab):** open offers as cards with field and crop, bloom window (dates + "opens in N days"), hives required, fee per hive, booking-fee share and a fit line "10 living colonies; 6 required — 4 free after this". Accept and Decline are separate buttons; the accept dialog names exactly which colonies it reserves.
- **Contracts tab:** Active contracts as an accepted → bloom open → delivered → settled timeline with the reserved colony list, field seam, delivery date and fee line; History keeps closed contracts with settlement and standing delta; Standing lists buyer band, each event (on-time delivery, missed window, cancellation) with its delta, and the next threshold. All are text rows, reusing the `Timeline`/`LedgerTable` patterns already used by the Programs desk (`programs-desk.tsx:158-210,110-156`).
- **Colonies view:** reserved and free hives side by side; a reserved hive shows contract and end day; a hive that dies mid-contract becomes an amber "contract short — replace while window open" row. The existing `HiveCard` (`apiary-desk.tsx:200-260`) and `hiveFacts` (`:98-198`) supply the data.
- **Settlement ticket:** per-hive fee × hives; booking-fee fallback if no delivery; any adjustment; net; every row marked settled or estimate. Reuse the itemised settlement rows from `market-depth.tsx:764-844` and show the same ticket in the inbox entry.
- **Bloom strip on the field card:** a thin dated bar with "hives needed 6 of 10 reserved" and a mown-forage blackout hatch, derived from `fieldBloomRows` (`apiary-plan.ts:101-108`), not a new data source.
- **Primary flow:** map Apiary card → Apiary desk → Pollination tab → offer → accept preview (field, window, hives reserved, fee, fallback, standing risk) → accept → Active contract → deliver at bloom → settlement ticket → standing update.
- **Empty state:** "No pollination offers yet. Keep a stand of colonies and watch the bloom calendar; offers arrive when a nearby field nears bloom."
- **Plan queue:** stage "move hives → record delivery → inspect → settle" per contract in `PlanTray` (`plan-tray.tsx:15-125`) with a resume chip when a step waits.
- **Glossary + suggestions:** add booking fee, bloom window, hive reservation and standing entries to `glossary.ts`; add a "bloom opens in N days — 6 hives required" suggestion in `suggestions.ts` that opens the offer card.

## Data and server needs

- Type `desks.apiary` in `protocol.ts:2742` with per-hive `contractId`, `reservedUntilDay`, `placement`, strength and a standing band + history rows; keep `redactSeeds` (`observation.ts:269-278,5474`) applied — colony ids, bloom days, hive counts and cents must survive, seeds must not.
- Publish offers with field, crop, bloom window, `hivesRequired`, `feePerHiveCents`, `bookingFeeShare` and eligibility; publish accepted contracts with delivery day and settlement lines (deposit / final / refund).
- Add delivery evidence (day, hives delivered, condition) to the contract record and the inbox entry so the journal can explain a missed window.
- Project field bloom and hives-needed-per-acre into the field observation (`apiary-plan.ts:101-108`) so a strip can be drawn on the map/field card.
- Add guided catalog verbs for `offers`, `accept_contract`, `inspect_contracts` under `manage_bees`, with offer and field pickers instead of typed ids; labels via `toolLabel` (`tool-labels.ts:51-67`).
- No new desk is required: the Pollination tab and the shared action dialog (`action-dialog.tsx:115,492`) are enough once the data is projected.

## Accessibility

- Keyboard path: map → Apiary card (`farm-board.tsx:360-404`) → Apiary desk → Pollination tab → offer → accept dialog → Confirm; focus trapped and restored by `use-focus-trap.ts:7-58`.
- Add arrow/Home/End handling to the apiary tablist (`apiary-desk.tsx:904-927`), mirroring `animals-desk.tsx:1961-1979`; add `tabIndex={selected ? 0 : -1}`.
- No colour-only status: reserved, delivered, missed and standing each get an icon and a word; replace tone-only `Chip` (`apiary-desk.tsx:60-76`) with "Reserved — Orchard A", "Delivered", "Missed", "Warm".
- Units everywhere: "6 hives", "2.5 hives/acre", "$42/hive", "bloom day 148–162"; `FactGrid` already uses tabular figures (`apiary-desk.tsx:78-95`).
- Bloom strip and contract timeline need text summaries and a table toggle; the `DateWindow` component (`apiary-desk.tsx:487-497`) is a starting point.
- Reduced motion removes map fly-to and count-ups; numbers appear final (`juice.ts:4-16`, `:18-33`).
- 360 px: offers stack one card per field, contract timeline scrolls inside itself, settlement ticket wraps columns; targets ≥44 px.
- 8th-grade copy with first-use glossary entries for bloom window, hive reservation, booking fee and standing.
- Names match visible content: "Accept contract", not `accept_contract`; raw `colonyId` in font-mono (`apiary-desk.tsx:221,689`) should be accompanied by "Hive 7 — strong — Orchard A".

## Player mental model and learnability

- **Prerequisites:** crops need pollinators at bloom; bees are animals that can weaken or die; a hive can only be in one place.
- **Likely misconception:** a contract is free money and hives can serve two fields. The offer card must show reserved colonies and the hive-per-acre requirement, and the field seam must show where those hives actually are.
- **First success:** accepting a small offer, delivering hives during bloom and seeing the fee settle — the Bloom tab already teaches the timing cue (`apiary-desk.tsx:503-508`).
- **Teaching order:** read the bloom → count living hives → accept → deliver → inspect → settle → standing.
- **Safe practice:** practice mode with a forgiving offer; the accept preview can be cancelled; delivery rehearsed on a non-paying field; `action-dialog.tsx:264` keeps a dirty draft out of the ledger.

## Usability risks

- **Fee read as guaranteed** - prevention: separate full pollination fee from booking-fee fallback and state the delivery condition on the offer card; recovery: the settlement ticket shows which one paid and why.
- **Reserved hives look available** - prevention: mark each reserved hive with contract and end day; recovery: the contract card links to each reserved hive.
- **Missed bloom blamed on weather** - prevention: timeline shows delivery deadline and days elapsed; recovery: standing history names the missed window.
- **Trust risk — standing changes without explanation** - prevention: every change lists event and delta; recovery: the history table shows the full sequence (today only a single `Buyer standing` fact at `apiary-desk.tsx:171`).
- **Hive-count field accepts more hives than owned** - prevention: bound to living unreserved colonies with "10 available" beside it; recovery: clamp and offer a split.
- **No settlement date shows a blank cell** - prevention: "settlement pending — date not published"; recovery: standing history shows what has posted.
- **Disabled Place hives with no visible reason** - prevention: "no free colonies — 4 reserved to Orchard B"; recovery: hive list shows each colony and its block so one can be freed.

## Emotional experience and pacing

- **Before:** anticipation as the bloom strip turns green and offers arrive.
- **During:** careful planning — enough hives, the right field, the right week — with a small thrill when the truck leaves at night.
- **After:** pride when a grower's field sets fruit and the fee posts; a sting when a contract is missed.
- **Peak and ending:** first full pollination settlement (juice 3, rare and player-caused); end-of-year standing is the ending (juice 0, evidence surface).
- **Feeling to remove:** trappedness. A bad contract must still show its term and the next valid move, not a dead button.

## Juice and feedback moments

- **Contract accepted** (level 3): field seam and reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Hives delivered at bloom** (level 2): hive pins land on the field and the delivery chip flips to done; reduced motion: chip and count only; sound: soft engine hum, opt-in.
- **Settlement posted** (level 2): ticket lines fill and net counts to the settled value; reduced motion: final ticket; sound: coin settle, opt-in.
- **Missed window** (level 2): calm amber card with missed date and standing effect; reduced motion: static card; sound: one low note, opt-in.
- Decision surfaces (offer, accept preview) stay at level 1 per `juice.ts:11-15`.

## Open questions

- Should the player negotiate the hive count, or is the offer fixed and the skill purely in matching colonies?
- How visible should the pollination yield effect on the grower's field be to the player — their score or the neighbour's? `apiary-plan.ts:555-559` currently says no supply pressure is modelled.
- Should standing be one number or a set of buyer relationships?
- When is the right teaching moment for the booking-fee fallback — before accepting or after a miss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An offer shows field, bloom window, hives required, reserved colonies and fee before acceptance.
- [ ] Reserved hives are visibly unavailable for honey or another field.
- [ ] A delivery miss shows the booking-fee outcome and standing change.
- [ ] The settlement ticket distinguishes booking fee from full pollination fee.
- [ ] A colony that dies during a contract is surfaced as a contract risk.
- [ ] One field is never double-credited for the same bloom.
- [ ] No raw tool name, JSON or id on the Pollination board; pickers labelled by crop, bloom window and fee (`tool-labels.ts:66-67`).
- [ ] Every number (hives, hives/acre, $/hive, bloom days) is bounded, unit-labelled and defaulted; a fee is marked booking or full.
- [ ] Accept dialog shows the deal before Confirm and acceptance/settlement ends in an in-dialog receipt (`action-dialog.tsx:115,492`).
- [ ] Apiary tablist is arrow-key navigable; axe serious/critical clean with the accept dialog open; 360 px has no horizontal overflow.
- [ ] A test names the reservation rule: reserved hives cannot count toward a second field or a honey harvest, and one field is never double-credited.

## Core dependencies (out of scope)

- Per-hive fee, hive-per-acre requirement, pollination sensitivity and booking-fee share are engine calibration; the UI displays outputs only.
- Bloom windows, crop pollination needs and field seams are catalog/engine truth.
- Colony reservation and contract validity are engine rules; the UI surfaces the reserved set and the reason when a contract is refused.
- Release/cancellation is a public-tool capability; if the engine does not expose it, the contract card says so plainly instead of offering a dead button (same honesty as `herd-plan.ts:1128-1131` for guardian dogs).
- The NPC arena currently publishes no pollination-contract pressure (`apiary-plan.ts:555-559`); a neighbour-driven offer board would need engine work and is not designed here.
