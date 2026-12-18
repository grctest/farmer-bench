# Sugar beet - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/13-sugar-beet.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, weakest at the point that matters. The engine fully models sugar, tare and a 0.75–1.2 value factor, and the server already publishes `sugarPct` and `tarePct` on the lot — yet no Guided Farm surface reads either number, and there is no defoliation card, clamp board with a sugar-loss projection, or coop delivery gate. The only beet trace in the frontend is a storage hint telling the player to cure sugar beet in clamps (`lot-quality.ts:872`). The notable new finding is that this gap is now almost entirely a projection-and-presentation hole: the numbers exist on the wire, with no screen to carry them.

## What the prompt asks for

- Baseline: field id, stage and GDD toward 1,550 at 4.4/30 °C, soil-tare estimate, defoliation and lifter work orders, clamp lots, plow obligation, coop contract and opening NAV.
- Trigger: planting outside Mar 25–Apr 30, skipping defoliation, a generic lifter, roots left past the first hard freeze, a clamp held past 30 days or unprotected, or a low-sugar/high-tare lot.
- First effect: crusting, GDD shortfall, root breakage, tare rise, sugar loss, freeze injury and clamp temperature drift.
- Compound: sugar sliding inside 11–21%, tare climbing inside 4–20%, the 0.75–1.2 value factor moving and rot spreading between clamp lots.
- Spread: frost and rot across neighbouring clamp lots, rough lifting raising delivery-wide tare, a rejected lot going to feed.
- Persistence: failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables after the year boundary.
- First-warning surfaces: defoliation timing, frost forecast, harvest window, lift quality, clamp days and temperature, each before irreversible loss.
- Recovery at a real cost: replant, re-schedule defoliation, careful re-lift, paid clamp protection, sort, divert and plow.
- Coop parity: no bypass — the same sugar and tare truth at contract and fallback; a value factor above 1 is never promised, only the settled ticket.
- Deal before commitment: protection price against projected sugar loss at the current clamp temperature and days, and a delivery quote showing the value-factor band.
- Bounded, unit-labelled controls and an accessible clamp board with no temperature reading shown as 0 °C.

## Current UX support

Legend: yes = named surface; partial = generic gauge/record; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD out of 1,550, planted day, final day 130 | partial | partial | no | Generic stage/GDD chips `src/_astro/src/game/crop-plan.ts:117,168-172`; no beet target or final day |
| Planting window Mar 25–Apr 30 | no | partial | no | Window primitive names clamp/shatter `src/_astro/src/game/work-window.ts:3,58`; rendered only by Perennials `src/_astro/src/components/game/perennial-desk.tsx:480` |
| Defoliation card: timing window, work order, tare effect | no | partial | no | No defoliation surface; engine owns the work order |
| Lift dialog: lifter binding, crew, tare and breakage | partial | partial | no | Equipment pairing `src/_astro/src/components/game/equipment-desk.tsx:605-609`; curated field actions `src/_astro/src/game/action-catalog.ts:210,221` |
| Sugar/tare numbers and 11–21% / 4–20% bands | no | no | no | Published but unrendered `src/_elysia/app/src/protocol.ts:1645-1646`, `src/_elysia/app/src/sessions/observation.ts:1065-1066`; engine bands `src/farmbench/engine/crop-quality.ts:258-259` |
| Value factor 0.75–1.2 with estimate/settled split | no | no | no | Engine computes it `src/farmbench/engine/crop-quality.ts:308-310,350-354`; no UI field reads `valueFactor` |
| Clamp board: days held, temperature, protection, rot, sugar-loss projection | partial | partial | no | `clampCondition` and loss fields projected `observation.ts:515-529`; storage passport shows moisture/grade `src/_astro/src/components/game/storage-desk.tsx:242-312,519-538` |
| Clamp sugar/tare decay over days | no | no | no | Engine clamp decay `src/farmbench/engine/crop-quality.ts:1582-1610`; no player view |
| Frost forecast and hard-freeze warning | partial | partial | no | Weather strip `src/_astro/src/components/game/weather-strip.tsx` with window-cause words `:25`; no beet-specific freeze-to-harvest card |
| Coop delivery gate: contract, sugar, tare, sample, fallback | partial | partial | no | Generic `grainSaleGate` `src/_astro/src/game/sale-estimate.ts:189`; no sugar/tare rows |
| Recovery: re-lift, paid protection, sort, divert, plow | partial | yes | no | `collect_waste` `src/_astro/src/game/action-catalog.ts:830`; `sample_lot` `:919`; no protect verb in curated list |
| Year-boundary clamp state and plow obligation | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no clamp carry line |
| Estimates labelled vs settled ticket | partial | partial | no | Settled receipt details `src/_astro/src/components/game/action-dialog.tsx:984-1007`; no delivery quote label |
| Settlement: seed, N, fuel, clamp, freight, tare/shrink, NAV once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; NAV on Money desk `:134` |

