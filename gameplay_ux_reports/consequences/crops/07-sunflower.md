# Sunflower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/07-sunflower.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Individual signals exist: bird damage is a field chip (`src/_astro/src/components/game/field-desk.tsx:1556-1558`), pollination dependence and effect strength come from catalog flags (`src/_astro/src/game/crop-plan.ts:566-606`, `src/_astro/src/components/game/crop-desk.tsx:319-322`), and the bin page applies a stricter oilseed heating gate (`src/_astro/src/components/game/storage-desk.tsx:297-313`). But the defining promise of the crop is missing: nothing sells in pounds. `lot-quality.ts` and `market-desk.tsx` are bushel/moisture-oriented (`src/_astro/src/game/lot-quality.ts:94-156`, `src/_astro/src/components/game/market-desk.tsx:1246`), there is no hive-booking stepper with a bloom deadline, no Sclerotinia/dry-bean predecessor card and no specialty-oil gate with a visible reason. A student cannot tell that this crop is weighed and sold differently.

## What the prompt asks for

- Baseline: field id, stand stage/GDD, plant date, hive arrangement, soil/weed state, Sclerotinia history, seed stock and opening NAV in pounds-based accounting.
- Trigger: out-of-window planting with frost at flowering, no hives, a missed head-rot spray, no harvest by Nov 10, bird exposure or a damp bin.
- Immediate damage: stand/head loss, pollination shortfall, infection pressure, compaction or a lot graded in pounds with moisture and dockage.
- Delayed degradation: planting/yield loss, pollination shortfall, head rot, bird damage, shatter, self-heating and grade decay under bounds and integer pounds.
- Spread: Sclerotinia and pests to neighbouring dry beans and fields, hired hive, shared machines/header, bins and specialty buyers.
- Persistence: failed stands, seedbank, pathogen pressure, lot condition and debts survive the year boundary.
- Observation: late window, frost, head rot, pollination shortfall or self-heating bin with the resolving action.
- Recovery: price replant, hive booking, spray, drying and aeration once, with residual damage and pound accounting intact.
- Refusal: trace the lot at 25¢/lb through spot, contract, specialty-oil, donation and crush.
- Settlement: reconcile seed, N, hive cost, fuel, drying, inventory, cash and NAV exactly once.
- Hive count is a bounded stepper defaulted from bloom acreage with cost and pollination lift previewed together; harvest date constrained to Oct 1-Nov 10 with an override spelling out shatter risk.
- Every receipt shows pounds × ¢/lb and never a bushel conversion; specialty-oil rows disabled with their gate in text and a fallback selectable.

## Current UX support

Legend: yes = dedicated player surface; partial = generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD, stand, head count, moisture | partial | partial | no | GDD `src/_astro/src/components/game/field-desk.tsx:225-233`; `StandCard` `src/_astro/src/components/game/field-stand-card.tsx:440-541` |
| Hive card: hives, bloom date, pollination boost, bee window | partial | partial | no | pollination flag/effect `src/_astro/src/components/game/crop-desk.tsx:319-322`; `pollinationFactor`/`hiveRisk` `src/_astro/src/game/crop-plan.ts:286-297` |
| Hive booking stepper with cost and deadline | no | no | no | generic `hire-contractor` `src/_astro/src/game/action-catalog.ts:755-762`; no hive stepper |
| Sclerotinia card / dry-bean predecessor | no | no | no | rotation verdict `src/_astro/src/components/game/crop-desk.tsx:1894-1911`; no Sclerotinia surface |
| Bird exposure band and loss to date | partial | partial | no | `birdDamagePct` chip `src/_astro/src/components/game/field-desk.tsx:1556-1558` |
| Harvest window / shatter risk / pound estimate | no | no | no | readiness moisture is a percentage `crop-desk.tsx:2086-2123`; no pound estimate |
| Oilseed self-heating bin | partial | partial | no | stricter oilseed heating gate `src/_astro/src/components/game/storage-desk.tsx:297-313` |
| Pound-based lot / price / ticket | no | no | no | `lot-quality.ts:94-156` uses moisture/dockage in bushel idiom; `market-desk.tsx:1246` |
| Specialty-oil gate with disabled reason and fallback | partial | partial | no | `settle-specialty` `action-catalog.ts:779-784`; `buyerComparison` `lot-quality.ts:345` |
| Plant / spray / harvest / dry / donate verbs | partial | yes | no | `action-catalog.ts:159`, `:235`, `:264`, `:834`, `:826` |
| Sale gate with grade and discounts | yes | partial | no | `SaleGateBanner` `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`; `lot-quality.ts:57-182` |
| Work orders / crew / header requirement | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77` |
| In-dialog receipt with pounds and ¢/lb | no | no | no | receipt stage `src/_astro/src/components/game/action-dialog.tsx:1043-1085` has no unit stamp |
| Year-boundary carry-over of pressure/interval | no | no | partial | current History `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |

## Gaps

- No pound accounting. `lot-quality.ts` models moisture discount, dockage and buyer standing (`:94-156`, `:345`), and `market-desk.tsx` passes `grainMoistureGates` (`:1246`), but there is no lb total, ¢/lb price or 2,200 lb/ac ceiling label; a sunflower lot would be read as grain.
- No hive booking control. Pollination dependence is a catalog flag (`crop-desk.tsx:319-322`) and a factor (`crop-plan.ts:286-297`), but no stepper defaults from bloom acreage, shows cost/lift together or enforces a bloom deadline.
- No Sclerotinia card. The crop desk has a generic rotation verdict (`crop-desk.tsx:1894-1911`) that names interval and consecutive years, but nothing names the dry-bean predecessor or a timed grade effect.
- Bird damage is a chip (`field-desk.tsx:1556-1558`) with no exposure band, date or loss-to-date history.
- Self-heating is a maintenance flag in `storage-desk.tsx:297-313`, not a lot-level "self-heating risk" card with an airflow action before sale.
- Specialty oil is a settlement verb (`action-catalog.ts:779-784`), not a visible gate with identity requirements on disabled rows; fallback to crush/donation is not exposed as a selectable row.
- Raw ids print as labels (`lot.lotId` `storage-desk.tsx:190`); the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`); buttons are 28 px (`button.tsx:25`).

## Proposed UX

**Mode presentation.** Guided Farm shows the hive and head-fill cards at level 2 and the oil ticket in pounds at level 3; the "lb" unit is text in every label and accessible name, so removing motion or sound never removes the accounting. Manual exposes plant, spray, harvest, dry and specialty settlement as level-1 schemas (`src/_astro/src/game/action-catalog.ts:159`, `:235`, `:264`, `:834`, `:779`), with the bee hazard and specialty gate as inline text. The AI cockpit shows field jobs, pollination deltas and rejected codes in status and log views (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Crops desk → sunflower field page; header shows stage, GDD to 1,200, stand, head count, moisture, N/weed pressure and the bird-damage chip with a band and loss to date.
- **Hive card (new, reuse `hire-contractor`):** hives as a bounded stepper defaulted from bloom acreage, cost and pollination lift previewed together, bloom date and bee-hazard window; a bloom spray shows its hazard and a conflict flag in the plan queue.
- **Sclerotinia card (new):** pressure band, the dry-bean predecessor named, the two-year rotation interval and the timed grade effect; a spray action inside the timed window with the grade hit bounded but not erased.
- **Harvest card (new control):** harvest date constrained to Oct 1-Nov 10 with an override that spells out shatter risk; the lot is created in pounds with moisture and damage, and the receipt carries "lb" in both visible label and accessible name.
- **Oilseed bin (reuse `StorageDesk`):** moisture, self-heating risk, mould and days held on an oilseed-specific card; an airflow/Dry action appears before sale with the damaged-pound discount kept visible.
- **Sale gate (reuse `SaleGateBanner`, `buyerComparison`, `settle-specialty`):** a specialty-oil row that shows "needs clean, dry seed" while disabled, with crush/donation always selectable at the commodity value; every receipt shows pounds × ¢/lb and never a bushel conversion.
- **Records and plan queue:** stage book hives → spray (outside bloom) → harvest → dry; a conflict with the bee window pauses the plan with a reason in `WorkOrdersDesk`. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-field projection of: GDD target, stand, head count, bloom date, hive count/boost/cost, pollination hazard, Sclerotinia pressure and predecessor crop, bird exposure and loss, and per-lot pounds, moisture, damage grade, self-heating risk and specialty eligibility.
- Publish pound-denominated yield, price and grade on the lot and sale response; current lot views are bushel/moisture-centric (`lot-quality.ts:94-156`). The client cannot convert bushels to pounds.
- Publish a hive-booking input with bloom deadline and cost, and a specialty-gate reason on disabled outlets.
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: Crops desk → sunflower field → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Pollination, Sclerotinia and self-heating are icon + text; pounds appear as "lb" in visible labels and accessible names, never an abbreviation alone.
- Numbers in lb/ac, lb, ¢/lb, % and hives in tabular figures; pounds never silently converted to bushels.
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); hive stepper and pound inputs need 44 px.
- At 360 px field page, hive card and sale gate fit with no horizontal scroll.
- Reduced motion: head-fill animation freezes; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean in sale dialog; disabled specialty row carries its reason as text under the control (`action-inputs.tsx:221-223`).

## Player mental model and learnability

- **Prerequisites:** sunflowers need pollinators and dry seed; the crop is sold by weight; some diseases share hosts.
- **Likely misconception:** "pollination is automatic." The hive card shows the boost as a booked input with a bloom deadline.
- **First success:** seeing head fill improve after hives arrive.
- **Teaching order:** plant → hives → bloom spray caution → Sclerotinia rotation → harvest in pounds → storage self-heating → specialty sale.
- **Safe practice:** Practice mode with hived and unhived fields under the same weather seed.

## Usability risks

- **Pounds misread as bushels** - prevention: every lot, ticket and header says lb and ceiling is labelled; recovery: settlement shows pounds × ¢/lb.
- **Hives arrive after bloom** - prevention: booking card shows bloom date and conflict; recovery: pollination shortfall named.
- **Sclerotinia seems to come from nowhere** - prevention: risk card names the dry-bean predecessor; recovery: rotation history shows chain.
- **Self-heating discovered at sale** - prevention: bin page shows heat risk and airflow action; recovery: dry and keep damaged-pound discount visible.
- **Trust risk: pollination boost charged but read as settled** - prevention: label lift estimate until lot settles (`crop-desk.tsx:2089` pattern); recovery: ticket shows actual seed set and pounds.
- **Disabled specialty outlet hides its gate** - prevention: row reads "specialty oil - needs clean, dry seed" while disabled; recovery: crush stays enabled with commodity price.

## Emotional experience and pacing

- **Before:** delight at the bright field plus oilseed caution.
- **During:** buzz-and-humid-weather tension at bloom; decision surfaces at level 1.
- **After:** satisfaction for a clean pound lot, grimace for a head-rot discount.
- **Peak and ending:** hive arrival at bloom is the peak; specialty-oil ticket is the ending. Remove cuteness, keep the colour.

## Juice and feedback moments

- **Hives arrive** (level 2): hive icon moves to field edge and pollination band lifts; reduced motion: static icon/band; sound: soft buzzing, opt-in.
- **Head fill** (level 2): head dial fills toward settled value; reduced motion: final dial; sound: none.
- **Oil ticket in pounds** (level 3): pounds and ¢/lb settle on one ticket; reduced motion: final ticket; sound: warm tone, opt-in.

## Open questions

- How much of the Sclerotinia rotation should be visible before the dry-bean predecessor is planted?
- Should hive booking be a market-style schedule with scarcity or a simple purchase?
- Does the pound unit need a deliberate lesson or is a labelled ticket enough?
- Can a per-lot self-heating risk be published in time to act before sale?

## Acceptance criteria

- [ ] A student can plant, book hives, harvest and sell by the pound without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Yield, price and tickets are in pounds and ¢/lb, never bushels.
- [ ] Hive card shows boost, cost and bloom deadline.
- [ ] Bloom spray shows bee hazard; dry-bean predecessor raises Sclerotinia visibly.
- [ ] A damp lot shows self-heating risk before sale.
- [ ] Sclerotinia pressure and rotation interval survive year boundary.
- [ ] Hive booking bounded stepper with default, unit and cost/boost previewed together.
- [ ] Disabled specialty-oil outlet shows reason and a fallback remains selectable.
- [ ] Every sale receipt shows pounds × ¢/lb with no bushel conversion.
- [ ] Hive card and sale gate have no horizontal overflow at 360 px and are axe clean.

## Core dependencies (out of scope)

- Pollination response and Sclerotinia pressure are engine models; the UI displays them.
- Pound-based yield, prices, grade discounts and specialty identity gates are catalog/engine truth; the client cannot convert bushels to pounds.
- A hive-booking input and pound-denominated lot/sale projection must be published; without them the UI cannot teach the unit.
- Settlement and NAV are engine settlement; year-boundary carry-over depends on engine persistence, with unpublishable values staying unavailable.
