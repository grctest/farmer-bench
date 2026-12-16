# Layer hens and eggs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/04-layer-hens-and-eggs.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the poultry herd page shows eggs ready, laying head, the lay multiplier, the flock light program and a poultry batch timeline, but the egg basket does not separate collected from uncollected stock, and the brooder, litter, cold chain, standstill, depopulation and movement certificate have no player-facing card.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/04-layer-hens-and-eggs.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 227 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The opening flock's zero feed and water reserve is surfaced immediately, not after the… | verified | passed end to end |
| Litter decay debits health nightly and the penalty persists until the litter is changed | gap holds | gap: Gate 3 (Pass) applies the nightly litter decay (2 points, health debited below 40), but the desk shows a thin care chip, not a litter card with age, wetness and the nightly health debit; the penalty and the change action are not explained [assertion: Error: expect(locator).toBeVisible() failed] |
| Uncollected egg units accrue and are visibly distinct from collected stock | gap holds | gap: M-01 - the egg basket is one number: no collected stock, no age, no grade and no broken or contaminated share, even though floor-egg degradation and collectable units are computed (floor-egg aging also ignores the actual coop temperature) [assertion: Error: expect(locator).toBeVisible() failed] |
| A contaminated or withdrawn egg lot is refused at every outlet, including the spent-hen… | gap holds | gap: Gate 8 (Pass) refuses every outlet from persisted truth, but the gate is herd-level and has no shell or housing multiplier and no spent-hen outlet, so "every outlet" cannot be shown [assertion: Error: expect(locator).toBeVisible() failed] |
| HPAI standstill and depopulation show the indemnity, the movement limits and the… | gap holds | gap: Gate 5 (Pass) persists the standstill state, but it is only a chip and a gate row - there is no HPAI card, no indemnity preview and no depopulation flow, and the movement certificate is not a catalog verb [assertion: Error: expect(locator).toBeVisible() failed] |
| Egg storage above the safe temperature downgrades the lot at settlement | gap holds | gap: M-02 and Gate 6 (Pass with gaps) - the warm cold-chain branch is unreachable because no egg-lot writer stamps holdingTempC, and egg storage temperature has no surface; the player only sees a notice after EGG_COLD_CHAIN or EGG_STALE posts [assertion: Error: expect(locator).toBeVisible() failed] |
| Chore claims cannot double-credit or double-charge | gap holds | gap: Gate 7 (Pass) guards each chore once per tick/day, but the player sees a generic tool form with no claim state and no receipt, so a second claim cannot be refused or shown as already paid [assertion: Error: expect(locator).toBeVisible() failed] |
| Every chore is one tap with the flock preselected; count fields are bounded,… | gap holds | gap: the chore dialog carries no count field at all (mortality pickup and thinning counts are missing), so nothing is bounded, unit-labelled or defaulted even though the engine clamps head and egg units [assertion: Error: expect(locator).toBeVisible() failed] |
| The egg sale receipt shows dozens, grade, multipliers and cash; a refusal keeps the lot… | gap holds | gap: Gate 9 (Pass with one open shared defect) posts the lots once, but there is no egg sale receipt - the gate only reports the herd-level block, with no dozens, grade, multipliers or cash line [assertion: Error: expect(locator).toBeVisible() failed] |
| Depopulation shows the indemnity and the records kept before its confirm can enable | gap holds | gap: depopulation with indemnity is engine-only (verification #17: an explicit head count or all:true is required) - there is no preview, no acknowledgement and no records-kept statement, so confirm can never be gated on them [assertion: Error: expect(locator).toBeVisible() failed] |
| The flock page at 360 px has no horizontal overflow and 44 px chore targets | UNEXPECTED FAIL | Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 251 \| ]); (artifact: ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-04-la-d3325-ow-and-44-px-chore-targets-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-04-la-d3325-ow-and-44-px-chore-targets-/error-context.md) |
| Axe reports no serious/critical violations with the standstill and depopulation dialogs… | gap holds | gap: the surface has serious axe violations (color-contrast) and there is no standstill dialog and no depopulation dialog to open [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The flock page at 360 px has no horizontal overflow and 44 px chore targets` fails before its gap marker: Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 251 | ]);.



### Notes

- Buying 6 beef head through the turn API is refused with `TOOL_FAILED` -> `VALIDATION_ERROR` -> `INVARIANT_VIOLATION: farm state embeds 6 catalog object reference(s)`; reproduced on a fresh server with no browser.
- The 360 px test expects `HOUSING_CAP_EXCEEDED` but receives `TOOL_FAILED`; the same mismatch appears on the feedlot, layer, broiler, sheep, swine and guardian-dog specs, so the cap refusal is not reachable behind the invariant.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: flock id, head, age, lay rate, shell quality, product units, feed and water reserves, litter condition, collection stamp, coop type, light program, health and vaccination state, quarantine.
- Name the trigger: skipped feed or water chores, litter gone stale and wet, an overcrowded coop, a skipped egg collection, a skipped brooder or litter chore, or a diseased bird introduced under `realism_v1`.
- Feel the first effect: reserve share, litter condition, health, shell quality, uncollected egg units, disease severity and the care stamp change visibly.
- Watch it compound: litter decays two points per night and debits health below 40%, lay falls, shell quality drops, uncollected eggs age, and documented grade or storage decay accrues under clear bounds.
- See it spread: one sick bird reaches flock-mates through shared litter, coop air and feed and water; contaminated eggs reach the same lot and buyer; an HPAI order puts the whole flock under standstill and can depopulate it.
- Find it again after the year boundary: health, shell quality, litter, uncollected units, collection stamps, disease, quarantine, molt and light state, depopulation history.
- Act on the first warning: a flock card naming cause, severity, flock ids, deadline and enabling action before the eggs or flock are lost.
- Recover at a real cost: feed and water, litter and brooder chores, collect, thin, treat or vaccinate, standstill, or depopulate with indemnity - charged once and bounded, residual damage kept.
- Face the buyer: dirty, broken, contaminated or withdrawn eggs and unhealthy hens are downgraded or refused at every outlet.
- Reconcile: egg dozens, spent-hen head removal, lot provenance, cash, receivables, indemnity, evasion fine and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock header: head, lay rate, shell quality, litter, light, withdrawal | partial | partial | no | `EggPanel` `animals-desk.tsx:877-934`; `SpeciesHeader` poultry facts `herd-plan.ts:1826-1852`; `eggLay`/`flock` observation `observe.ts:1587-1618` |
| Coop card: density, litter age, brooder temperature | partial | partial | no | Bedding chip `animals-desk.tsx:2155-2159`; `beddingAgeDays` `livestock-husbandry.ts:794`; `assessBrooder` `livestock-ration.ts:662-690`; no brooder readout in the desk |
| Egg basket: collected vs uncollected, grade, storage temperature | partial | partial | no | "Eggs ready" only `animals-desk.tsx:882-886`; floor-egg degradation `poultry.ts:731-772`; broodiness `poultry.ts:773-799`; collectable units `poultry.ts:800-813` |
| Health board: disease severity, vaccination, quarantine, HPAI | partial | partial | no | Disease chip `animals-desk.tsx:2149-2154`; standstill chip `herd-plan.ts:1939-1946`; `poultryAlerts` `poultry.ts:901-997`; HPAI constants `livestock-disease.ts:30-33` |
| Movement card: control zone, certificate, evasion fine | partial | partial | no | Standstill appears only as a header chip and sale-gate row `herd-plan.ts:1939-1946`, `herd-plan.ts:853-916`; no certificate verb in `action-catalog.ts` |
| Sale gate: shell multiplier, housing premium, refusal, release | partial | partial | partial | Generic `saleGate` `herd-plan.ts:853-916`; `SaleGateBanner` `sale-gate-banner.tsx:35-99`; no shell or housing multiplier |
| Chores (feed, water, litter, collection, brooder) | partial | partial | no | `SpeciesChores` `animals-desk.tsx:1579-1653`; `perform_species_chore` verb `action-catalog.ts:1026-1034`; `SPECIES_CHORES` `species-husbandry.ts:177` |
| Molt and light program | partial | partial | no | Flock rows `animals-desk.tsx:891-915`; `poultry-light`/`poultry-molt` verbs `action-catalog.ts:962-992`; `layerLayMultiplier` `poultry.ts:642-684` |
| Batch lifecycle | yes | partial | no | `LifecyclePanel` `animals-desk.tsx:936-976`; `poultryBatchTimeline` `herd-plan.ts:1747-1811` |
| Standstill and depopulation with indemnity | no | partial | no | `orderStandstill` `livestock-reportable.ts:201`; `depopulationPlan` `livestock-reportable.ts:329`; no card or preview |
| Year-boundary carry-over | no | no | no | History tab is current-session records only `animals-desk.tsx:2022-2028` |
| Receipt and reconciliation | partial | partial | no | Preview/receipt stages `action-dialog.tsx:86`, `action-dialog.tsx:427-443` |

## Gaps

- The egg basket is one number. `EggPanel` shows "Eggs ready", laying head and the multiplier (`animals-desk.tsx:882-886`), but no collected stock, no age, no grade and no broken or contaminated share, even though the engine computes floor-egg degradation (`poultry.ts:731-772`) and collectable units (`poultry.ts:800-813`).
- Egg storage temperature and the cold-chain downgrade have no surface. The engine steps a warm or stale egg lot's grade down and posts `EGG_COLD_CHAIN` or `EGG_STALE` (`species-husbandry.ts:1020-1070`, with thresholds `species-husbandry.ts:62-68`); the player only sees a notice after the loss.
- There is no brooder card. `assessBrooder` prices cold and hot brooders (`livestock-ration.ts:662-690`), but the desk shows no brooder temperature, target or penalty.
- Litter condition is a thin chip from the care projection (`animals-desk.tsx:2155-2159`), not a litter card with age, wetness and the nightly health debit; the wet-litter and warm-weather accelerations live in `poultry.ts:54-55`.
- Shell quality is published as a batch field (`poultry.ts:653-654`) but appears only in an alert when below 80% (`poultry.ts:963-968`); no gauge or premium preview.
- Standstill is a chip and a gate row, but the movement certificate is not a catalog verb at all (`action-catalog.ts` has no certificate action), so the "release path" is a raw string.
- Depopulation with indemnity is engine-only (`livestock-reportable.ts:329`); there is no preview, no acknowledgement, no records-kept statement.
- The brooder, litter and collection chores appear in `SpeciesChores` (`animals-desk.tsx:1579-1653`), but the card does not say what skipping each one costs - the consequence is only in the engine.
- Uncollected eggs age into floor eggs with no distinct visual state, so the misconception "eggs wait safely in the nest" stays unchallenged (`poultry.ts:773-799`).

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the layer card -> Herd page -> Eggs tab. The card shows head, a lay chip and at most one care badge.
- **Flock header:** head, age, lay rate, shell-quality chip, litter condition, light program, withdrawal and standstill chips - icon + text.
- **Coop card:** density against the cap, litter age and condition, brooder temperature with its target band when chicks are present, and the litter/brooder chore buttons.
- **Egg basket:** collected versus uncollected units as two labelled counts, the oldest uncollected age, the grade estimate with its factors, and the storage temperature against the safe threshold with a "not measured" state.
- **Collection moment:** a Collect action with a receipt that books the night's accrual into saleable dozens and shows the breakage/contamination loss separately.
- **Health board:** disease cards with severity, vaccination coverage, quarantine, and an HPAI standstill card that names the order, the control zone, the certificate path and the release action.
- **Depopulation flow:** a confirm-only dialog that shows the indemnity, the flock lost and the records kept; the acknowledgement must be explicit before confirm enables.
- **Molt and light:** current photoperiod against the stimulatory threshold, days to molt, and the light and molt actions with their cost and suppression window.
- **Sale gate:** shell multiplier, housing premium, refusal code in words and the release action as a button.
- **Receipt:** a collection, a litter change and a sale each end on a receipt with units, grade and cash or health effect; a refused egg lot keeps the refusal and release path.

## Data and server needs

- Publish collected versus uncollected egg units, the oldest age, broken and contaminated shares, and the storage temperature from the egg lot to the flock view; the engine already has the degradation (`poultry.ts:731-772`, `species-husbandry.ts:1020-1070`).
- Add brooder temperature and the `assessBrooder` band to the flock observation.
- Carry shell quality, lay multiplier, photoperiod, days to molt and molt recovery into one typed flock readout (`observe.ts:1587-1618` already carries most).
- Surface standstill, control zone, certificate state and depopulation indemnity from `livestock-reportable.ts:201-380`.
- Add the shell and housing multipliers from settlement to the sale gate view.
- Keep the mode and autonomy label; `farm-summary.tsx:305` renders `Guided Farm · <autonomy>`.

## Accessibility

- Keyboard: flock board -> Herd page -> tablist (Arrow/Home/End, `animals-desk.tsx:1853-1871`) -> action -> confirm; the dialog traps focus and Escape backs out (`action-dialog.tsx:217-224`).
- Shell quality, disease, standstill and withdrawal stay icon + text; tone is never the only encoding (`animals-desk.tsx:180-186`).
- Numbers carry kg, L, °C, dozens and dollars with `tabular-nums` (`animals-desk.tsx:214-223`).
- Chore chips are `size="sm"` buttons at 28 px (`button.tsx:25`), below the 44 px target.
- At 360 px the basket and health board stack in one column; collected versus uncollected is told by label and count, never colour.
- Reduced motion: the lay gauge settles instantly; no flashing on a disease or depopulation event.

## Player mental model and learnability

- **Prerequisites:** hens need feed, water, clean litter and light; eggs must be collected and kept cool.
- **Likely misconception:** "eggs wait safely in the nest." The basket must show uncollected units ageing and the grade slipping, so collection reads as a daily chore, not a harvest.
- **First success:** a full morning basket of clean, premium eggs.
- **Teaching order:** feed and water -> litter -> collection -> brooder -> molt and light -> vaccination -> standstill and depopulation -> movement.
- **Safe practice:** practice mode; chores are reversible; a sale is previewed.

## Usability risks

- **Uncollected eggs are read as stored eggs** - prevention: the basket separates collected from uncollected and shows their age; recovery: collect now and grade honestly.
- **A standstill reads as a freeze** - prevention: the standstill card names the order, the control zone and the release path; recovery: movement certificate or wait.
- **Depopulation is taken for a reset** - prevention: the plan shows the indemnity, the lost flock and the history kept; recovery: confirm only after the preview.
- **Trust risk: shell and storage grades are estimates until the lot settles** - prevention: label the estimate and the factors; recovery: the egg ticket shows the final multiplier.
- **The standstill card hides the certificate action** - prevention: the release path sits next to the order on the same card; recovery: the movement dialog is reachable without leaving the page.
- **Depopulation is confirmed by momentum** - prevention: confirm requires the indemnity preview to be acknowledged; recovery: the receipt keeps the indemnity and the history stays inspectable.

## Emotional experience and pacing

- **Before:** the small daily pleasure of a flock.
- **During:** busy chores, then a sick-bird card that raises the stakes.
- **After:** satisfaction at a full basket, or the weight of a depopulation order.
- **Peak and ending:** the first HPAI standstill is the peak; the settlement of the spent hens is the ending. Remove helplessness: always show the next action.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into the basket and settle; reduced motion: final count; sound: soft cluck, opt-in.
- **Litter changed** (level 1): the litter bar resets and the nightly health debit stops; reduced motion: static bar; sound: none.
- **Chicks arrive** (level 3): the brooder fills and the count settles where the hatchery seam is present; reduced motion: static count; sound: tiny chirps, opt-in.
- **Standstill lifted** (level 2): the movement card clears; reduced motion: static card; sound: one calm note.

## Open questions

- Should the opening flock be the tutorial flock for every player?
- How much of HPAI should appear in the standard ruleset versus `realism_v1`?
- Should uncollected eggs ever be recoverable by a later collection, or is the loss final?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The opening flock's zero feed and water reserve is surfaced immediately, not after the first night.
- [ ] Litter decay debits health nightly and the penalty persists until the litter is changed.
- [ ] Uncollected egg units accrue and are visibly distinct from collected stock.
- [ ] A contaminated or withdrawn egg lot is refused at every outlet, including the spent-hen buyer.
- [ ] HPAI standstill and depopulation show the indemnity, the movement limits and the history kept.
- [ ] Egg storage above the safe temperature downgrades the lot at settlement.
- [ ] Chore claims cannot double-credit or double-charge.
- [ ] Every chore is one tap with the flock preselected; count fields are bounded, unit-labelled and defaulted.
- [ ] The egg sale receipt shows dozens, grade, multipliers and cash; a refusal keeps the lot and the release path.
- [ ] Depopulation shows the indemnity and the records kept before its confirm can enable.
- [ ] The flock page at 360 px has no horizontal overflow and 44 px chore targets.
- [ ] Axe reports no serious/critical violations with the standstill and depopulation dialogs open.

## Core dependencies (out of scope)

- The lay curve, litter decay and shell-quality models are engine calibration; the UI displays them.
- Egg grade multipliers, housing premiums and HPAI risk are engine/catalog truth.
- Indemnity, fines and NAV are engine settlement; the UI reconciles but never recomputes.
