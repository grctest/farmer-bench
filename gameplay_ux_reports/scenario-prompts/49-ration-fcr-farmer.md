# Ration-and-FCR farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/49-ration-fcr-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Animals desk is a strong feed-efficiency read: a Ration card shows completeness %, missing components, a switch-penalty clock with days left and health penalty and a "changing ration — production dips for N more day(s)" banner (`src/_astro/src/components/game/animals-desk.tsx:567-666`, `src/_astro/src/game/herd-plan.ts:1477-1557`); reserve meters mark estimates vs reported values (`:527-565`); a mineral-safety panel publishes copper band/dose/toxicity margin and a sale gate (`:805-961`); condition and treatment clocks are dated (`:668-693`, `:963-976`). `rationLines` publishes output multiplier, bunk cm/head and feed value/kg (`src/_astro/src/game/herd-plan.ts:1560-1632`). Missing are a dedicated Feed Desk with Mix/Water/Deliver/Growth tabs, a TMR builder with bounded shares summing 100%, a water system card and a persisted growth curve distinguishing projected from settled weight. Ration evaluation, heat intake, bunk assessment and feed-for-gain are engine truth.

## What the prompt asks for

- Read the herd: phase, weight, condition, feed/water cover, reserve days, winter ration and next feeding action.
- Build the mix: acquire feed lots, mix a TMR from ≥2 lots, set phase, quantity, transition days and bunk space with cost in view.
- Adjust for weather: size water for heat, handle frozen troughs, repair a failed water system.
- Deliver discipline: feed integer kg from a real lot, watch allocation, hunger/thirst tiers, sorting waste and switch penalty.
- Follow growth: compare the curve with persisted weight and condition after the herd tick.
- Catch hazards: moldy feed, mineral deficiency, copper toxicity, treatment and withdrawal.
- Judge the margin: reconcile feed, loss, treatment, mortality and sale value across a season and second cycle.
- Deal visible before commitment: kg, lots consumed, cost, bunk adequacy, heat-adjusted intake, switch penalty and expected gain.
- In-dialog receipt repeating the preview, with "Feed another".
- Accessibility: keyboard Feed Desk→tab→dialog, non-color hazard/adequacy, units, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header (phase, weight, condition, reserves, heat, withdrawal) | partial | partial | no | Species header + condition gauge + reserve meters + treatment clocks (`src/_astro/src/components/game/animals-desk.tsx:779-803`, `:668-693`, `:527-565`, `:963-976`). |
| Ration card / completeness | yes | yes | no | Ration card with completeness, missing components, complete/substitute badges (`src/_astro/src/components/game/animals-desk.tsx:618-666`). |
| Switch penalty preview | yes | yes | no | `RationSwitchReadout` with days left, end date, health penalty and a "production dips" banner (`src/_astro/src/game/herd-plan.ts:1477-1557`, `src/_astro/src/components/game/animals-desk.tsx:647-659`). |
| TMR builder with shares summing 100% | no | partial | no | `mix_tmr` would be a generic form; no builder (`src/_astro/src/game/action-catalog.ts` feed verbs). |
| Water system / frozen trough / repair | no | partial | no | `water` action exists; no water card or flow/trough figures (`src/_astro/src/game/action-catalog.ts:402-410`). |
| Delivery (kg, lot, bunk cm/head) | partial | yes | no | `rationLines` shows bunk cm/head and feed value/kg; `feed` action is generic (`src/_astro/src/game/herd-plan.ts:1625-1630`, `src/_astro/src/game/action-catalog.ts:392-400`). |
| Reserve meters estimate vs reported | yes | yes | no | Meter badge says "Estimate" or "Reported" (`src/_astro/src/components/game/animals-desk.tsx:551-553`). |
| Hazard states (clear/hazard/not assessed) | partial | partial | no | Copper band + deficiency flags + `NotPublished`; no mold "not assessed" state (`src/_astro/src/components/game/animals-desk.tsx:805-961`). |
| Copper toxicity / withdrawal / sale gate | yes | yes | no | Mineral panel with toxic threshold, margin, withdrawal clock and sale gate (`src/_astro/src/components/game/animals-desk.tsx:820-950`). |
| Growth curve projected vs persisted | no | no | no | No weight series; `nutritionReadout` gives condition/feed days only (`src/_astro/src/game/herd-plan.ts:1458-1476`). |
| "Not published" honesty | yes | yes | no | Grade forecast and litter panels mark unavailable lines (`src/_astro/src/components/game/animals-desk.tsx:1380-1383`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |

## Gaps

- **No Feed Desk or TMR builder.** No component shares summing 100%, adequacy meter or "missing component" refusal at commit; `RationCard` is read-only (`src/_astro/src/components/game/animals-desk.tsx:567-666`).
- **No water card.** Flow, trough spaces, frozen fraction and repair actions have no surface (`src/_astro/src/game/action-catalog.ts:402-410`).
- **No growth curve.** Projected vs persisted weight is not published; only a condition score and feed days exist (`src/_astro/src/game/herd-plan.ts:1458-1476`).
- **Hazard chip lacks three states.** Copper/deficiency are shown but mold "not assessed" vs "clear" is not a distinct blocking chip (`src/_astro/src/components/game/animals-desk.tsx:805-961`).
- **Raw ids on a player surface.** Ration id, linked rows and herd-work sessions print `font-mono` ids (`src/_astro/src/components/game/animals-desk.tsx:622-624`, `:437-438`).
- **No heat-adjusted intake or sorting-waste readout** on the delivery preview.
- **No season/second-cycle margin reconciliation.**

## Proposed UX

Reuse the Animals desk, shared `ActionDialog`, `Receipt`, `MetricGauge`, `Progress`, plan queue and inbox — no new desk.

- **Feed Desk** as tabs (Herd, Mix, Water, Deliver, Growth, Hazards, History) inside Animals, using the shared tabs component; the Herd tab reuses species header, condition gauge and reserve meters (`src/_astro/src/components/game/animals-desk.tsx:527-803`).
- **Mix**: TMR builder with ≥2 lot pickers (kg on hand, price/kg), bounded shares that total 100% with the remainder shown, an adequacy meter and a "missing component" warning; default split from the current ration, and `RationCard` reflects the saved ration.
- **Deliver**: bounded whole kg defaulted from phase need and bunk space, lot it will draw from, bunk cm/head, bounded 0–21 transition days, and a preview that puts kg, lots consumed, cost, bunk discount, switch penalty and expected gain side by side; the receipt repeats them exactly (`src/_astro/src/components/game/animals-desk.tsx:647-659`).
- **Water card**: trough count, flow (L/min), temperature, frozen fraction and repair actions; a shortfall visibly cuts intake before commit.
- **Growth tab**: persisted weight point over a projected phase band with a text summary and table toggle; label projection as estimate, never a settled number.
- **Hazards**: three distinct chips — "clear", "hazard", "not assessed" — with mold/mineral/copper/treatment/withdrawal on the lot card; "not assessed" blocks like a hazard.
- **Receipt** stays in dialog with lots consumed, kg, bunk adequacy, switch penalty, cost and herd response, "Feed another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit strip**: `ration call · lots consumed · intake Δ · reserve Δ · rejected code`.

**Mode standard.** Guided Farm juiced the mundane feed loop at level 2 — the bunk filling, the reserve days settling — with a level-3 cycle close-out for a phase change that visibly improves the margin; the mix builder and switch dialog stay at level 1 so percentages and transition days are read without distraction. Manual is a precise level-1 workspace: a nutritionist sizes a ration, books kg and reads bunk cm/head with tabular figures and inline validation, no auger sound between decisions. The AI cockpit is level 0–1: each ration call is shown with lots consumed, intake and reserve deltas and a rejected code, no efficiency-score cheerleading. In all three modes the delivery preview and receipt repeat the same lot/kg/bunk/switch lines, a projection is always labeled estimate against the persisted weight, and a hazard is one of three explicit states — clear, hazard, not assessed — so a blank never reads as safe.

## Data and server needs

- Project a herd/feed view with phase, weight, condition, feed/water reserve days, bunk score and heat index; keep the estimate/reported distinction already used by reserve meters (`src/_astro/src/components/game/animals-desk.tsx:527-565`).
- Publish ration components, completeness, missing/forbidden components, output multiplier, bunk cm/head, feed value/kg and the switch penalty clock (`src/_astro/src/game/herd-plan.ts:1486-1557`).
- Publish feed lots with kg on hand, price/kg, a distinct "not assessed" hazard state per ingredient and a mold verdict.
- Publish water flow/trough readings and a repair action; publish persisted weight separate from projected finish.
- Publish copper dose/toxicity margin, treatment withdrawal and the resulting sale gate (`src/_astro/src/components/game/animals-desk.tsx:805-961`).
- Keep ration evaluation, heat intake, water sizing, bunk assessment, feed-for-gain and mortality in the engine; the UI displays outputs.
- Redaction/privacy: lot/ration ids are farm-internal; lead with ingredient names and units, ids only as disambiguators (`src/_astro/src/components/game/animals-desk.tsx:622-624`).

## Accessibility

- Keyboard path: map → Animals desk → tab → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Hazard/adequacy carry number + icon + word; bunk gauge's accessible name carries number and word ("bunk 92%, good").
- Units everywhere: `kg`, `cm/head`, `L/min`, `days reserve`, `MJ`, `% CP`, `ppm copper`; `fmt` adds `kg`/`L`/`°C` (`src/_astro/src/components/game/animals-desk.tsx:252-261`).
- Growth curve, condition trend and intake chart have text summaries and table toggles.
- Reduced motion removes bunk fill animation; numbers final.
- 8th-grade copy; TMR, FCR, bunk, transition, copper toxicity and withdrawal explained on first use.
- At 360 px builder/gauge/preview stack with no horizontal overflow; sliders/steppers ≥44 px, axe clean with the feed dialog open.

## Player mental model and learnability

- **Prerequisites:** animals need energy, protein, fibre, minerals and water; a mix must be complete; sudden changes upset rumen; a herd eats what the bunk allows.
- **Likely misconception:** a cheaper ration is always more efficient and the herd eats everything delivered. The delivery preview shows bunk intake discount and switch penalty; the Growth tab shows response flattening.
- **First success:** mixing a complete TMR and seeing the herd hold condition through a week.
- **Teaching order:** buy → mix → feed → water → read growth → manage a transition → handle a hazard.
- **Safe practice:** practice mode with a forgiving pen; ration previewed without feeding; switch warned before confirm.

## Usability risks

- **Switch without penalty** — prevention: dialog shows transition days and expected gain dip; recovery: history marks switch and recovery.
- **Delivered ration assumed eaten** — prevention: bunk score shows sorting/refusal; recovery: reduce quantity or raise frequency.
- **Heat ignored** — prevention: heat index and adjusted intake on header; recovery: shade/water/cooler feeding time.
- **Trust risk — projected finish weight looks settled** — prevention: mark projection as estimate; recovery: persisted weight after tick.
- **Disabled-option risk** — a component with no stock stays listed with "no stock — order more" or "not assessed for mold"; recovery: shelf links to buy/assess.

## Emotional experience and pacing

- **Before:** analytical appetite — the herd as a puzzle with a feed bill.
- **During:** small, frequent adjustments; a hot week or short bunk creates urgency.
- **After:** satisfaction when reserves hold and margin improves; a lesson when a switch costs gain.
- **Peak and ending:** first phase change that visibly improves FCR is the peak; cycle close-out is the ending. Remove fiddliness — common feed should be one action.

## Juice and feedback moments

- **Feeding** (level 2): bunk gauge fills and reserve days settle; reduced motion: final numbers; sound: soft auger, opt-in.
- **Phase transition complete** (level 2): phase chip flips and gain band updates; reduced motion: static chip; sound: none.
- **Water repaired** (level 1): trough chip returns to normal; reduced motion: static; sound: water gurgle, opt-in.
- **Cycle close-out** (level 3): fed-vs-gained summary with margin; reduced motion: static; sound: warm chime, opt-in.

## Open questions

- How much ration chemistry can a student hold — component percentages or a "balanced / short protein" verdict?
- Is the bunk a per-pen number or a visual scene?
- Should the player ever see FCR as a single number, and does it teach or mislead?
- How do we make a quiet efficiency gain feel as rewarding as a calf being born?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Feeding shows lots consumed, kg, bunk adequacy and switch penalty when relevant.
- [ ] Incomplete ration refused with missing component named; water shortfall visible.
- [ ] Hazard shown as clear/hazard/not assessed, never a blank "safe".
- [ ] Copper toxicity and withdrawal persist and block outcomes; growth distinguishes projected/persisted.
- [ ] Lots/phases/minerals are pickers; no raw id or tool name on Feed Desk.
- [ ] kg/shares/transition/bunk bounded, unit-labelled and defaulted from herd state.
- [ ] A test names the switch-penalty preview.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on feed dialog.

## Core dependencies (out of scope)

- Ration evaluation, heat intake, water sizing, bunk assessment, feed-for-gain and mortality are engine models; the UI displays outputs.
- Feed ingredient prices, nutrient composition and mineral toxicity limits are catalog/engine truth.
- Night herd passes and the sale gate are engine rules; the UI surfaces results and reasons.
- If the engine cannot produce a herd-level FCR or margin, the close-out shows an honest unavailable line.
