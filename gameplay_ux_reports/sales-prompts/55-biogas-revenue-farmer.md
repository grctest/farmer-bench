# Biogas digester - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/55-biogas-revenue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The core has a real digester with herd, power and cash gates, a flat annual biogas settlement that also books a valued digestate coproduct, and an application tool that returns nutrients to a field; but the dashboard offers only a bare `Build a digester` button - no requirements checklist, no feedstock or digestate gauge, no revenue ticket, no digestate planner - and the settlement and application tools are only generic specialist entries, so the loop has no designed surface.

## What the prompt asks for

- A digester project with requirements: herd size, power, manure supply and capital.
- Feedstock flowing: manure in, gas and digestate out, on a readable gauge.
- Revenue posted as a clear annual settlement tied to the digester, not a mystery credit.
- Digestate returned to fields as a real nutrient benefit the player can apply and see.
- The trade-off taught: capital tied up and dependence on the herd you keep.
- A Biogas card under Diversify with a requirements checklist when locked, a digester card and a digestate planner.
- Warnings for a herd too small to feed it, unavailable power and full digestate storage.
- Manual: Diversify > Biogas and Nutrients > Digestate. AI cockpit: the model's build, feedstock routing and revenue.
- A failed build leaves cash and the farm unchanged with the unmet requirement named.
- A resale/dispose card when the digester can be sold, and an empty state that frames the locked project as an aspiration.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Requirements checklist with current/target | no | partial | no | Gates in `diversified-enterprises.ts:1075-1130`; gate numbers surface only through the dry-run preview `action-dialog.tsx:249-357` |
| Digester card: feedstock gauge, revenue, days since payment | no | no | no | Only a count badge `water-desk.tsx:446`; no digester reference in `manure-desk.tsx:187-469` |
| Build with capital, revenue and payback preview | partial | partial | no | Action `action-catalog.ts:859-863`; generic preview `action-dialog.tsx:264-357`; data `diversified-enterprises.ts:1190-1210` |
| Annual revenue ticket tied to the digester | partial | partial | no | `settle_biogas_revenue` `diversification.ts:347-380` is only a generic specialist action `action-catalog.ts:1262-1277`; generic journal `journal-panel.tsx:199-227` |
| Digestate planner with nutrient preview and apply | partial | partial | no | `apply_digestate` `diversification.ts:381-420` is only a specialist action; manure wizard handles manure only `manure-spread-wizard.tsx:59-88` |
| Digestate storage/capacity warning | no | no | no | Digestate lots accumulate in inventory; no storage gauge or warning in `manure-plan.ts:45-152` |
| Power dependency visible | no | partial | no | Build refuses `power_unavailable` `diversified-enterprises.ts:1094-1104`; banner shows code only `outcome-banner.tsx:179-231` |
| Cumulative revenue against capital | no | no | no | `annualRevenueCents` and capital exist in state `diversified-enterprises.ts:1118-1130`; never compared in UI |
| Resale/retire card | partial | partial | no | `retire_enterprise` `diversification.ts:641-726` is only a specialist action `action-catalog.ts:1262-1277`; resale share `diversified-enterprises.ts:270` |
| Empty state as an aspiration | no | no | no | No Biogas card exists |
| Model's build, feedstock routing and revenue | no | no | no | Transcript tool names only `protocol.ts:270-277`; `build_digester` maps to `other` `decision-trace.ts:85-97` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- There is no Biogas card and no Diversify hub. The only frontend trace of a digester is the catalog action (`action-catalog.ts:859-863`), the digestate glossary entry (`glossary.ts:422-427`) and a generic count badge on the Water & Energy desk (`water-desk.tsx:446`).
- The build button is not gated in the UI. Availability is phase-level, so the player can open the form with no herd; the herd, power and cash checks only appear after the dry run (`diversified-enterprises.ts:1083-1110`), and the banner then shows `Precondition failed.` or `Scale not met.` via the fallback (`language.ts:32-37`) without `requiredHead`/`currentHead`.
- The conversion preview mis-signs the project. `capitalCents`, `annualRevenueCents`, `navDeltaCents` and `decommissionLiabilityCents` are all positive cents, so the waterfall lists capital and liability as credits (`settlement-preview.ts:224-229,262-279`) and there is no net key, so no ticket is produced at all (`settlement-preview.ts:148-190`).
- Settlement has no designed entry: `settle_biogas_revenue` (`diversification.ts:347-380`) is not a guided definition (`action-catalog.ts:48-947`), only a generic specialist action (`action-catalog.ts:1262-1277`), so the annual payment, the digestate lot and the handling cost arrive with no ticket or project context.
- The digestate loop has no designed entry: `apply_digestate` (`diversification.ts:381-420`) is a specialist action, the manure wizard only spreads manure (`manure-spread-wizard.tsx:59-88`), and `nutrientPreview` (`manure-plan.ts:160-179`) is never fed digestate values.
- Digestate looks sellable but is not. Every inventory lot appears in `saleableLots` (`observe-views.ts:868-872`), including digestate, while `byproductSaleGate` refuses it with `digestate is applied to fields rather than sold` (`diversified-enterprises.ts:305-320`) - a dead end discovered after opening a sale.
- The feedstock story is missing: the engine derives digestate from herd head at settlement (`diversified-enterprises.ts:1234-1235`) and the revenue is a declared flat contract (`BIOGAS_REVENUE_IS_FLAT` `diversified-enterprises.ts:288-301`), but no card shows `head fed`, a gauge, or the flat-vs-coproduct split.
- Power is a gate but not a state: the failure names `buy_automation` and `refuel_generator` (`diversified-enterprises.ts:1094-1104`), yet only the first enabling tool survives in the banner (`outcome-banner.tsx:91-98,221-231`).
- No glossary entry for biogas, feedstock or payback; Digestate exists but is defined only as "residual material" (`glossary.ts:422-427`).

