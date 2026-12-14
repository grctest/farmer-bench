# Pumpkins - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-09-pumpkin.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the produce lot class, the pumpkin guide card (cool-holding band, harvest window, outlets, per-lot clock) and fruit-water harvest copy now exist, but the buyer step before planting, the hand-harvest crew cost preview and the bloom pollination card with hive coverage are still absent, and frost remains a forecast line rather than a countdown.

## What the prompt asks for

- Teach that pumpkins are a contract-gated, hand-harvested, pollination-critical specialty crop, not a grain.
- Make the strongest pollination effect in the game legible: bloom, pollinators, fruit set.
- Show hand harvest as real labour: crew size, hours and cost before commitment, actual hours after.
- Make the holding window urgent: 7-14 days at 10-13 °C, 70-75% RH, chilling injury below 10 °C, no grain-bin logic.
- Cover the contract gate and the direct-market fallback, including a rejection path.
- Provide a pumpkin guide, contract-gate card, pollination card, hand-harvest dialog, cool-holding panel, lot card, Market desk and empty state.
- Show frost risk through flowering and harvest with a countdown rather than a generic weather chip.
- Grade honestly: bruising and immaturity earn less, with the reason on the ticket.
- Keep Guided Farm warm and teaching, Manual precise and quiet, and the AI cockpit sober and observable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the pumpkin guide | yes | yes | no | `ProduceGuideCard` renders the produce-holding and pollination badges, the cool band, harvest window, outlets and stored-lot clock (`crop-desk.tsx:277-376`, rendered `crop-desk.tsx:1263-1267`) from the crop projection (`observation.ts:1924-1982`) and `CropGuide` flags (`crop-plan.ts:534-584`). |
| Contract or buyer step before planting | no | no | no | Plant is the generic form (`action-catalog.ts:44-62`) opened per crop (`crop-desk.tsx:410-419`); the guide card names outlets (`crop-desk.tsx:341-347`) but no plant surface reads a buyer. |
| Plant in the May 10 - Jun 10 window | partial | partial | no | The window appears only after the plant action is chosen in the guided season wizard (`season-plan.ts:104-124`, `crop-season-wizard.tsx:37-52`); the manual plant dialog shows no window (`action-catalog.ts:44-62`). |
| Pollination legible at bloom | partial | partial | no | One risk chip from the field pollination observation (`crop-plan.ts:266-287`, rendered `crop-desk.tsx:1345-1346,1396-1403`), sourced at `observe-alerts.ts:3866-3880`; hives required resolve from `bees.ts:636-662`. Hive coverage exists only in `get_field_status` (`observability.ts:800-819`). |
| Hand harvest with crew and hours | no | partial | no | The engine publishes crew 3 / 8 h/ac / $120/ac (`capacity.ts:174-217`) and the harvest tool returns it (`registry-work-order-harvest.ts:579-598`), but the harvest action asks machine and operator only (`action-catalog.ts:172-181`) and `WorkOrderView` drops the labour (`protocol.ts:1960-1980`); crew booking exists only inside the generic `manage_harvest` form (`harvest-logistics.ts:54-90`). |
| Cool holding band and chilling warning | partial | partial | no | Guide card band and "below 10 °C chills the fruit" (`crop-desk.tsx:324-334`); storage hints and passport flag at `lot-quality.ts:966-1007,446-471`, shown at `storage-desk.tsx:241-360`. The band is a hard-coded mirror (`lot-quality.ts:569-579`), not the catalog the engine reads (`crop-quality.ts:714-722`). |
| Holding clock (elapsed / window / exceeded) | partial | partial | no | Per-lot line on the guide card (`crop-desk.tsx:348-373`) from `produceHoldingWindowStatus` (`crop-quality.ts:737-764`) projected at `observe-views-slices.ts:229-235`; passport "Held" row (`lot-quality.ts:475-485`) and the risk table (`storage-desk.tsx:814-885`). |
| Frost countdown | partial | partial | no | Forecast low band (`field-stand-card.tsx:165-187` from `observe-views.ts:3318-3340`) and a mature-stage pumpkin alert (`observe-alerts.ts:1477-1499`); no countdown, no bloom-stage coverage. |
| Contract delivery and rejection fallback | partial | partial | no | Specialty delivery action (`action-catalog.ts:613-619`), guided haul and settle (`settlement-desk.tsx:306-319`), delivery deadlines (`markets-specialty.ts:88-124`); the 0.8x fallback is a post-harvest alert (`observe.ts:489-505`), not a pre-plant explanation, and no rejection reason sits beside the direct fallback. |
| Grade, bruising and holding age on the lot | partial | partial | no | Days held shows on saleable lots (`market-desk.tsx:623-640,877`, `market-depth.tsx:102-105,171-191`) and grade discount has a reason (`lot-quality.ts:55-62`); `bruisePct` is not in `SALEABLE_LOT_KEYS` (`observation.ts:212-243`). |
| Fruit-water harvest copy | yes | yes | no | `harvestReadiness` explains produce moisture with no drying charge (`crop-plan.ts:816-839`), shown in the harvest-readiness card (`crop-desk.tsx:1586-1678`). |
| Empty state and season review | no | no | no | Catalog empty text is generic (`crop-desk.tsx:1200-1203`), storage says "No grain lots" (`storage-desk.tsx:175`), recap is money/score/decisions (`season-recap.ts:20-41`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

Since the previous report: the produce class and cool-holding card, the holding clock projection and the fruit-water harvest copy are new, so the 15% harvest rule no longer calls a pumpkin too wet. Not counted as evidence: PF-PUMPKIN-07 and PF-PUMPKIN-11 are reported failing identically at HEAD (pre-existing, `tests/unit/entity-readiness/crops-pumpkin.test.ts:460,587`), so the hand-pick and quote seams stay unverified here.

## Gaps

- No buyer step at planting: the Plant dialog is the generic form (`action-catalog.ts:44-62`) and nothing there mentions the direct outlets, the signed contract or the 0.8x fallback that settlement applies (`timing-curves.ts:1041-1065,1102-1111`).
- Per-crop contract terms are missing: `ContractTermsView` carries fee bands, defaults, blacklists and receipts (`protocol.ts:810-819`, `observation.ts:447-465`) but no contract id, volume, price or delivery window for the pumpkin card.
- The guide card's 10-13 °C / 70-75% RH is a mirrored constant (`lot-quality.ts:569-579`) while the engine reads the catalog profile (`crop-quality.ts:714-722`); only holding hours are projected (`observation.ts:1974-1976`), so the card can drift from the band the Night pass prices.
- Hive coverage is not on the dashboard: the field observation publishes factor, shortfall and hives required (`observe-alerts.ts:3866-3880`) but not hives effective, which lives only in the tool output (`observability.ts:803-819`); the apiary desk is `unknown` (`protocol.ts:1033`) rendered as scalar key/values (`neighbours-desk.tsx:287-293,699-740`).
- No produce holding alert: the storage alert list is generated from root holding only (`observe-views-slices.ts:282-295`), so a pumpkin past its 14-day window is silent until the passport is opened.
- Chilling injury is priced and persisted (`crop-quality.ts:832-841,1449-1453`) but not projected: `STORAGE_LOT_KEYS` has no `chillingPct` (`observation.ts:331-360`), so the desk shows the grade `chilled` (`crop-quality.ts:1445`) without a plain reason or a share.
- The holding-window flag still says "sell, dry or move the lot" (`lot-quality.ts:519`) - drying is exactly what a pumpkin must not do.
- The saleable-lot moisture line still applies the 15% grain reason to produce (`lot-quality.ts:92-104`), so an 85% pumpkin lot reads "high moisture: dry or aerate" even though the storage passport is fixed (`lot-quality.ts:416-427`).
- Days held warns only over 180 days (`lot-quality.ts:220-227`), which can never fire against a 14-day window, and bruising has no lot field to display (`observation.ts:212-243`).
- Frost is not joined to the crop: the outlook band (`field-stand-card.tsx:165-187`) and the harvest window (`observation.ts:1941`) never meet, and the pumpkin alert fires only at `mature` (`observe-alerts.ts:1477-1499`), not through bloom.
- The per-lot clock is fed from a storage slice capped at 25 rows (`observe-views-slices.ts:36,169`), so a lot beyond the cap disappears from the guide card.
- Empty states are generic (`crop-desk.tsx:1200-1203`, `storage-desk.tsx:175`) and the recap (`season-recap.ts:20-41`) has no pumpkin, contract or holding outcome.

## Proposed UX

- **Pumpkin guide card** (keep `ProduceGuideCard`, `crop-desk.tsx:1219-1273`): a badge row - Contract or direct, Hand-picked, Pollination strong - the planting window beside the harvest window (both already projected, `observation.ts:1940-1941`), the buyer line ("COOP-3 · 4,000 lb by Oct 18" or "No buyer: direct outlets, 0.8x at settlement"), and the cool band read from the catalog rather than the mirrored constants.
- **Buyer check inside Plant** (explain, never block - the engine deliberately has no hard gate, `timing-curves.ts:1041-1065`): when the plant dialog opens for pumpkin, a top strip lists the three direct outlets with premium and capacity (`markets.json:64-101,151-178`), signed specialty contracts, and the fallback sentence, with two buttons: "Sign a contract" (Market desk) and "Plant for direct sale".
- **Bloom pollination card** on a flowering pumpkin field: bloom stage, hives required (1/ac, `bees.ts:637`), hives effective, fruit-set factor with shortfall (`crop-plan.ts:266-287`), the bee-hazard line when an insecticide landed at bloom (`observe-alerts.ts:1502-1523`) and "Manage bees" / "Book hives" actions. The static badge stays as its guide entry.
- **Hand-harvest preview** in the harvest dialog: crew 3, 8 h/ac, $120/ac (`capacity.ts:177-183`), acres from the field, expected pounds as a labelled estimate (the catalog ceiling is 25,000 lb/ac, `pumpkin.json:59-62`, and is not yet projected), and the weather window. After the pass, actual hours and pounds sit beside the estimate; a crew-less harvest shows the queued state and reason (`registry-work-order-harvest.ts:597-598`).
- **Cool-holding panel** above the lot passport on the storage desk: a temperature/RH reading with the 10-13 °C band and the 10 °C floor drawn as a hard line, a shelf-life bar from elapsed/window (`observe-views-slices.ts:229-235`), the chilling warning with its share, an inline `hold_produce` form (`storage.ts:3099-3104`), and "deliver now" once the window is exceeded.
- **Lot ticket**: carry the passport's fruit-water label (`lot-quality.ts:416-427`) onto the saleable lot, which still says "dry or aerate" (`lot-quality.ts:92-104`), plus a plain reason for `chilled` or `rotted`, bruise percent and days held against the 14-day window instead of the 180-day rule.
- **Market desk**: a pumpkin delivery card listing the signed specialty contract (volume, price, window from `markets-specialty.ts:88-124`), the direct outlets, and on rejection the reason and the direct fallback together.
- **Frost countdown** on the pumpkin field card: "N days to frost risk - forecast low X °C", from the outlook band and the Oct 20 harvest-window end, amber under seven days, always labelled an advisory estimate (`observe-views.ts:3325-3330`).
- **Empty state**: "No pumpkins yet - a specialty crop needs a buyer and a crew", linking Market desk and Hives.
- Primary flow: Crop guide (band, window, outlets) -> Plant with buyer strip -> bloom card with hives -> hand-harvest preview -> cool-holding panel with clock -> delivery or direct sale -> ticket with grade reason.

## Data and server needs

- Project `safe_storage_temperature_c` and `safe_storage_relative_humidity_pct` (or a `produceProfile` block) so the desk band stops mirroring the catalog (`observation.ts:1950-1978`; `lot-quality.ts:569-579`).
- Add `hivesEffective` beside `requiredHivesPerAcre` on the field pollination observation (`observe-alerts.ts:3866-3880`; source `observability.ts:800-819`).
- Type the fields array (`protocol.ts:2009` is `readonly unknown[]`) or add a `FieldView` carrying pollination and the harvest explain block (`observe.ts:881-893`).
- Add `chillingPct`, `bruisePct` and the holding clock to `SALEABLE_LOT_KEYS` (`observation.ts:212-243`).
- Expose hand-harvest labour on `WorkOrderView` (`protocol.ts:1960-1980`) or a harvest-preview route using `capacity.ts:209-217`.
- Extend `ContractTermsView` with per-contract rows and project the specialty delivery deadlines (`protocol.ts:810-819`; `markets-specialty.ts:88-124`).
- Emit a produce holding-window alert, not only the root one (`observe-views-slices.ts:282-295`).
- Include outlet premium and capacity in the crop outlets projection (`observation.ts:1916-1921` carries id, name and channel type only).
- The frost countdown needs no server work: the outlook band and harvest window are already projected.

## Accessibility

- The holding clock is text plus a bar, and the 10 °C floor is named in words next to the number, never color alone.
- Frost reads as days plus temperature text (advisory), with the pumpkin icon, text and color always together.
- Crew size and hours use number inputs with steppers and units (people, hours, $/ac) and inline validation.
- Temperature follows the player's unit while the safety threshold stays named in Celsius.
- Reduced motion replaces fruit-set icons and the pound count-up with a static total and a row highlight.
- The buyer strip and holding panel are keyboard-reachable, focus-managed dialogs, not disabled buttons with tooltips; the risk strip keeps its `aria-label` (`crop-desk.tsx:1399`).

## Player mental model and learnability

- **Prerequisites:** the student has managed a pollination-dependent crop and a contract, and knows a crew costs hours.
- **Likely misconception:** pumpkins store like grain. The 85% fruit water and the 10 °C floor must appear together once, so neither reads as "too wet" nor as "warmer is safer".
- **First success:** sign one buyer, plant in the window, get fruit set with hives, hand-pick a small block and deliver inside the 14-day window.
- **Teaching order:** buyer and outlets, planting window, bloom and hives, hand crew, cool holding and the chilling floor, delivery or direct market.
- **Safe practice:** every preview shows cost before commitment, holding versus immediate delivery can be compared without a penalty, and the holding clock is visible on the guide card before any lot exists.

## Usability risks

- **Planting with no buyer** - prevention: the buyer strip in the plant dialog; recovery: outlets plus the fallback sentence with a link to the Market desk.
- **Holding too cold** - prevention: the 10 °C floor line on the panel and a chilling flag in the passport; recovery: "move to 10-13 °C or deliver" with the chilling share in dollars.
- **Trusting a contract delivery** - prevention: volume, window and grade on the delivery card before the truck leaves; recovery: a rejection shows the reason and the direct fallback together.
- **Believing the 15% moisture rule** - prevention: fruit-water copy on the saleable lot as well as the storage passport (`lot-quality.ts:92-104` is the remaining grain-logic line); recovery: the ticket explains that 85% is maturity.

## Emotional experience and pacing

- **Before:** late-spring energy with a buyer errand; the guide card should make the contract feel like an opportunity rather than paperwork.
- **During:** three clocks - bloom, frost and holding - so the field card shows the bloom card once and turns the frost countdown amber near October.
- **After:** either a delivered contract or a direct-market scramble, both ending on a number and a reason.
- **Peak and ending:** the first loaded hand harvest is the peak; the contract delivery ticket is the ending. Remove the feeling that holding is free - today the storage desk shows no pumpkin clock unless the passport is opened.

## Juice and feedback moments

- **Fruit set** (level 3): the pollination chip moves from estimate to settled at bloom and a row of small pumpkin glyphs fills under the bloom header; reduced motion: the number and a fruit icon; sound: none.
- **Hand harvest** (level 2): the crew row advances and the pound total counts to the settled pounds; reduced motion: final total with a row highlight; sound: opt-in soft thump.
- **Holding clock** (level 1): the shelf-life bar drains and turns amber at 70% and red at the window; reduced motion: static "5 / 14 d" text; sound: none.

## Open questions

- How much holding time should a student get to feel the window without being trapped by it?
- Is a contract required for too long, or should a direct outlet be available from the first pumpkin - and what should the player be told when pumpkin is strictly sold yet settles at the fallback (`timing-curves.ts:1069-1074,1102-1111`)?
- Do players read the bruising grade, or only the final price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands before planting that pumpkins need a buyer and hand labour.
- [ ] Pollination status, hive coverage and fruit set are visible through flowering.
- [ ] The hand-harvest dialog previews crew cost and expected pounds, and compares them with the actuals.
- [ ] Holding past the window or below 10 °C produces a clear, explained loss with its share.
- [ ] A bruised or immature lot earns less with the reason shown on the ticket.
- [ ] A contract rejection offers a direct-market fallback.
- [ ] A frost countdown is visible through bloom and harvest and is labelled advisory.

## Core dependencies (out of scope)

- The strongest-pollination yield model and its hive-density calibration.
- Produce holding and chilling-injury calibration: now priced in the engine (`crop-quality.ts:795-844`), but the catalog values are provisional and unverified (`grain-handling.json:3`).
- Contract settlement pricing and direct-market pricing for the pumpkin channels.
- Hand-labour capacity and crew costing in the scheduler.
- A produce size/grade model for bruising beyond the harvest handling stamp (`crop-quality.ts:897-913`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - field risk chips
- **Still open** (this report's own Gaps):
  - No buyer step at planting: the Plant dialog is the generic form (`action-catalog.ts:44-62`) and nothing there mentions the direct outlets, the signed contract or the 0.8x fallback that settlement applies (`timing-curves.ts:1041-1065,1102-1111`). - still open
  - Per-crop contract terms are missing: `ContractTermsView` carries fee bands, defaults, blacklists and receipts (`protocol.ts:810-819`, `observation.ts:447-465`) but no contract id, volume, price or delivery window for the pumpkin card. - still open
  - The guide card's 10-13 °C / 70-75% RH is a mirrored constant (`lot-quality.ts:569-579`) while the engine reads the catalog profile (`crop-quality.ts:714-722`); only holding hours are projected (`observation.ts:1974-1976`), so the card can drift from the band the Night pass prices. - still open
  - Hive coverage is not on the dashboard: the field observation publishes factor, shortfall and hives required (`observe-alerts.ts:3866-3880`) but not hives effective, which lives only in the tool output (`observability.ts:803-819`); the apiary desk is `unknown` (`protocol.ts:1033`) rendered as scalar key/values (`neighbours-desk.tsx:287-293,699-740`). - still open
  - No produce holding alert: the storage alert list is generated from root holding only (`observe-views-slices.ts:282-295`), so a pumpkin past its 14-day window is silent until the passport is opened. - still open
  - Chilling injury is priced and persisted (`crop-quality.ts:832-841,1449-1453`) but not projected: `STORAGE_LOT_KEYS` has no `chillingPct` (`observation.ts:331-360`), so the desk shows the grade `chilled` (`crop-quality.ts:1445`) without a plain reason or a share. - still open
  - The holding-window flag still says "sell, dry or move the lot" (`lot-quality.ts:519`) - drying is exactly what a pumpkin must not do. - still open
  - The saleable-lot moisture line still applies the 15% grain reason to produce (`lot-quality.ts:92-104`), so an 85% pumpkin lot reads "high moisture: dry or aerate" even though the storage passport is fixed (`lot-quality.ts:416-427`). - still open
  - Days held warns only over 180 days (`lot-quality.ts:220-227`), which can never fire against a 14-day window, and bruising has no lot field to display (`observation.ts:212-243`). - still open
  - Frost is not joined to the crop: the outlook band (`field-stand-card.tsx:165-187`) and the harvest window (`observation.ts:1941`) never meet, and the pumpkin alert fires only at `mature` (`observe-alerts.ts:1477-1499`), not through bloom. - still open
  - The per-lot clock is fed from a storage slice capped at 25 rows (`observe-views-slices.ts:36,169`), so a lot beyond the cap disappears from the guide card. - still open
  - Empty states are generic (`crop-desk.tsx:1200-1203`, `storage-desk.tsx:175`) and the recap (`season-recap.ts:20-41`) has no pumpkin, contract or holding outcome. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
