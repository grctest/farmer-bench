# Honey bee apiary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/09-honey-bees.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the five-tab Apiary desk now reads the colony projection (hives, needs, bloom, forage weather, pollination overlap, siting and drift) and `manage_bees` reaches every apiary verb, but the desk has no harvest gate, honey card or contract detail, colony ids are the primary labels and typed into the form, and one mega-form is the only action surface.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/09-honey-bees.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 265 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Mite load above the threshold drains health and the treatment withdrawal is shown | gap holds | gap: Gate 6 (pass with siting/assignment caveats) - the mite band has no release date: hiveNeeds computes hold days but the harvest action shares the same form with no lockout, and HB-02 gives the engine and the observation different drift authorities [assertion: Error: expect(locator).toBeVisible() failed] |
| A queenless colony declines and the requeen action is discoverable | gap holds | gap: HB-05 - no colony card exists to carry queen status, Requeen is buried in the single manage_bees mega-form instead of on the card, and effectiveHives counts queenless colonies as pollinating hives [assertion: Error: expect(locator).toBeVisible() failed] |
| Dearth and the winter ration are visible before starvation | gap holds | gap: HB-03 - the chips count risk but no card shows dearth or the winter ration before starvation; starvation stops costing health once the grace window is exhausted, and spring survivors and the winter-loss year are projected yet unread [assertion: Error: expect(locator).toBeVisible() failed] |
| A spray event near the apiary raises drift exposure and taints honey | gap holds | gap: HB-02/HB-04 - drift exposure has a basis line but no spray-event card, honey taint risk is not linked to it, and assessHiveSiting never rejects a hazardous site [assertion: Error: expect(locator).toBeVisible() failed] |
| Grade C, tainted or oversupplied honey is discounted at every buyer | gap holds | gap: Gate 8 (partial) - hives run through the generic grain sale wizard with no honey grade, oversupply or taint terms, so no buyer discount can be previewed [assertion: Error: expect(locator).toBeVisible() failed] |
| A pollination contract with no delivered colonies settles at the booking fee, not the… | gap holds | gap: Gate 8 (partial) - contracts are listed as id plus label only: no required colonies, deadline, fee or booking-fee-only outcome is shown [assertion: Error: expect(locator).toBeVisible() failed] |
| A sold hive settles once and a dead colony id is never reused | gap holds | gap: HB-01 - there is no hive sale card and no reuse guard to show; hive resale pays raw book value and bypasses grade, taint, residue, queen, standing and withdrawal, and the settlement ticket never explains the colony identity [assertion: Error: expect(locator).toBeVisible() failed] |
| The treatment dialog shows the product, withdrawal and harvest lockout, and harvest is… | gap holds | gap: the treatment picker is a bare "Treat" option in one mega-form, with no product, withdrawal days or harvest lockout; the engine does refuse a second harvest in an apiary day and a harvest during withdrawal (registry-apiary-harvest.ts), so only the UI lockout and date are missing [assertion: Error: expect(locator).toBeVisible() failed] |
| Colony, site and contract fields are pickers; `B-<n>` ids appear only in a technical… | gap holds | gap: the colony is a free-text id field and the hive title is the raw B-<n> colony id; no colony, site or contract picker exists [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest receipt shows supers, kg and grade, and the hive sale settles the colony… | gap holds | gap: no honey lot list and no harvest receipt - honey is a colony honeyKg and the sale runs through the generic lot wizard [assertion: Error: expect(locator).toBeVisible() failed] |
| The apiary desk at 360 px has no horizontal overflow and 44 px action targets | UNEXPECTED FAIL | Error: the refusal points at the apiary path · expect(received).toMatch(expected) · Expected pattern: /apiary\|establish\|bees/i · Received string: "{\"turnId\":\"807d6d06-a9c0-4005-af9f-2947abe57c62\",\"ok\":false,\"code\":\"TOOL_FAILED\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":false,\"name\":\"buy_livestock\",\"code\":\"VALIDATION_ERROR\",\"d… (artifact: ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-09-ho-fb17b-w-and-44-px-action-targets-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-09-ho-fb17b-w-and-44-px-action-targets-/error-context.md) |
| Axe reports no serious/critical violations with the treatment and contract dialogs open | gap holds | gap: there is no treatment dialog and no contract dialog - the only action surface is the manage_bees mega-form [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The apiary desk at 360 px has no horizontal overflow and 44 px action targets` fails before its gap marker: Error: the refusal points at the apiary path · expect(received).toMatch(expected) · Expected pattern: /apiary|establish|bees/i · Received string: "{\"turnId\":\"807d6d06-a9c0-4005-af9f-2947abe57c62\",\"ok\":false,\"code\":\"TOOL_FAILED\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":false,\"name\":\"buy_livestock\",\"code\":\"VALIDATION_ERROR\",\"d….



### Notes

- `buy_livestock` is refused with `TOOL_FAILED` / `VALIDATION_ERROR` and a message that never names the apiary path, so the `/apiary|establish|bees/i` check fails; a beef purchase on a fresh server reproduces the same wrapper around `INVARIANT_VIOLATION`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: colony ids, population, health, mite level, syrup and winter feed, queen status, withdrawal, siting and forage, contracts, honey lots and the colony high-water mark.
- Name the trigger: a skipped feed, a late or skipped mite treatment, an ignored queen failure, a hive moved near a spray, smoke or wet storage, or no winter ration.
- Feel the first effect: health, population, mite load, feed, queen status, taint, contract state and liability change visibly.
- Watch it compound: mite damage above the threshold, dearth and starvation, queenless decline, population loss and winter debt under clear bounds.
- See it spread: nearby colonies, pollination crops, neighbour beekeepers, honey buyers, spray work orders and shared labour.
- Find it after the year boundary: mite load, taint, grade, winter survival, high-water ids, contract history and buyer standing.
- Act on the first warning: cause, severity, colony ids, deadline and the enabling action before the colony is lost.
- Recover at a real cost: feed, treat, requeen, split, reposition, clean storage, harvest after withdrawal - once and bounded, residual damage kept.
- Face the buyer: tainted, grade C or processing honey and weak stocks are discounted or refused at every outlet.
- Reconcile: pollination fees, honey sales, feed and treatment costs, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary header: colonies, average health, honey stored, winter risk | partial | partial | no | Summary badges and stat strip `apiary-desk.tsx:863-887`; average health is not shown |
| Colony card: population, health, mite band, queen, feed, high-water id | partial | partial | no | `HiveCard` `apiary-desk.tsx:197-267` reads health, population, honey, forage and queen; high-water id is unprojected |
| Mite card: load vs threshold and season curve, treatment, withdrawal countdown | partial | partial | no | Mite facts `apiary-desk.tsx:109-116`; treatment window via `hiveNeeds` `apiary-plan.ts:353-408`; no release date |
| Siting card: forage, drift exposure, bloom plan, site constraints | partial | partial | no | `SitingTab` `apiary-desk.tsx:734-821`; drift basis `apiary-desk.tsx:799-805` |
| Pollination card: offers, accepted contracts, delivered colonies, fee share | partial | partial | no | Overlap rows `apiary-desk.tsx:678-708`; contracts listed as id plus label only `apiary-desk.tsx:710-728` |
| Honey card: lots, grade, storage quality, taint risk, buyer standing | partial | partial | no | Storage and taint facts `apiary-desk.tsx:144-193`; no lot list or harvest receipt |
| Sale gate: grade, oversupply discount, refusal code, release path | partial | partial | no | Generic `GrainSaleWizard` `grain-sale-wizard.tsx:99-166` and `grainSaleGate` `sale-estimate.ts:188-298`; no honey-specific terms |
| Feed, treat, requeen, split, move, contract, harvest actions | partial | yes | no | One `manage_bees` form `action-fields.ts:840-846`; the action select `action-fields.ts:245-259` |
| Treatment picker with withdrawal days and harvest lockout | no | partial | no | No product field or withdrawal preview; the select only says "Treat" `action-fields.ts:251` |
| Colony, site and contract pickers; `B-<n>` only in technical detail | no | partial | no | Colony is a free-text id field `action-fields.ts:842-845`; the id is the hive title `apiary-desk.tsx:218` |
| First warning: cause, severity, ids, deadline, action | partial | partial | partial | Needs chips `apiary-plan.ts:353-408`; apiary suggestion `suggestions.ts:280-300`; Needs-you board `farm-desk.tsx:40-160` |
| Year-boundary persistence visible | no | no | no | `winterLossAppliedYearIndex` and `springSurvivors` are projected `observe-views.ts:4440-4446` and unread |
| Reconcile honey and hive sales once | partial | partial | no | Shared `SettlementTicket` in `action-dialog.tsx`; no apiary card |

## Gaps

- The hive card's title is the raw `colonyId` (`apiary-desk.tsx:218`, `apiary-desk.tsx:327-329`), while the prompt requires a label by health and hive with ids only in technical detail.
- `manage_bees` takes a free-text colony id (`action-fields.ts:842-845`); only the HiveDetail quick actions prefill it (`apiary-desk.tsx:290-305`), so a typed id is the default path from the action dock.
- `hiveNeeds` computes hold days (`apiary-plan.ts:372-385`) but no release date; the harvest action sits in the same form with no lockout, so a harvest during withdrawal is only stopped by the engine afterwards.
- There is no honey lot card: honey is a colony `honeyKg` (`observe-views.ts:4382-4460`) and the sale runs through the generic lot wizard (`grain-sale-wizard.tsx:99-166`); grade, oversupply and refusal are never previewed beside the apiary.
- The Pollination tab lists contract records by id and label only (`apiary-desk.tsx:719-724`): no required colonies, deadline, fee or booking-fee-only outcome.
- Bee jargon has no glossary entries - `glossary.ts` has no Varroa, dearth, brood, super or taint term, and the glossary hook only runs in the action dialog (`action-dialog.tsx:342`).
- `nectarWindow` is parsed (`apiary-plan.ts`) but the Bloom tab reads field rows instead (`apiary-desk.tsx:445-446`, `fieldBloomRows`), and `miteDynamics.predictedThresholdDay` is hard-coded null (`observe-views.ts:4490-4497`).
- `varroaSeasonFactor` is a "season ×N" suffix in the detail table (`apiary-desk.tsx:109-116`), not the season curve the prompt asks for.
- The apiary tabs have no arrow-key handler and each inactive tab's `aria-controls` points at a panel that is not rendered (`apiary-desk.tsx:903-933`), unlike the herd tabs (`animals-desk.tsx:1853-1878`).
- The empty Hives tab says "Place a hive near bloom to start a forage record" (`apiary-desk.tsx:388-391`) but the prompt's empty state names the required sugar syrup and hive.

## Proposed UX

- **Entry:** farm board apiary marker (`farm-board.tsx:23`, `GameScreen.tsx:976-978`) or Office -> Apiary -> Hives (`office-dialog.tsx:92-97`).
- **Hive card:** title "Hive 3 · 74% health · south fence", then chips for queen, mite band, feed days and winter risk; the `B-<n>` id moves into a technical detail row. Sort stays "needs attention" first (`apiary-desk.tsx:373-382`).
- **Mite card:** load as a number against the threshold, the season curve as a sparkline with today marked, then a Treat button opening a product picker that shows withdrawal days and the release date; Harvest is disabled until then with the date on the button.
- **Honey card:** lots by grade (A/B/C), kg, taint risk, storage temperature and humidity against their bands, buyer standing, and a Harvest button that opens `manage_bees` prefilled with harvest.
- **Pollination card:** each offer or contract as a card with colonies required, delivery deadline, fee and the booking-fee-only outcome if not delivered; Accept stays disabled until the requirement is read.
- **Siting card:** a move preview with the destination's forage factor and drift exposure before and after, plus the nearest sensitive target in kilometres.
- **Verb row:** Feed, Treat, Requeen, Split, Move, Harvest, Contract as seven buttons on the desk, each opening the existing form prefilled; the raw form remains the fallback under More.
- **Primary flow:** hive card shows "mites above threshold" -> Treat -> picker shows product, withdrawal and release date -> confirm -> receipt shows the mite band after and the countdown -> Harvest stays locked with the date until it clears.
- **Empty state:** "No colonies yet. Establish a colony in the apiary; sugar syrup and a hive are required."

## Data and server needs

- Publish a hive display label (or enough placement and health to build one) so `B-<n>` can be demoted to technical detail (`observe-views.ts:4382-4460`).
- Add a honey-lot view (lot id, grade, kg, taint, storage) or link the apiary to the existing storage lots (`protocol.ts:1060-1092`).
- Project contract detail - colonies required, deadline, fee, delivered - from `state.apiaryContracts` (`observe-views.ts:4496-4520`).
- Publish the treatment product list with withdrawal days and the harvest release date; the engine already tracks `honeyWithdrawalUntilTick` (`observe-views.ts:4462-4470`).
- Read `springSurvivors` and `winterLossAppliedYearIndex` (`observe-views.ts:4440-4446`) into a winter card.
- Keep grade, buyer standing and settlement engine-owned (`registry-livestock-sales.ts:548-560`, `1093-1165`).

## Accessibility

- Keyboard path: Apiary desk -> tablist (add Arrow/Home/End as the herd tabs do, `animals-desk.tsx:1853-1878`) -> hive card -> action -> confirm.
- Mite band, queen, taint and withdrawal are icon plus text; the tone chip map `apiary-desk.tsx:49-55` is the only colour source.
- Numbers in kg, percent, days, °C and dollars, tabular (`apiary-desk.tsx:84-91`).
- Reduced motion: the population chart and forage gauge settle instantly; no flashing on a swarm or spray event.
- At 360 px the hive cards and the honey card stack with no horizontal scroll; the mite band is a number with the threshold in words; Treat and Harvest are 44 px targets.
- Axe clean on the apiary desk with the treatment and contract dialogs open; "Treat mites" includes the product in its accessible name.

## Player mental model and learnability

- **Prerequisites:** bees need forage, feed and mite control; a queen drives the colony; honey is graded.
- **Likely misconception:** "bees look after themselves." The colony card must show mite load, feed and queen status declining before collapse.
- **First success:** a first honey harvest at B grade or better.
- **Teaching order:** feed -> mites -> queen -> siting and forage -> pollination -> harvest and storage -> winter -> hive sale and disposal.
- **Safe practice:** practice mode; a treatment is previewed with its withdrawal; contract terms are shown before accepting.

## Usability risks

- **A mite count below the alert is trusted** - prevention: show the season curve beside the threshold; recovery: treat early.
- **A pollination contract is accepted without delivery** - prevention: the card shows required colonies and the booking-fee-only outcome; recovery: deliver or renegotiate.
- **Smoke-tainted honey is sold as premium** - prevention: the honey card shows taint risk and grade; recovery: clean storage and accept the downgrade.
- **Trust risk: the honey grade is an estimate until the buyer settles** - prevention: label it; recovery: the ticket shows the final grade and standing.
- **Harvesting during withdrawal taints the lot** - prevention: Harvest is disabled with the withdrawal days and release date; recovery: the honey card shows the locked lots and their grade risk.
- **A queenless colony reads as merely quiet** - prevention: queen status on the colony card with the population trend; recovery: Requeen one tap away.

## Emotional experience and pacing

- **Before:** curiosity and calm.
- **During:** the season's work, then a mite or spray card that raises the stakes.
- **After:** sweetness at a good harvest, or the quiet loss of a colony.
- **Peak and ending:** the first supers coming off is the peak; the winter check is the ending. Remove idleness, keep patience.

## Juice and feedback moments

- **Honey harvest** (level 3): the supers come off and the honey weight settles; reduced motion: static weight; sound: bees, opt-in.
- **Mite treatment** (level 1): the mite band drops and the withdrawal countdown starts; reduced motion: static band; sound: none.
- **Requeen** (level 2): the queen marker returns and the population trend turns; reduced motion: static marker; sound: none.
- **Hive sale** (level 3): the colony and its history settle on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- Should colonies be inspected individually or only as an apiary aggregate?
- How much of the spray and drift chain belongs to neighbours versus the player's own crops?
- Should winter loss be shown as a forecast or discovered in spring?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Mite load above the threshold drains health and the treatment withdrawal is shown with a release date.
- [ ] A queenless colony declines and Requeen is discoverable from its card.
- [ ] Dearth and the winter ration are visible before starvation.
- [ ] A spray event near the apiary raises drift exposure and taints honey.
- [ ] Grade C, tainted or oversupplied honey is discounted at every buyer, and the discount is previewed.
- [ ] A pollination contract with no delivered colonies settles at the booking fee, not the full fee.
- [ ] A sold hive settles once and a dead colony id is never reused.
- [ ] The treatment picker shows the product, withdrawal and harvest lockout, and Harvest is disabled with the release date.
- [ ] Colony, site and contract fields are pickers; `B-<n>` appears only in technical detail.
- [ ] The harvest receipt shows supers, kg and grade, and the hive sale settles the colony and its history once.
- [ ] The apiary desk at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the treatment and contract dialogs open.

## Core dependencies (out of scope)

- Mite growth, colony population and winter survival are engine calibration; the UI displays them.
- Honey grade, buyer standing, contract terms and hive value are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