## Proposed UX

- **Biogas card** (Water & Energy, beside Energy; mirrored under Manure): when locked, a requirements checklist - `Herd 90 / 100 head`, `Power available`, `Capital $20,000`, each with a check or a reason and a fix link (`View herd`, `Refuel generator`, `Borrow on the operating line`). When built, a digester chip with `$10,000/yr flat`, `next settlement day 365`, condition and a `Digestate 1.2 t` chip.
- **Build sheet** (Review): capital as a debit, `Annual biogas $10,000`, `Payback 2.0 years`, `Decommission reserve $2,000`, `Digestate value ~$X/yr (estimate)`, and a `NAV effect` line; a footer note `Revenue is flat; digestate scales with your herd`.
- **Digester card**: feedstock gauge showing `head fed` against the gate and a `days of manure` estimate, gas output as an estimate, `days since last payment`, a digestate storage gauge with kg and value, and the two verbs `Settle revenue` (when due) and `Plan digestate`.
- **Revenue ticket**: period, `Biogas (flat) $10,000`, `Digestate booked 1,200 kg · $24`, `Handling -$12`, `Cash +$9,988`, cumulative to date, and a footer `Paid once per year - already settled for year 2` when re-opened.
- **Digestate planner**: field picker with soil and crop, application rate in tonnes, an N-P-K preview (`N 34 · P2O5 12 · K2O 30` with `estimate`), a capacity limit, a `versus raw manure` comparison row, and `Apply digestate` with the field card updating afterward.
- **Project detail**: cumulative revenue against capital, resale value and retire action with the decommission discharge shown.
- **Primary flow**: Water & Energy > Biogas > checklist > fix herd/power > Build > preview > project card > settle > ticket > digestate planner > field.
- **Empty state**: `No digester. A herd of 100 head and available power make one pay.` with the two requirement chips inline.

## Data and server needs

