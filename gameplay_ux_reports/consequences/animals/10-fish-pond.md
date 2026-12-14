# Fish pond - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/10-fish-pond.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - every pond action exists as a Manual tool and the pond entity is projected, but no Guided Farm surface reads it: there is no Pond desk, oxygen card, disease card, harvest card or fish sale gate in the dashboard.

## What the prompt asks for

- See the baseline: pond ids, field and acres, installed year and day, fingerlings, growth days, health, survival, ration, last care, water delivered and shortage, residue and lot ids.
- Name the trigger: overstocking, skipped care, an over or under ration, drought curtailment, an oxygen crash, disease pressure, or an out-of-season action.
- Feel the first effect: health, survival, fingerling count, ration stamp, water shortage, a notice or the disposal ledger change visibly.
- Watch it compound: mortality under the daily rate, health decline, stalled growth and disposal debt accrue under clear bounds.
- See it spread: the field and structure, water sources, weather, harvest work orders, inventory lots, buyers, shared labour and cash.
- Find it after the year boundary: pond condition and resale value, the stocked year, growth days, residue, water stamps, mortality debt and lot grade survive the rollover.
- Act on the first warning: a pond card naming cause, severity, affected ids, deadline and enabling action before the stock is lost.
- Recover at a real cost: care, correct the ration, aerate, treat, repair, wait for water, rebuild - charged once and bounded, residual damage kept.
- Face the buyer: dead, unsaleable, immature or grade C fish are discounted or refused at every outlet.
- Reconcile fingerling, feed, care and disposal cash, inventory removal, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond header: field, acres, fingerlings, growth day, health, survival, residue | no | partial | no | `ponds` projected `observe-views.ts:4719-4735` into `desks.ponds` `sessions/observation.ts:632,638`; typed `unknown` `protocol.ts:951`; no component reads it |
| Water card: litres delivered vs need, shortage, drought note | no | no | no | Water supply and drought live in `pondWaterSupplyL` `animal-enterprises.ts:445-505`; not in the pond projection |
| Oxygen card: oxygen percent, alert threshold, aeration cost | no | partial | no | `fishPondStatus` returns `oxygenPct` `animal-enterprises.ts:406`; `POND_OXYGEN_ALERT_PCT = 60` `animal-enterprises.ts:127`; `aerate` is a `manage_fish_pond` action `crop-animal-expansion.ts:739-800` |
| Disease card: pressure, threshold, treatment | no | partial | no | `diseasePressurePct` `animal-enterprises.ts:407`; threshold 50 `animal-enterprises.ts:129`; `treat` in `manage_fish_pond` |
| Ration card: plan, under, over, and their effects | no | partial | no | Ration is a `care` argument `crop-animal-expansion.ts:739-800`; `ration` in status `animal-enterprises.ts:405` |
| Harvest card: active work order, grade thresholds, ready state | no | partial | no | `create_fish_harvest_work_order` / `harvest_fish_pond` `crop-animal-expansion.ts:514-660`; grade thresholds `animal-enterprises.ts:139-143` |
| Sale gate: grade multiplier, refusal codes, lien guard | no | partial | no | `sell_fish` `crop-animal-expansion.ts:659-697`; `FISH_GRADE_MULTIPLIER` `animal-enterprises.ts:108-114`; lien guard in the tool |
| Guided actions: stock, care, aerate, treat, repair, harvest, sell | no | yes | no | All exist as tools `crop-animal-expansion.ts:473-830`; none is in the guided catalog `action-catalog.ts:44-806` |
| Warnings naming cause, severity, ids, deadline, action | partial | partial | no | Generic alerts tab `journal-panel.tsx:120-128`; pond alerts `observe-alerts.ts:1811-1856` |
| Empty state naming a field and fingerlings | no | no | no | No pond empty state; the water desk treats a pond as a water record `water-desk.tsx:26-31` |
| Year-boundary persistence visible | no | no | no | No frontend reads pond carry-over, residue or disposal debt |
| Reconcile the harvest and sale once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:249-360`; no pond-level reconciliation |

## Gaps

- The ponds desk is dead data. `desks.ponds` is projected (`sessions/observation.ts:632`) and typed `unknown` (`protocol.ts:951`), and no component in `src/_astro` references it.
- The projection is thinner than the engine. `fishPondStatus` already returns survival, ration, oxygen, disease, condition, water need, season state and late-harvest mortality (`animal-enterprises.ts:375-426`), but the observation keeps only id, field, acres, fingerlings, growth days, days remaining, harvest readiness and health (`observe-views.ts:4719-4735`).
- There is no guided fish or pond action in `action-catalog.ts`, so a student cannot stock, care, aerate, treat, repair, harvest or sell without the Manual tool browser.
- The pond is not a herd, so it never appears on the herd board or in the Animals desk herd list; it is only a water/structure record in the water desk (`water-desk.tsx:26-31,66`).
- Oxygen and disease alerts exist (`observe-alerts.ts:1811-1856`) but land in the generic alerts tab without a pond card, trend or fix.
- The sale gate is invisible: grade multipliers, immature or dead refusals and the lien guard all live inside `sell_fish` (`crop-animal-expansion.ts:659-697`), so a refusal reads as a bug.
- The harvest work order is a separate manual chain (`create_fish_harvest_work_order` -> activate -> `harvest_fish_pond`); the plan tray and work-order UI never show it as a pond step.
- The empty state, glossary and hints have no pond vocabulary; `actionHint` has no fish entry (`hints.ts:3-49`).

## Proposed UX

- **Entry:** Office -> Animals -> Ponds, or the water desk's pond record with an `Open pond desk` link. The farm map's `FSH` field tile opens the same page. The pond list shows one card per pond.
- **Pond card/header:** `POND-<year>-<n>`, field and acres, fingerlings, growth day against the target, health, survival, ration chip and residue chip. Estimates are badged `Estimate`; engine readings `Reported`.
- **Overview tab:** the season state, days growing and days remaining, harvest readiness, and the four attention chips (water, oxygen, disease, condition) that link to their cards.
- **Water card:** litres delivered against the per-acre need, the shortage percent and the drought note from the live weather, with the shared-water exposure named.
- **Oxygen card:** oxygen percent against the alert band with a small trend, and `Aerate` with its cost. The card explains what aeration does and what it does not fix.
- **Disease card:** disease pressure against the alert, the shared-water exposure, and `Treat` with its cost.
- **Ration card:** `Plan`, `Under`, `Over` as three explained choices with their growth and stress effects; `Care` posts the cost.
- **Harvest card:** the active work order (proposed, active, complete), grade thresholds, and `Create harvest order` / `Harvest` with the preview.
- **Sale gate:** grade multiplier, quantity in pounds, refusal codes for dead or immature stock, and the lien guard with the release path.
- **Primary flow:** Ponds -> oxygen chip amber -> Oxygen card -> Aerate (preview $8.00) -> oxygen rises, mortality posts -> Harvest order -> Harvest -> ticket with pounds and grade -> Sell -> settlement.

## Data and server needs

- Type `ponds` in `protocol.ts:951` as a `PondDeskView` carrying the full `fishPondStatus` fields (`animal-enterprises.ts:375-426`) instead of the current eight-field subset (`observe-views.ts:4719-4735`).
- Add the water need and shortage, drought note and shared-water exposure to the pond slice (`animal-enterprises.ts:445-505`).
- Project the fish sale gate and grade multiplier (`animal-enterprises.ts:108-114`; `crop-animal-expansion.ts:659-697`) into the pond card.
- Surface pond alerts with their enabling tool (`observe-alerts.ts:1811-1856`) inside the pond page, not only the global alerts tab.
- Add guided catalog entries for stock, care, aerate, treat, repair, harvest order, harvest and sell, backed by the existing tools (`crop-animal-expansion.ts:473-830`).
- Keep harvested pounds, grade and revenue engine-settled; the UI reconciles the ticket and never re-multiplies the grade.

## Accessibility

- Keyboard path: pond list -> pond card -> tablist (Arrow/Home/End) -> action -> Review -> Do it.
- Oxygen, disease, water shortage, residue and grade are icon + text, never colour alone.
- Numbers in litres, acres, percent, days, pounds and dollars, in `tabular-nums`, with estimate versus settled badges.
- Reduced motion: the oxygen gauge and survival trend settle instantly; no flashing on a mortality event.
- Plain copy for oxygen, disease pressure, fingerling, residue and lien, each with a first-use glossary entry.

## Player mental model and learnability

- **Prerequisites:** fish need oxygen, water, feed and space; harvest needs a work order; a pond reserves a whole field.
- **Likely misconception:** "a pond is a set-and-forget asset." The pond card shows oxygen, disease and survival moving daily, even when nothing is clicked.
- **First success:** a first harvest with a good grade and a clean ticket.
- **Teaching order:** stock -> care and ration -> water -> oxygen -> disease -> harvest -> sale -> season carry-over.
- **Safe practice:** Practice mode; aeration and harvest are previewed, and a dead lot can be disposed of instead of sold.

## Usability risks

- **A pond is stocked out of season** - prevention: the stock action shows the season window and disables outside it; recovery: wait and keep the fingerlings.
- **An oxygen dip is missed** - prevention: the oxygen card shows the trend and the alert band, and the pond card carries an attention chip; recovery: aerate at a cost and read the mortality that already posted.
- **Dead fish are sold as grade C** - prevention: the sale gate refuses dead stock with a named code; recovery: dispose with the posted cost.
- **Trust risk: the harvest weight is an estimate until the sale settles** - prevention: label the pounds and grade `Estimate`; recovery: the fish ticket shows the final weight and grade.

## Emotional experience and pacing

- **Before:** calm ownership - the quiet of a pond.
- **During:** the daily check, then an oxygen or disease card that demands action now.
- **After:** satisfaction at a harvest, or sober acceptance of a loss.
- **Peak and ending:** harvest day is the peak; the settlement ticket is the ending. Remove waiting without removing the water's pace.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings settle into the pond and the count posts exactly; reduced motion: static count; sound: water, opt-in.
- **Aeration** (level 2): the oxygen needle rises to the reported value; reduced motion: final number; sound: an aerator hum, opt-in.
- **Harvest** (level 3): net weight and grade land on one ticket, ending on the settled values; reduced motion: final ticket; sound: a quiet net splash, opt-in.
- **Mortality** (level 1): the survival number drops and the disposal cost posts; reduced motion: static number; sound: none.

## Open questions

- Should a pond be a one-season asset or carry over between years?
- How visible should disease pressure be before treatment - a trend, a band, or only the alert?
- Should the lien guard appear in the standard ruleset or only when a program loan is active?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Stocking above the per-acre cap is refused with a code and the cap shown.
- [ ] Water shortage raises stress and mortality, and both are visible.
- [ ] Oxygen below the alert triggers a notice, and aeration is a paid recovery with its effect shown.
- [ ] Disease pressure above the alert triggers a notice, and treatment is a paid recovery.
- [ ] Harvest requires an active work order, and dead fish are refused at the sale.
- [ ] The grade multiplier is applied at every fish outlet and cannot be relabelled in the UI.
- [ ] Pond condition, residue and disposal debt survive the year boundary.

## Core dependencies (out of scope)

- Mortality, growth, oxygen and disease models are engine calibration; the UI displays them.
- Stocking caps, season windows, grade multipliers and the sale guard are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The ponds desk is dead data. `desks.ponds` is projected (`sessions/observation.ts:632`) and typed `unknown` (`protocol.ts:951`), and no component in `src/_astro` references it.
  - The projection is thinner than the engine. `fishPondStatus` already returns survival, ration, oxygen, disease, condition, water need, season state and late-harvest mortality (`animal-enterprises.ts:375-426`), but the observation keeps only id, field, acres, fingerlings, growth days, days remaining, harvest readiness and health (`observe-views.ts:4719-4735`).
  - There is no guided fish or pond action in `action-catalog.ts`, so a student cannot stock, care, aerate, treat, repair, harvest or sell without the Manual tool browser.
  - The pond is not a herd, so it never appears on the herd board or in the Animals desk herd list; it is only a water/structure record in the water desk (`water-desk.tsx:26-31,66`).
  - Oxygen and disease alerts exist (`observe-alerts.ts:1811-1856`) but land in the generic alerts tab without a pond card, trend or fix.
  - The sale gate is invisible: grade multipliers, immature or dead refusals and the lien guard all live inside `sell_fish` (`crop-animal-expansion.ts:659-697`), so a refusal reads as a bug.
  - The harvest work order is a separate manual chain (`create_fish_harvest_work_order` -> activate -> `harvest_fish_pond`); the plan tray and work-order UI never show it as a pond step.
  - The empty state, glossary and hints have no pond vocabulary; `actionHint` has no fish entry (`hints.ts:3-49`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
