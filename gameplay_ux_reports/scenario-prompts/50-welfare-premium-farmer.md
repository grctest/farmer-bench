# Welfare-premium farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/50-welfare-premium-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard publishes the welfare band and its components: `welfareReadout` returns band, score, premium multiplier, eligibility, component scores (space, housing, health, bedding, SCC, care, procedures, facilities) and issues (`src/_astro/src/game/herd-plan.ts:1634-1691`); the Certification desk renders a Welfare certification card with status, `% premium` badge, per-herd band/score and "meets / below welfare standard" (`src/_astro/src/components/game/certification-desk.tsx:222-429`). The buyer card names price/payment multipliers and marks unpublished histories honestly (`src/_astro/src/components/game/buyer-card.tsx:39-117`), and sale gates and treatment clocks are shared across outlets (`src/_astro/src/game/herd-plan.ts:855-918`). Missing are the dedicated Welfare Desk with a care ledger calendar, housing/paddock rest, transport load planner, and a per-outlet premium comparison that marks estimate until the ticket settles. Welfare scoring, multipliers, stocking penalties and transport effects are engine truth.

## What the prompt asks for

- Read welfare state: herd/farm scores, bands, premium multipliers, care ages, neglect flags, housing and transport readiness.
- Keep care current: record feed, water, bedding, cleaning, vaccination, deworming, trim, shearing, inspection, vet and disposal with intervals/coverage/gaps.
- House humanely: capacity, headroom, fence/water gates, 21-day paddock rest, residual limits and stocking density.
- Handle gently: calving assistance, routine procedures, shearing with dystocia risk, skilled operators and paid complications.
- Transport carefully: condition/hours a load will use, mortality/shrink risk and the price effect per outlet.
- Settle the premium: which outlet pays the multiplier, which applies a processor floor, which ignores the standard.
- Prove the year: reconcile care/housing/transport/treatment against premium cash, blocked sales, mortality and NAV.
- Deal visible before commitment: care cost, band effect, capacity, procedure risk, transport shrink/mortality and premium per outlet.
- In-dialog receipt marking premium estimate vs settled, with "Do another".
- Accessibility: keyboard Welfare→tab→task→dialog, non-color band/risk, units, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Welfare band + score + multiplier + factors | yes | yes | no | `welfareReadout` and Certification desk Welfare card (`src/_astro/src/game/herd-plan.ts:1664-1691`, `src/_astro/src/components/game/certification-desk.tsx:295-429`). |
| Care ledger (intervals, coverage, gaps, last/next) | no | partial | no | No care calendar; `husbandry_task` is a generic action (`src/_astro/src/game/action-catalog.ts:596-634`). |
| Housing capacity / paddock rest / stocking density | no | partial | no | No housing/pasture panel on the welfare path (`manage_pasture` action only). |
| Husbandry / dystocia / shearing | partial | partial | no | `assist-birth`, `husbandry-shear`, routine procedures exist as actions (`src/_astro/src/game/action-catalog.ts:471-491`, `:616-624`). |
| Transport load planner (hours, condition, shrink, mortality) | no | no | no | No load planner; `haul-load`/`sell-livestock` are generic (`src/_astro/src/game/action-catalog.ts:727-732`). |
| Premium per outlet (multiplier / floor / none) | partial | partial | no | Buyer card shows price multiplier; no per-outlet welfare treatment table (`src/_astro/src/components/game/buyer-card.tsx:39-92`). |
| Premium estimate vs settled on ticket | partial | partial | no | Shared receipt marks estimate vs settled lines; no welfare-specific premium line (`src/_astro/src/components/game/action-dialog.tsx:178-190`). |
| Sale gate across outlets | yes | yes | no | Ordered gate with not-published checks and remedies (`src/_astro/src/game/herd-plan.ts:855-918`, `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`). |
| Treatment withdrawal / complications in record | yes | yes | no | Treatment clocks name product and days (`src/_astro/src/game/herd-plan.ts:1705`). |
| "Not published" honesty | yes | yes | no | Buyer card marks missing delivery/penalty histories (`src/_astro/src/components/game/buyer-card.tsx:43-65`, `:105-117`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| AI cockpit welfare view | no | no | partial | Decision trace lists calls/rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No Welfare Desk or care ledger.** Care tasks are generic `husbandry_task` actions (`src/_astro/src/game/action-catalog.ts:596-634`); no interval/coverage/gap calendar exists.
- **No housing/paddock/stocking panel** on the welfare path; no 21-day rest or residual readout.
- **No transport load planner.** Hours, condition, shrink and mortality risk are not shown before a load is booked.
- **No per-outlet premium comparison.** The buyer card shows a price multiplier but not whether an outlet pays the welfare multiplier, applies a floor or ignores it (`src/_astro/src/components/game/buyer-card.tsx:39-92`).
- **Premium estimate vs settled is generic.** The shared receipt marks estimate lines but no welfare premium line with its basis (`src/_astro/src/components/game/action-dialog.tsx:178-190`).
- **Raw ids on a player surface.** Welfare card and buyer card print `font-mono` ids (`src/_astro/src/components/game/certification-desk.tsx:380`, `src/_astro/src/components/game/buyer-card.tsx:136`).
- **No season reconciliation** of care/housing/transport/treatment against premium cash, blocked sales and NAV.

## Proposed UX

Reuse the Certification desk's Welfare card, the Animals desk, shared `ActionDialog`, `Receipt`, `MetricGauge`, `CalendarStrip`, plan queue, inbox and `SaleGateBanner` — no new desk; present as a Welfare tab/drawer.

- **Welfare header**: band (number + word + icon), premium multiplier, care overdue count, stocking pressure, transport readiness and certification flag, reusing `welfareReadout` and the band meter (`src/_astro/src/game/herd-plan.ts:1664-1691`).
- **Score tab**: band meter with each contributing factor and a trend; the existing component scores provide the "why" without inventing one.
- **Care tab**: ledger calendar per task with last done, interval, next due, coverage and a gap list, with a crew roster beside it; unavailable hands stay grouped with reasons (`src/_astro/src/game/entity-options.ts:74-119`).
- **Housing tab**: capacity bar, headroom, fence/water chips, a paddock map with rest days, residual and stocking density; a "21 days rest" countdown.
- **Husbandry tab**: calving watch with dystocia risk, procedure cards with skill/complication and a shearing card with the annual guard.
- **Transport tab**: load planner with head, weight, hours derived from distance shown against the limit, expected shrink and mortality risk, and the price effect per outlet before the load is booked.
- **Premium tab**: an outlet comparison table — welfare multiplier vs processor floor vs none — with the net for the same lot on every row, reusing `buyerFacts`/`BuyerCard` vocabulary (`src/_astro/src/components/game/buyer-card.tsx:39-92`); the premium line is marked estimate on the plan and settled on the ticket.
- **Receipt** stays in dialog with band delta, premium line marked estimate/settled, cash and next care date, "Do another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit strip**: `welfare call · band Δ · outlet premium · rejected code`.

**Mode standard.** Guided Farm lets care be the rhythm and the premium the payoff: level 1 for a care-round stamp, level 2 for a paddock turning ready or a load delivered, level 3 for the first premium sale and the certification recap — earned, skippable, numerically honest. The care calendar, transport planner and outlet comparison stay at level 1 because the player is weighing hours, shrink and net. Manual is level 1: a welfare lead records tasks, plans a load and compares outlets with focus, bounded head/hours and no meter animation behind a decision. The AI cockpit is level 0–1: each welfare call shows the band delta, outlet premium and rejected code with no moralizing or "good farmer" praise. In every mode the premium line is marked estimate until the ticket settles, outlets state whether they pay the multiplier, apply a floor or ignore welfare, and a failed audit is information rather than shame.

## Data and server needs

- Project a welfare view with band, score, multiplier, eligibility, component scores and issues (`src/_astro/src/game/herd-plan.ts:1634-1691`); also the certification card projection (`src/_astro/src/components/game/certification-desk.tsx:222-280`).
- Publish care tasks with interval, last/next due, coverage and gaps; publish paddock rest days, residual and stocking density.
- Publish transport hours derived from distance, condition, shrink and mortality risk, and the price effect per outlet.
- Publish, per outlet, whether it pays the multiplier, applies a processor floor, or ignores welfare, with the net for the same lot; never infer a premium the engine does not attribute.
- Publish premium estimate vs settled with basis; keep the sale gate's authoritative reason (`src/_astro/src/components/game/sale-gate-banner.tsx:134-138`).
- Keep welfare scoring, band thresholds, multipliers, stocking penalties and transport effects in the engine; the UI displays outputs.
- Redaction/privacy: herd/buyer ids are farm-internal; lead with herd/brand names, ids only in disambiguators (`src/_astro/src/components/game/buyer-card.tsx:136`).

## Accessibility

- Keyboard path: map → Welfare tile → tab → task → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Band/risk/premium carry number + word + icon, never only a meter color (`src/_astro/src/components/game/certification-desk.tsx:380-392`).
- Units everywhere: `head`, `AU/ha`, `cm residual`, `hours`, `% shrink`, `$/head`, `days rest`; `multiplier` formats `×1.08` (`src/_astro/src/components/game/buyer-card.tsx:17-19`).
- Band trend and stocking chart have text summaries and table toggles.
- Reduced motion removes band meter animation; numbers final.
- 8th-grade copy; band, premium multiplier, AU/ha, residual, shrink and dystocia explained on first use.
- At 360 px care ledger/paddock map/outlet table stack with no horizontal overflow; roster controls/steppers ≥44 px, accessible names match visible content ("band 3 of 5, premium x1.08"), axe clean with care dialog open.

## Player mental model and learnability

- **Prerequisites:** animals need care and space; welfare is a condition, not a sticker; a rested paddock regrows; transport stress costs weight and sometimes lives.
- **Likely misconception:** a welfare label automatically raises every price. The Premium tab compares outlets and shows which pays, applies a floor or ignores the standard.
- **First success:** completing a care round and seeing the band hold or rise.
- **Teaching order:** care → housing → husbandry → transport → premium → certification.
- **Safe practice:** practice mode with a small herd; transport load previewed; sale cancellable before confirm.

## Usability risks

- **Completed task read as premium** — prevention: care row shows done but band/outlet premium separate; recovery: Score tab shows factors.
- **Label assumed to gate every outlet** — prevention: each outlet names multiplier/floor/none beside price; recovery: comparison table.
- **Transport hours underestimated** — prevention: planner computes hours from distance and shows limit; recovery: split load.
- **Trust risk — premium shown before sale settles** — prevention: mark estimate on plan, settled on ticket; recovery: settled ticket.
- **Disabled-option risk** — an outlet below the minimum welfare standard stays listed, disabled with the failing factors; recovery: Score tab names them.

## Emotional experience and pacing

- **Before:** pride and duty — the animals depend on a routine.
- **During:** steady care with small worries — a lame ewe, unrested paddock, long load.
- **After:** satisfaction when premium posts; discomfort when an audit fails.
- **Peak and ending:** first premium sale is the peak; certification recap is the ending. Remove moralizing — failures are information, not shame.

## Juice and feedback moments

- **Care round complete** (level 1): ledger rows stamp done and band settles; reduced motion: static; sound: soft pen tick, opt-in.
- **Premium sale** (level 3): multiplier line lights and net counts to settled; reduced motion: final ticket; sound: warm coin, opt-in.
- **Paddock rested** (level 2): card turns ready after 21 days; reduced motion: static badge; sound: none.
- **Transport delivered** (level 2): load card stamps delivered with shrink/mortality; reduced motion: static; sound: low truck door, opt-in.

## Open questions

- Should welfare be a single band or separate standards (housing, handling, transport) with separate premiums?
- How much premium should be visible before sale, and how much discovered?
- Is the processor floor a fair second path or a trap?
- Can a student feel label vs practice in a short season?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Band shows factors and trend; care tasks show intervals/coverage/gaps.
- [ ] Housing shows capacity, rest days, residual, stocking density; transport shows hours/condition/shrink/mortality.
- [ ] Premium screen separates multiplier, floor, none; welfare rejection names failing factors.
- [ ] Care/premium post once; no repeated shearing or care credit.
- [ ] Herds/tasks/outlets/crew are pickers; no raw id or tool name on Welfare surface.
- [ ] Head/hours/condition bounded, unit-labelled and defaulted from lot; limit shown before booking.
- [ ] A test names the estimate-to-settled premium transition.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on care dialog.

## Core dependencies (out of scope)

- Welfare scoring, band thresholds, premium multipliers, stocking penalties and transport effects are engine models; the UI displays outputs.
- Processor minimums, outlet rules and animal prices are catalog/engine truth.
- The sale gate, care ledger and paddock rest are engine rules; the UI surfaces state and reason.
- If the engine cannot attribute a premium to a lot, the ticket says "no welfare premium applied".