- Surface `get_enterprise_status`'s `digesterStatus` (`diversification.ts:505-543`) as a typed `biogas` view: installed, head and shortfall, gate, flat revenue, decommission, condition, settlement day, digestate lots.
- Add `settle_biogas_revenue`, `apply_digestate` and `retire_enterprise` to the guided action definitions with previews (`action-catalog.ts:48-947`).
- Type the settlement breakdown (flat revenue, digestate kg/value, handling cost, coproduct inventory) that `settleBiogasRevenue` already returns (`diversified-enterprises.ts:1300-1335`).
- Exclude digestate from the saleable-lots list, or mark it `not sellable - apply to a field` with the enabling action, instead of letting a sale form open (`observe-views.ts:868-872`; `diversified-enterprises.ts:305-320`).
- Feed digestate nutrient content into `nutrientPreview` and the manure planner so the field preview is real (`manure-plan.ts:160-179`).
- Show the herd and power requirement sources (`context.herds`, `power` observation) on the checklist rather than only in the tool response.
- Add glossary entries for biogas, feedstock and payback beside Digestate (`glossary.ts:422-427`).

## Accessibility

- Keyboard path: Water & Energy > Biogas > checklist row > fix link > Build > Review > project card > settle > planner.
- The requirements checklist uses text plus icon (`met` / `needs 10 more head`), never color alone.
- The feedstock and storage gauges carry a number (`68% full, 12 days`), and nutrient values are tabular with units (`kg`, `N-P-K`).
- The revenue ticket is a real table with a text summary; the flat and coproduct lines are separately labeled.
- Reduced motion removes the flame and the spreader animation; the field's final nutrient values appear in the same pass.
- Mode labels stay visible: `Guided Farm` on the card, `Manual · Human` on the form, `AI` on the cockpit.

## Player mental model and learnability

- **Prerequisites:** the student knows the herd size, that manure is produced, and that a digester is a capital asset with an annual return.
- **Likely misconception:** the digester runs itself once built and the payment is profit. It needs power, it pays a flat amount, and the digestate is a separate valued coproduct; the card must show all three.
- **First success:** meet the herd and power gates, build, collect the first settlement, and apply digestate to one field.
- **Teaching order:** read the locked checklist > grow the herd > preview capital and revenue > build > settle > plan digestate > see the field change.
- **Safe practice:** the card is visible but locked as an aspiration, so the student studies the requirements without spending anything, and the build preview is a dry run.

## Usability risks

- **Building a digester the herd cannot feed** - prevention: the checklist shows `90 of 100 head` and the build button stays gated; recovery: `View herd` or a smaller requirement explanation.
- **Letting digestate storage fill and losing nutrients** - prevention: the digester card warns at high storage with kg and value; recovery: `Plan digestate` applies it to a field.
- **Ignoring the power dependency** - prevention: the checklist shows power state with a reason; recovery: `Refuel generator` or wait for the grid.
- **Treating biogas revenue as profit** - prevention: the project card shows cumulative revenue against capital and a labeled payback; recovery: the ticket restates payback.
- **Opening a digestate sale that cannot complete** - prevention: the lot row says `not sellable - apply to a field`; recovery: the row links to the planner.

## Emotional experience and pacing

- **Before:** aspiration while the requirements are still out of reach.
- **During:** the satisfaction of watching the checklist flip and the feedstock gauge respond to the herd.
- **After:** pride in a closed loop - waste in, gas and fertilizer out.
- **Peak and ending:** the first revenue ticket is the peak; the digestate application closing the nutrient loop is the ending. Remove any feeling that the revenue is a mystery credit.

## Juice and feedback moments

- **Requirements check** (level 1): each gate flips to a check with current and target; reduced motion: instant check; sound: none.
- **Build complete** (level 3, first digester only): the dome rises and the feedstock gauge fills; reduced motion: final dome and gauge values; sound: low thrum, opt-in.
- **Revenue ticket** (level 2): the ticket posts and cash counts to the settled amount, with digestate and handling lines visible; reduced motion: final amount with cumulative total; sound: none.
- **Digestate application** (level 2): the field's nutrient bars rise as the spreader passes; reduced motion: bars jump to final values; sound: none.

