# Swine herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/07-swine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a swine herd gets a species-shaped herd page (Home, Feed, Litter, Health, Breeding, Sell, History), the ration-switch card, welfare components, a farm-wide housing gauge, species chores and a real Manure desk with MMP compliance, but pen density, sow and farrowing state, carcass grade before the sale, the processor queue and a pen picker with disease state are not surfaced.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/07-swine.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 225 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Density above the cap is refused and priced in welfare | gap holds | gap: the 100-head swine cap is enforced in the engine (verification: HERD_HOUSING_CAPS.swine === 100), but density is only the farm-wide housing gauge - no pen-level used/cap, no one-word band and no welfare price before the refusal [assertion: Error: expect(locator).toBeVisible() failed] |
| Water and ration gaps progress under clamps and show in the status readout | gap holds | gap: Gate 3 (pass) runs the swine degradation through the clamped settlement, but no clamp or debt readout is published for the water and ration gap; the status readout names neither the clamp nor its bound [assertion: Error: expect(locator).toBeVisible() failed] |
| Disease spreads pen-to-pen through shared workers and water, and quarantine blocks sale | gap holds | gap: Gate 4 (pass within herd and to neighbours/manure; partial for pen-to-pen workers) - the pen-to-pen contact chain through shared workers and water has no panel, and a quarantined herd cannot be shown blocking the sale because the opening herd is not quarantined [assertion: Error: expect(locator).toBeVisible() failed] |
| Piglet loss is caused by cold-wet or crushing, not at random | gap holds | gap: Gate 6 (pass with the species-chore gap) - cold-wet and crushing have no cause card and no mortality attribution; the newborn and bedding rows are bare values, and F-SW-01 means no swine chore alerts exist at all [assertion: Error: expect(locator).toBeVisible() failed] |
| A withdrawn or sick pig is condemned or refused at every outlet | gap holds | gap: F-SW-02 and Gate 8 (pass at the outlets, partial in the grade helper) - there is no outlet list, so "condemned or refused at every outlet" is not shown; only the herd-level withdrawal block exists, and the pork grade ignores the withdrawal and clinical state the gate enforces [assertion: Error: expect(locator).toBeVisible() failed] |
| Manure deadlines and fines are visible before they post | verified | passed end to end |
| The carcass grade persists across relabel and retry | gap holds | gap: F-SW-02/F-SW-03 - swineCarcassGradeForHerd is never shown, processor acceptance still echoes a caller-supplied grade, and no grade record survives a relabel or retry in the UI [assertion: Error: expect(locator).toBeVisible() failed] |
| The pen picker shows health and quarantine, and manure spread is bounded by storage… | gap holds | gap: F-SW-05 - the pen picker carries no health or quarantine chip, pen-cleaning due tracking is feedlot-only, and the manure spread form is not linked to the pen or bounded by storage on this surface [assertion: Error: expect(locator).toBeVisible() failed] |
| Sow and piglet actions default to the litter and gestation state and never ask for a… | gap holds | gap: the Litter tab prints that the herd observation carries no sow calendar, so gestation and the farrowing window are not published even though the sow interval exists in REPRODUCTION_CURVES.sow and MAX_SOW_HEAD is 8 [assertion: Error: expect(locator).toBeVisible() failed] |
| The delivery receipt shows kg, grade, welfare floor and cash; a capacity overflow is… | gap holds | gap: F-SW-03/F-SW-04 - there is no delivery receipt with kg, grade, welfare floor and cash after, and no capacity overflow message in words; the underweight demerit depends on a present market-weight entry [assertion: Error: expect(locator).toBeVisible() failed] |
| The swine page at 360 px has no horizontal overflow and 44 px action targets | UNEXPECTED FAIL | Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 241 \| ]); (artifact: ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-07-sw-9f341-w-and-44-px-action-targets-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-07-sw-9f341-w-and-44-px-action-targets-/error-context.md) |
| Axe reports no serious/critical violations with the manure and sale dialogs open | gap holds | gap: the surface has serious axe violations (color-contrast) and the manure dialog is not reachable from the herd page; the Manure desk is a separate office tab with no swine-pen linkage [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The swine page at 360 px has no horizontal overflow and 44 px action targets` fails before its gap marker: Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 241 | ]);.



### Notes

- Buying 6 beef head through the turn API is refused with `TOOL_FAILED` -> `VALIDATION_ERROR` -> `INVARIANT_VIOLATION: farm state embeds 6 catalog object reference(s)`; reproduced on a fresh server with no browser.
- The 360 px test expects `HOUSING_CAP_EXCEEDED` but receives `TOOL_FAILED`; the same mismatch appears on the feedlot, layer, broiler, sheep, swine and guardian-dog specs, so the cap refusal is not reachable behind the invariant.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: herd ids, head and sow count, pen density, health, care ages, ration and switch stamps, water delivery, manure storage, quarantine, withdrawal and mortality debt.
- Name the trigger: an overcrowded pen, a water or feed failure, a ration gap or abrupt switch, heat stress, a sick pen mixed with a clean one, sow neglect, cold-wet piglets.
- Feel the first effect: health, welfare, ration, water, manure, disease and mortality debt change visibly.
- Watch it compound: density stress, feed and water debt, the nutrient gap, disease spread, manure accumulation and survival decline accrue under clear bounds.
- See it spread: neighbouring pens and herds, shared water, fence, workers, manure zones and fields, neighbours, buyers and processors.
- Find it again after the year boundary: disease, quarantine, withdrawal, manure debt, mortality debt and carcass-grade history.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: thin, repair water and feed, correct the ration, treat, clean, cull, dispose - charged once and bounded, residual damage kept.
- Face the processor: sick, withdrawn, overdense or out-of-condition pigs are condemned, downgraded or refused; capacity overflow is a coded outcome, not a silent queue.
- Reconcile: inventory removal, cash, receivables, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header: ids, head, sows, density, welfare, health, withdrawal | partial | partial | no | `HerdPage` `animals-desk.tsx:1780`; `SpeciesHeader` `animals-desk.tsx:678`; swine facts `herd-plan.ts:1904-1921`; housing gauge `animals-desk.tsx:3072-3099`; no sow count |
| Pen card: bunk cm/head, water delivery, cleaning due, pen condition | partial | partial | no | Bunk space row `herd-plan.ts:1622-1627`; bedding age and care due `animals-desk.tsx:2135-2185`; no delivered-water field |
| Sow and piglet card: gestation, farrowing window, creep heat, cold-wet risk | partial | partial | no | `LitterPanel` `animals-desk.tsx:1287-1330`; sow calendar declared unpublished `animals-desk.tsx:1324-1327`; breeding timeline `herd-plan.ts:365-399` |
| Ration card: components against the phase, switch penalty, feed hazard | partial | partial | no | `RationCard` `animals-desk.tsx:464-563`; switch clock `herd-plan.ts:1474-1554`; `healthPenaltyPerDay` parsed at `herd-plan.ts:1512` and never rendered |
| Manure card: storage, MMP deadline, field spread, compliance fine | partial | yes | no | Manure tabs `manure-desk.tsx:200-206`; `CompliancePanel` `manure-desk.tsx:721-857`; spread wizard `manure-spread-wizard.tsx:32`; no swine-pen linkage |
| Health board: disease cards, quarantine, treatment log, withdrawal countdown | partial | partial | no | Disease chip `animals-desk.tsx:2155-2162`; treatment clocks `herd-plan.ts:1704-1728`; ordered sale gate `herd-plan.ts:853-916` |
| Processor queue: capacity, overflow state, booked slots | no | partial | no | `send_to_processing` form `action-fields.ts:874-886`; processor capacity is engine-side `livestock-processing.ts` and unprojected |
| Sale gate: carcass grade, welfare floor, refusal code, release path | partial | partial | no | `SaleGateBanner` `sale-gate-banner.tsx:35-99`; only standstill, quarantine and withdrawal are checked `herd-plan.ts:857-889`; `swineCarcassGradeForHerd` `livestock-processing.ts:382-390` is never shown |
| Pen picker carries health and quarantine | partial | yes | no | Herd flags in the care wizard `animal-care-wizard.tsx:104-124`; herd board flags `animals-desk.tsx:2917-2930` |
| First warning: cause, severity, ids, deadline, action | partial | partial | partial | `herdAlerts` `herd-plan.ts:701-728`; `CareDueCard`; Needs-you board `farm-desk.tsx:40-160` |
| Year-boundary persistence visible | no | no | no | No frontend reads prior-year disease, manure or grade history |
| Reconcile the load once | partial | partial | no | Shared `SettlementTicket` in `action-dialog.tsx`; no swine-load card |

## Gaps

- Sow count is engine state (`registry-livestock-sales.ts:1984-1985`) but absent from `HerdObservation` (`observe.ts:1420-1466`) and from the frontend `HerdSnapshot` (`herd-plan.ts:35-74`), so the header can never say how many sows a herd carries.
- `swineCarcassGradeForHerd` (`livestock-processing.ts:382-390`) prices the sale (`markets.ts:1642-1673`) yet the guided sell form is a head count (`action-fields.ts:810-820`); the grade arrives only on the receipt, after the commitment.
- `processorPickupRisk` is declared on `HerdObservation` (`observe.ts:1463`) but no component reads it, and the processor capacity/overflow codes have no projection, so `send_to_processing` cannot show a queue.
- The Litter tab prints "the herd observation carries no sow calendar" (`animals-desk.tsx:1324-1327`) although the sow farrowing interval exists in `REPRODUCTION_CURVES['sow']` (`livestock-cohorts.ts:1566-1568`).
- Density is only the farm-wide housing gauge (`animals-desk.tsx:3072-3099`); the herd page has no pen-level density against cap, no per-pen water delivery and no cleaning-due countdown beside the bedding age.
- The ration switch banner (`animals-desk.tsx:525-536`) says "pays a health penalty" without the published per-day number (`herd-plan.ts:1512`).
- The empty herd board says "No herds on the farm yet." (`animals-desk.tsx:2941-2944`) with no swine-specific start path.
- The housing headroom chip appears on the herd board (`animals-desk.tsx:2178-2181`) but not beside the pen's density reading on the herd page.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the swine herd card -> Herd page, first tab Home, using the existing tab shell (`animals-desk.tsx:1780-2030`).
- **Herd header:** pig glyph, herd id, head, sows, density `used/cap` with a one-word band ("roomy", "full", "over"), welfare chip with premium multiplier, health band, withdrawal and quarantine chips.
- **Pen card (Home):** density gauge against the housing cap with the over-cap band in words; bunk centimetres per head; delivered water versus need with "not measured" when absent; cleaning due with days; pen condition. One Clean pen action and one Repair water action, each priced in the footer before it opens.
- **Sow and farrowing card (Breeding/Litter):** gestation day from the breeding timeline, farrowing window countdown, litter size, creep temperature against its band, cold-wet risk with the two enabling chores (creep heat, dry bedding) as buttons that prefill the species chore, and a sow picker labelled by parity and due date - never a typed id.
- **Ration card:** keep the completeness ring; add the switch clock's per-day health penalty and the phase the ration is judged against, with the preview pricing an abrupt switch before it commits.
- **Processor card (Sell):** capacity today, booked slots, overflow state in words ("waitlisted", "refused") and the next open slot; `send_to_processing` prefills herd, species and head from the herd page.
- **Sale gate:** extend the ordered gate with a swine carcass-grade estimate (A/B/C) labelled estimate and its inputs (average weight, condition, health, quarantine), the welfare floor and multiplier, the refusal code and the release path.
- **Pen picker:** each herd option keeps the species line and adds disease and quarantine chips, so a sick pen cannot be chosen by mistake (`animal-care-wizard.tsx:104-124` is the seed).
- **Primary flow:** herd page -> pen card shows density over cap -> Thin opens the sell form with the cap-excess head prefilled -> preview shows head, weight, grade estimate and cash -> receipt shows the settled grade, kilograms and welfare delta.
- **Empty state:** "No swine herd yet. Buy feeder pigs from the Shop; a confinement barn and a pen are required."

## Data and server needs

- Project `sowHead`, the pen id, density against the pen cap, delivered water and cleaning-due days into `HerdObservation` (`observe.ts:1420-1466`) and `observe-views.ts` herd blocks (`observe-views.ts:4080-4260`).
- Carry the swine carcass grade estimate and its basis from `swineCarcassGradeForHerd` (`livestock-processing.ts:382-390`) into the sale preview and `saleGate` (`herd-plan.ts:853-916`), settling it on the receipt.
- Expose the processor daily capacity, booked slots and overflow codes from `livestock-processing.ts` as a bounded desk view beside `ponds`/`herdWork` (`observation.ts:3060-3085`).
- Surface `processorPickupRisk` (`observe.ts:1463`) and the sow farrowing interval (`livestock-cohorts.ts:1566-1568`) in the breeding projection.
- Keep the settled values engine-owned: grade, welfare multiplier, mortality and NAV are read, never recomputed (`herd-plan.ts:10-29`).

## Accessibility

- Keyboard path: herd list -> swine herd -> tablist (Arrow/Home/End already implemented `animals-desk.tsx:1853-1878`) -> action -> confirm; focus returns to the invoking card on close.
- Density, disease, quarantine, withdrawal and cold-wet are icon plus text, never colour alone; the tone map `animals-desk.tsx:180-186` stays the only colour source.
- Numbers carry units (head, cm/head, kg, L, °C, days, $) in tabular figures (`animals-desk.tsx:326-368`).
- Reduced motion: the density and welfare gauges settle instantly; no flash on a farrowing or disease event; the farrowing beat is skippable.
- At 360 px the pen card and sow card stack with no horizontal scroll; action targets are 44 px; the welfare band always carries its word beside its colour.
- Axe clean on the swine page with the sell and manure dialogs open; the "Clean pen" accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** pigs need space, water, feed and clean bedding; sows farrow and piglets need warmth; a sick pen cannot be sold.
- **Likely misconception:** "pigs are hardy." The pen card shows welfare and disease pressure rising before any death, so the slope is visible.
- **First success:** a pen that holds welfare through a week and sells one clean load with a B grade or better.
- **Teaching order:** feed and water -> density -> cleaning -> ration and switch -> sows and piglets -> disease and quarantine -> processing -> manure compliance.
- **Safe practice:** practice mode; a ration switch is previewed; a sale is previewed with the grade estimate.

## Usability risks

- **A sick pen is mixed with a clean one** - prevention: the pen picker shows health and quarantine; recovery: quarantine from the same card and watch the chip change.
- **The carcass grade feels like a bug after the sale** - prevention: label the pre-sale grade an estimate with its inputs; recovery: the receipt shows the settled grade and the payout basis.
- **A withdrawal block reads as a broken Sell button** - prevention: the gate names the product and days remaining; recovery: link to the health tab countdown.
- **Processor overflow looks like a lost turn** - prevention: the processor card names "waitlisted" or "refused" in words and the next slot; recovery: book the next slot or sell live.
- **Density over cap is hidden inside a farm-wide gauge** - prevention: the pen card shows this pen's used/cap and the over-cap band in words; recovery: Thin prefilled from the excess.

## Emotional experience and pacing

- **Before:** the weight of a herd that depends on a daily routine.
- **During:** busy chores, then a farrowing night or a disease card that raises the stakes.
- **After:** relief at a clean load, or the sober acceptance of a hard cull.
- **Peak and ending:** a farrowing is the peak; the processor ticket is the ending. Remove panic, keep the stakes.

## Juice and feedback moments

- **Piglets born** (level 3): the litter count settles and the creep warmth chip turns to "warm"; reduced motion: static count; sound: soft grunts, opt-in.
- **Pen cleaned** (level 1): the pen-condition bar resets and the bedding-age chip clears; reduced motion: static bar; sound: none.
- **Disease warning** (level 2): a calm amber card names the pen and the action; reduced motion: static card; sound: one low note.
- **Load settles** (level 3): grade, kilograms and deductions land on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- How much sow and farrowing depth belongs in a first herd before the pen basics are solid?
- Should manure compliance be a standard-ruleset pressure or a `realism_v1` one?
- Should processor capacity be shown as a queue every day or only when a load is booked?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Density above the pen cap is shown in words and priced in welfare before it is refused.
- [ ] The carcass grade is labelled an estimate before the sale and settled on the receipt.
- [ ] A processor capacity overflow is named in words, never a bare code.
- [ ] The sow card reads gestation and farrowing from published state and never asks for a typed sow id.
- [ ] Cold-wet piglets show the two enabling chores, and both prefill from the card.
- [ ] The ration switch shows its per-day health penalty and its end day.
- [ ] A withdrawn or sick pig is refused at every outlet with the reason and the release path.
- [ ] Manure deadlines and fines are visible before they post.
- [ ] The swine page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the sell and manure dialogs open.

## Core dependencies (out of scope)

- Growth, gestation, disease and mortality models are engine calibration; the UI displays them.
- Carcass grade, welfare floor, processor capacity and manure rules are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
