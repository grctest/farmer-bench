# Honey bees - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/09-honey-bees.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The apiary desk is one of the richer observation surfaces: hive cards show health, population, honey kg, mite level with a season factor, queen status, syrup reserve, winter-feed deficit, stored grade with storage loss, smoke taint, siting/drift factors and buyer standing (`src/_astro/src/components/game/apiary-desk.tsx:98-196`), with tabs for Hives, Bloom, Forage, Pollination and Siting (`:35-42`). But every action funnels through a single generic `manage_bees` catalog entry (`src/_astro/src/game/action-catalog.ts:1098-1103`); there is no treatment picker with withdrawal days, no harvest-supers picker, no requeen/split gate and no contract accept button with a disabled requirement. The player can read a colony's condition but cannot perform the skilled recovery the prompt describes.

## What the prompt asks for

- See the baseline: colony ids, population, health, mite level, syrup and winter feed, queen status, withdrawal, siting/forage, contracts, honey lots and high-water mark.
- Name the trigger: skipped feed, late mites, ignored queen failure, a hive moved near spray, smoke/wet storage or no winter ration.
- Feel the first effect: health, population, mites, feed, queen, taint, contract state and liability change visibly.
- Watch it compound: mite damage above threshold, dearth/starvation, queenless decline, population loss and winter debt under visible bounds.
- See it spread: nearby colonies, pollination crops, neighbour beekeepers, honey buyers, spray work orders and shared labour.
- Find it again after the year boundary: mites, taint, grade, winter survival, high-water ids, contract history and buyer standing.
- Act on a first warning naming cause, severity, colony ids, deadline and enabling action.
- Recover at a real cost: feed, treat within withdrawal, requeen, split, reposition, clean storage, harvest after withdrawal.
- Face the buyer: tainted, grade C, processing honey and weak stocks are discounted or refused at every outlet.
- Reconcile pollination fees, honey sales, feed/treatment costs, liabilities and NAV exactly once.
- Keep `B-<n>` ids in technical detail only; pickers show health and hive, not an id alone.
- Keep honey grade an estimate until settlement; a missing mite count says "not sampled", not zero.

## Current UX support

Legend: yes = a dedicated player surface exists today; partial = reachable through a generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary header: colonies, health, honey, winter risk | yes | partial | no | `apiarySummary` `src/_astro/src/game/apiary-plan.ts:409-431`; `ApiaryDesk` `src/_astro/src/components/game/apiary-desk.tsx:366-433` |
| Colony card: population, health, mite band, queen, feed | yes | partial | no | `hiveFacts` `apiary-desk.tsx:98-196`; `hiveNeeds` `apiary-plan.ts:348-403` |
| Mite card: load vs threshold, season curve, withdrawal | partial | partial | no | `miteLevel` + `varroaSeasonFactor` `apiary-desk.tsx:114-119`; `MiteDynamicsReadout` `apiary-plan.ts:32-34`, `:205-216` |
| Queen status and requeen / split gate | partial | no | no | `queenStatus` `apiary-desk.tsx:120`; `splitBlockers` `:349-356`; no requeen/split verb `action-catalog.ts:1098-1103` |
| Feed / syrup / winter ration with bounded quantity | partial | partial | no | syrup reserve, winter deficit `apiary-desk.tsx:129-139`; generic `manage_bees` `action-catalog.ts:1098-1103` |
| Siting / forage / drift exposure | yes | partial | no | `forageIndex`, `sitingHazardFactor`, `driftExposureFactor` `apiary-desk.tsx:157-190`; Forage and Siting tabs `:40-42` |
| Pollination contract: required colonies, deadline, accept | partial | partial | no | `pollinationRows` `apiary-plan.ts:517-533`; contract records `apiary-desk.tsx:671-720`; no accept button |
| Honey lots: grade, storage quality, taint, buyer standing | partial | partial | no | `storedGrade`, `storageLossPct`, smoke taint `apiary-desk.tsx:148-196`; `buyerComparison` `src/_astro/src/game/lot-quality.ts:345` |
| Treatment picker with withdrawal and harvest lockout | no | no | no | single `manage_bees` verb `action-catalog.ts:1098-1103`; withdrawal shown only as a need `apiary-plan.ts:372-379` |
| Harvest supers picker and graded lot receipt | no | no | no | no harvest verb in `action-catalog.ts`; `QuickActions` only prefills colony id `apiary-desk.tsx:276-306` |
| Sale gate: grade, oversupply, refusal, release | partial | partial | no | `saleGate` `src/_astro/src/game/herd-plan.ts:855`; `MarketDesk` `src/_astro/src/components/game/market-desk.tsx:1273` |
| Work orders / shared spray coordination | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77`; spray verbs `action-catalog.ts` crop domain |
| Preview + receipt with grade and withdrawal | partial | partial | no | `Stage` `src/_astro/src/components/game/action-dialog.tsx:115`; receipt `:1043-1085` |
| Year-boundary carry-over of mites/taint/grade | no | no | partial | History tab `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |
| Empty state with prerequisite | yes | n/a | n/a | "No hives yet. Place a hive near bloom..." `apiary-desk.tsx:385-391` |