## Open questions

- Should the digester's revenue scale with herd size, or stay flat once built?
- Is the "versus raw manure" comparison enough to teach digestate's value?
- What herd gate makes the digester feel earned without making it unreachable in a first season?

## Acceptance criteria

- [ ] A student can see why the digester is locked and what unlocks it, with current and target numbers.
- [ ] Building requires the gates and shows capital, revenue, payback and decommission before confirmation.
- [ ] Revenue lands in cash with a ticket tied to the digester, separating the flat biogas and the digestate coproduct.
- [ ] Digestate application changes field nutrients and is visible afterward.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A locked or failed build leaves the farm unchanged and names the blocker.
- [ ] The herd-size and power dependencies are visible, not hidden.
- [ ] Digestate is never offered as a sellable product.

## Core dependencies (out of scope)

- Digester capital, annual revenue, gate thresholds and resale share are engine/catalog values (`diversified-enterprises.ts:262-301`).
- Manure production and digestate nutrient content come from the herd/environmental systems.
- Power availability comes from the power system (`power-system.ts:236-246`).
- NAV treatment of the digester asset and its decommission payable comes from scoring.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no Biogas card and no Diversify hub. The only frontend trace of a digester is the catalog action (`action-catalog.ts:859-863`), the digestate glossary entry (`glossary.ts:422-427`) and a generic count badge on the Water & Energy desk (`water-desk.tsx:446`).
  - The build button is not gated in the UI. Availability is phase-level, so the player can open the form with no herd; the herd, power and cash checks only appear after the dry run (`diversified-enterprises.ts:1083-1110`), and the banner then shows `Precondition failed.` or `Scale not met.` via the fallback (`language.ts:32-37`) without `requiredHead`/`currentHead`.
  - The conversion preview mis-signs the project. `capitalCents`, `annualRevenueCents`, `navDeltaCents` and `decommissionLiabilityCents` are all positive cents, so the waterfall lists capital and liability as credits (`settlement-preview.ts:224-229,262-279`) and there is no net key, so no ticket is produced at all (`settlement-preview.ts:148-190`).
  - Settlement has no designed entry: `settle_biogas_revenue` (`diversification.ts:347-380`) is not a guided definition (`action-catalog.ts:48-947`), only a generic specialist action (`action-catalog.ts:1262-1277`), so the annual payment, the digestate lot and the handling cost arrive with no ticket or project context.
  - The digestate loop has no designed entry: `apply_digestate` (`diversification.ts:381-420`) is a specialist action, the manure wizard only spreads manure (`manure-spread-wizard.tsx:59-88`), and `nutrientPreview` (`manure-plan.ts:160-179`) is never fed digestate values.
  - Digestate looks sellable but is not. Every inventory lot appears in `saleableLots` (`observe-views.ts:868-872`), including digestate, while `byproductSaleGate` refuses it with `digestate is applied to fields rather than sold` (`diversified-enterprises.ts:305-320`) - a dead end discovered after opening a sale.
  - The feedstock story is missing: the engine derives digestate from herd head at settlement (`diversified-enterprises.ts:1234-1235`) and the revenue is a declared flat contract (`BIOGAS_REVENUE_IS_FLAT` `diversified-enterprises.ts:288-301`), but no card shows `head fed`, a gauge, or the flat-vs-coproduct split.
  - Power is a gate but not a state: the failure names `buy_automation` and `refuel_generator` (`diversified-enterprises.ts:1094-1104`), yet only the first enabling tool survives in the banner (`outcome-banner.tsx:91-98,221-231`).
  - No glossary entry for biogas, feedstock or payback; Digestate exists but is defined only as "residual material" (`glossary.ts:422-427`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