## Gaps

- No beet field card: GDD target 1,550, final day 130 and the Mar 25–Apr 30 window appear nowhere; only generic chips (`crop-plan.ts:117,168-172`) and a window strip used solely by Perennials (`perennial-desk.tsx:480`).
- No defoliation card or timing picker, so the player cannot see what mistiming does to lift and tare.
- Sugar and tare are published (`protocol.ts:1645-1646`, `observation.ts:1065-1066`) but never rendered; `lot-quality.ts` mentions beet only as a storage hint (`:638,850,872`). The player cannot see the two numbers that decide the coop verdict.
- The value factor is entirely engine-side (`crop-quality.ts:258-259,308-310,350-354`); no UI field names it, so the prompt's "above 1 is an estimate, not a promise" rule has no surface to live on.
- Clamp decay is modelled (`crop-quality.ts:1582-1610`) and clamp fields are projected (`observation.ts:515-529`), but the storage desk renders them as flat facts (`storage-desk.tsx:525-538`), not as a 10–30 day band with a sugar-loss projection.
- Protection is a paid engine job with no curated action or dialog; there is no price-vs-projected-loss comparison before commitment.
- The delivery gate is generic moisture/sample/PHI (`sale-estimate.ts:189`) with no sugar, tare or value-factor row and no sample refusal threshold in text.
- `saleFamily` routes by unit before crop (`grain-sale-wizard.tsx:21-40`), which can mislabel a tonne-denominated beet lot.
- A clamp lot with no temperature reading has no "unavailable" rule in the desk's rendering; missing fields are simply omitted (`storage-desk.tsx:532-534`), which a player can read as safe.

## Proposed UX

- **Entry:** Crops desk → Beet field → a beet panel with Field, Defoliation, Lift, Clamp and Delivery cards; reuse the crop desk (`office-dialog.tsx:86,277`) and storage passport (`storage-desk.tsx:242-312`).
- **Field card:** stage, GDD out of 1,550, planted day and the day-130 final planting line, defoliation state, lifter binding, frost risk and clamp lots. Draw the planting window with `WorkWindowStrip` (`work-window-strip.tsx:15`) plus text-first copy.
- **Defoliation card:** the timing window as a date picker inside the safe band, the work order, and a preview of how late defoliation changes lift quality and tare; level 1, calm.
- **Lift dialog:** lifter, crew, hours, round cost, cash before → after, tonnes into clamp, and a tare chip created from the published `tarePct` (`observation.ts:1066`) with its band.
- **Clamp board:** lot ids, days held inside 10–30, temperature (or "temperature unavailable", never 0 °C), protection on/off, sugar estimate with its band, tare estimate and rot. Add a sugar-loss projection line that lowers as days/temperature worsen, from the engine band (`crop-quality.ts:1582-1610`).
- **Protection dialog:** price against projected sugar loss at the current clamp temperature and days, round cost and cash before → after, one confirmed paid action per lot with a receipt and no repeat charge (`action-dialog.tsx:1043,1129`).
- **Delivery gate:** contract status, sugar %, tare %, a value-factor **band** marked "estimate — settles at the weighbridge", sample refusal with its thresholds in text, and the fallback outlet. Only the settled ticket shows the actual factor.
- **Empty state:** "No beets yet. Plant in the spring window; a lifter and a clamp turn roots into a delivery."

## Data and server needs

- Surface `sugarPct`, `tarePct` and a value-factor band on the saleable-lot projection (`protocol.ts:1645-1646`, `observation.ts:1065-1066`), with the band from `src/farmbench/engine/crop-quality.ts:258-259`.
- Publish clamp sugar/tare decay and protection state on the storage lot (`observation.ts:515-529`) so the board can show a projected loss rather than flat facts.
- Publish the coop contract's sugar/tare thresholds and fallback outlet on the gate, so refusals name their reason.
- Publish a protection price and a one-per-lot posted flag so the UI can prevent a repeat charge.
- Fix `saleFamily` to read crop before a tonne unit (`grain-sale-wizard.tsx:21-40`).
- Redaction/privacy: the coop contract rate is the player's own term; do not surface other growers' deliveries.