## Gaps

- One generic action owns everything. `manage_bees` has no `fixedArgs` or `extraInputs` (`action-catalog.ts:1098-1103`), so feed, treat, requeen, split, move and harvest are untyped schema fields rather than player chores with labelled inputs.
- Withdrawal is observable but not a gate. `hiveNeeds` produces a withdrawal need (`apiary-plan.ts:372-379`) and `apiary-desk.tsx:223-225` shows a winter chip, but no harvest button is disabled with days remaining and a release date.
- No treatment product picker: the apiary desk shows `miteLevel` and season factor (`apiary-desk.tsx:114-119`) and `treatmentWindowOpen` (`apiary-plan.ts:213`), but the player cannot choose a product, see its withdrawal days or preview the mite band after treatment.
- Requeen and split are not verbs. `splitBlockers` (`apiary-desk.tsx:349-356`) and queen status (`:120`) are displayed, but `QuickActions` (`:276-306`) only prefills a colony id into the single generic tool.
- Contract acceptance has no button. `pollinationRows` (`apiary-plan.ts:517-533`) and contract records (`apiary-desk.tsx:671-720`) are read-only; there is no disabled "Accept" row naming colonies required and the booking-fee-only outcome.
- Honey grade is stored, not quoted. `storedGrade` and `smokeTaintPct` (`apiary-desk.tsx:148-196`) are historical readings; no sale preview stamps an estimate and the final buyer grade on one ticket.
- Raw ids are used as labels: `hive.colonyId` in monospace (`apiary-desk.tsx:221`, `:554`, `:639`), contrary to the prompt's technical-detail-only rule.
- Action buttons are 28 px (`button.tsx:25`, `apiary-desk.tsx:305`), below the 44 px target; the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`).

## Proposed UX

**Mode presentation.** Guided Farm keeps the apiary desk at level 2, with a level-3 harvest or first supers beat and a quieter tone for a dead colony; every readout is text-and-icon so sound-off play loses nothing (`src/_astro/src/components/game/apiary-desk.tsx:98-196`). Manual exposes the single `manage_bees` verb (`src/_astro/src/game/action-catalog.ts:1098-1103`) and contract/settlement tools at level 1, with inline validation and no ambient hum. The AI cockpit shows bee-management calls, deltas and rejected codes in the log/timeline (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1. Autonomy labels remain legible (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Apiary desk; header shows colonies, average health, honey kg, winter high-risk count and `forageMeanPct` already computed by `apiarySummary` (`apiary-plan.ts:409-431`).
- **Colony card (reuse `hiveFacts`, `hiveNeeds`):** population, health, mite band with season factor, queen status, feed reserve and winter deficit, syrup kg, stored grade and smoke taint. Each need from `hiveNeeds` becomes an amber chip with a one-tap enabling action, and a missing reading says "not sampled" or "not measured".
- **Mite / queen card (new):** load against threshold with the season curve, a "Treat mites" action whose picker lists products with withdrawal days and the harvest lockout, and a preview showing the mite band after. Requeen is one tap from this card with a recovery window; Split opens only when `splitBlockers` are empty (`apiary-desk.tsx:349-356`) and lists blockers on disabled rows.
- **Forage / siting card (reuse Forage and Siting tabs):** forage index, drift exposure factor and bloom overlap; "Move hives" uses a destination picker showing forage and drift exposure, with spray coordination as a dated work order.
- **Pollination card (reuse `pollinationRows`, `ContractBook`):** each offer shows colonies required and delivery deadline; "Accept" stays disabled with the requirement in text; the booking-fee-only outcome is named before commit.
- **Honey card and sale gate (reuse `SaleGateBanner`, `buyerComparison`):** lots with grade, kg, storage quality and taint risk; harvest is blocked during withdrawal with days remaining and release date on the button; the sale preview shows grade × kg × price, the final ticket shows settled grade and buyer standing.
- **Records and plan queue:** stage feed → treat → requeen → move → harvest; a skipped treatment or spray conflict appears in `WorkOrdersDesk`. No new desk is needed - the apiary desk, market desk and work-orders desk already exist.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-colony projection of: population trend, mite load and threshold, treatment window and withdrawal until date, queen status/recovery window, split blockers, syrup/winter-feed deficit, forage index, siting/drift factors, bloom overlap, contract requirement and fee-only outcome, stored grade, storage temp/humidity and smoke taint.
- Publish a product-level treatment result (mite band after, withdrawal days) and a harvest result (supers, kg, grade) on receipts; the apiary desk currently has only settled historical facts (`apiary-desk.tsx:98-196`).
- Keep `B-<n>` ids in a technical detail expander, and use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve the autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: colony list → apiary tablist (`apiary-desk.tsx:38-42`) → card → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Mite band, queen, taint and withdrawal are icon + text; the mite band is a number with the threshold in words, not a colour band.
- Numbers in kg, lb, %, days and dollars with `tabular-nums` (`apiary-desk.tsx:98-196`); a missing mite count reads "not sampled", not zero.
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); treat and harvest buttons need 44 px.
- At 360 px colony cards and the honey card stack; `FactGrid` and `LineTable` need a one-column fallback.
- Reduced motion: colony population chart settles instantly; no flashing on swarm or spray; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with treatment and contract dialogs open; "Treat mites" accessible name matches visible label and includes the product.

## Player mental model and learnability

- **Prerequisites:** bees need forage, feed and mite control; a queen drives the colony; honey is graded.
- **Likely misconception:** "bees look after themselves." The colony card shows mites, feed and queen declining before collapse, so the slope is visible.
- **First success:** a first honey harvest at B grade or better.
- **Teaching order:** feed → mites → queen → siting/forage → pollination → harvest/storage → winter → hive sale/disposal.
- **Safe practice:** Practice mode with hived and unhived fields under the same weather seed; treatment previewed with withdrawal.

## Usability risks

- **A mite count below the alert is trusted** - prevention: mite card shows season curve as well as threshold; recovery: treat early.
- **A pollination contract is accepted without delivery** - prevention: card shows colonies required and the booking-fee-only outcome; recovery: deliver or renegotiate.
- **Smoke-tainted honey is sold as premium** - prevention: storage card shows taint and grade; recovery: clean and accept downgrade.
- **Trust risk: honey grade is an estimate until the buyer settles** - prevention: label the estimate; recovery: ticket shows final grade and standing.
- **Harvesting during withdrawal taints the lot** - prevention: harvest disabled with withdrawal days and release date; recovery: locked lots and grade risk shown on the honey card.
- **Disabled options with no visible reason** - prevention: keep requeen/split/contract rows listed with blockers under the control (`action-inputs.tsx:221-223`); recovery: resolve from the same card.

## Emotional experience and pacing

- **Before:** curiosity and calm.
- **During:** the season's work, then a mite or spray card that raises the stakes; decision surfaces stay at juice level 1.
- **After:** sweetness at a good harvest, or the quiet loss of a colony without celebration.
- **Peak and ending:** the first supers coming off is the peak; the winter check is the ending. Remove idleness, keep patience.

## Juice and feedback moments

- **Honey harvest** (level 3): supers come off and honey weight settles; reduced motion: static weight; sound: bees, opt-in.
- **Mite treatment** (level 1): mite band drops and withdrawal starts; reduced motion: static band; sound: none.
- **Requeen** (level 2): queen marker returns and population trend turns; reduced motion: static marker; sound: none.
- **Hive sale** (level 3): colony and history settle on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- Should colonies be inspected individually or only as an apiary aggregate, given the desk already caps display at 40 hives (`apiary-desk.tsx:414`)?
- How much of the spray/drift chain belongs to neighbours versus the player's own crops?
- Should winter loss be a forecast or discovered in spring?
- Does a "not sampled" mite reading teach absence better than a blank cell?

## Acceptance criteria

- [ ] A student can feed, treat, requeen and harvest without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Mite load above threshold drains health and the treatment withdrawal is shown.
- [ ] A queenless colony declines and requeen is discoverable from that card.
- [ ] Dearth and winter ration are visible before starvation.
- [ ] A spray event near the apiary raises drift exposure and taints honey.
- [ ] Grade C, tainted or oversupplied honey is discounted at every buyer.
- [ ] A pollination contract with no delivered colonies settles at the booking fee.
- [ ] Treatment dialog shows product, withdrawal and harvest lockout; harvest disabled during withdrawal with release date.
- [ ] Colony, site and contract fields are pickers; ids appear only in technical detail.
- [ ] Harvest receipt shows supers, kg and grade; hive sale settles once.
- [ ] Apiary desk at 360 px has no horizontal overflow and 44 px action targets.

## Core dependencies (out of scope)

- Mite growth, colony population, pollination response and winter survival are engine calibration; the UI displays them.
- Honey grade, buyer standing, contract terms and hive value are engine/catalog truth; a grade cannot be relabeled in the client.
- Pollination-fee and honey settlement and NAV are engine settlement; the UI reconciles receipts.
- Year-boundary carry-over of mites, taint, grade and high-water ids depends on engine persistence; unpublishable values stay unavailable.