## Accessibility

- Keyboard path: field list → beet card → clamp → delivery gate; the protect button and day controls are 44 px targets.
- Sugar, tare, value factor and temperature are tabular with units and stable decimals; accessible names read "Sugar, 17.2 percent" and "Tare, 6 percent — dirt and tops".
- Frost and rot are icon plus text, never colour alone (`global.css:216`).
- At 360 px the clamp board and delivery gate have no horizontal overflow.
- Reduced motion freezes the clamp temperature trace with no flashing on a freeze warning; sound is opt-in (`ui-state.ts:85`); axe is serious/critical clean at the delivery gate.

## Player mental model and learnability

- **Prerequisites:** beets go to a cooperative; sugar and dirt both decide what the load pays; roots can freeze and rot in a clamp.
- **Likely misconception:** "heavier roots mean more money." The clamp card must show that a heavy, dirty load can pay less than a clean one, using the published sugar/tare pair.
- **First success:** delivering one lot that clears the contract's sample line.
- **Teaching order:** planting window → defoliation → lift and tare → clamp holding → frost → coop grade → feed diversion.
- **Safe practice:** practice field with a small clamp; delivery is previewed and reversible before the ticket.

## Usability risks

- **Tare is misread as weight** - prevention: label it "dirt and tops" next to the tonnes; recovery: sorting shows the tare change on the next receipt.
- **Clamp protection looks optional or decorative** - prevention: show projected sugar loss versus the price at the current temperature; recovery: pay and watch the loss slow.
- **A value factor above 1 reads as a guarantee** - prevention: label the quote an estimate and show only a band; recovery: the ticket shows the settled factor.
- **A clamp lot with no temperature reading reads as safe** - prevention: show "temperature unavailable" with the last reading's age; recovery: the next sensor read fills it and history notes the gap.
- **A coop refusal reads as a bug** - prevention: name the sugar and tare thresholds and the fallback in text; recovery: feed diversion or fallback sale keeps the lot selected.

## Emotional experience and pacing

- **Before:** contract confidence at planting.
- **During:** the wait at the clamp, the nightly frost watch.
- **After:** the weighbridge verdict — satisfaction or a hard accounting.
- **Peak and ending:** the delivery ticket is the peak; the empty clamp and plowed field are the ending. Remove helplessness at the scale — every factor was visible as a band beforehand.

## Juice and feedback moments

- **Defoliation pass** (level 1): rows strip and the field card updates; reduced motion: static state; sound: none.
- **Lift begins** (level 2): tonnes tick into the clamp card and a tare chip appears; reduced motion: final count; sound: a low mechanical hum, opt-in (`ui-state.ts:85`).
- **Coop ticket** (level 3, earned): sugar, tare and the value factor land on one ticket with the net; reduced motion: final ticket; sound: a quiet stamp. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Should the player see the exact value factor before delivery, or only a band until the ticket?
- Is the clamp one pooled lot or several, and how should shared rot risk be shown on a 360 px board?
- How punitive should a missed defoliation be compared with a late lift, given neither has a surface today?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] GDD and frost risk are visible before the roots are lost.
- [ ] Clamp days and temperature are shown with a sugar-loss projection.
- [ ] The protection price is shown against the projected loss before purchase, charged once.
- [ ] Every outlet consumes the same sugar and tare truth; no relabel lifts a sample lot.
- [ ] Clamp state, rotation pressure and the plow obligation survive the year boundary.
- [ ] The delivery quote is labelled an estimate, shows a value-factor band and never promises above the settled cap.
- [ ] A clamp lot without a temperature reading shows "unavailable", never 0 °C.
- [ ] The clamp board and delivery gate are 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- The sugar, tare and value-factor models are engine calibration (`src/farmbench/engine/crop-quality.ts:258-354`); the UI only displays the published values.
- The 10–30 day clamp window, protection rules and coop fallback are engine/catalog truth.
- Settlement, tare dock and NAV are engine settlement; the UI reconciles the ticket, never recomputes.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate — notably a clamp temperature with no reading.
