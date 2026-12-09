# The ration-and-FCR farmer

## Verdict
**Playable with manual fallback.** Manual can mix a TMR, feed components, size water and set minerals, but Guided's feed dialog reduces structured ration arguments to a single text box, and no screen scores a ration against phase needs.

## Player loop
- Read phase needs, feed/water cover, quality, weight, condition and reserves.
- Design a phased mix, order feed lots, mix the TMR, and feed with components, ration id, kilograms, transition days and bunk space.
- Adjust for heat and water (fill/test/treat/thaw/repair troughs), avoid ration-switch penalties and keep reserves above mortality thresholds.
- Watch growth curve, hazards, minerals and copper toxicity; respect withdrawal at sale.
- Reconcile feed purchases, storage loss, treatment, weight/condition, mortality and NAV across a second cycle.

## Required actions
- Read: `get_herd_status`, `manage_livestock action=inspect|reserves|growth_curve`, `get_winter_ration`.
- Mix and feed: `order_input`, `mix_tmr`, `manage_livestock action=feed` (components, rationId, quantityKg, phase, transitionDays, bunkCmPerHead).
- Water: `manage_livestock action=water`, `manage_water`, `repair_infrastructure_asset`.
- Health: `manage_livestock action=feed moldRisk`, `action=minerals`, `set_mineral_deficiencies`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Herd needs, reserves, growth | Partial - "Check a herd" | Yes - herd picker on inspect/reserves/growth_curve | Generic run only | No needs-vs-ration comparison |
| Mix a TMR | No | Yes - components array-of-object form; product picker | Generic run only | Guided cannot mix |
| Feed with components | Partial - feed chore; array/object args become a text box | Yes | Generic run only | Guided feed cannot express components or ration id |
| Water and troughs | Partial - "Water a herd" (`manage_livestock action=water`) | Yes - `manage_water` with field/herd pickers | Generic run only | No trough sizing/flow view |
| Winter ration read | No | Yes - herd picker | Generic run only | No thermal read in Guided |
| Minerals, deficiency, copper | No | Yes - permissive mineral form | No | No deficiency status view |
| Hazards and withdrawal sale gate | No | Partial - sale tools with product picker | Generic run only | No hazard or withdrawal card |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- Guided's input controls are only select, number, boolean and text (src/_astro/src/components/game/action-dialog.tsx:181-284); structured ration arguments such as `components` are rendered as text, so the persona's core feed call cannot be composed correctly in Guided.
- Guided has no TMR mixing, ration scoring, reserves, growth curve, minerals or `manage_water`; it has feed, water, herd status and order supplies only (src/_astro/src/game/action-catalog.ts:41-337).
- No ration scorecard: `evaluateRation` output is never presented as a panel, and there is no phase-needs vs mix comparison, no bunk-space meter and no transition-day planner.
- No feed inventory coverage or shortage projection; `get_winter_ration` is Manual-only and its thermal read is not surfaced in Guided.
- Water/feed infrastructure repair needs an `assetId` that the schema form hides (src/_astro/src/components/forms/schema-form.tsx:377-378).
- Session creation exposes no seed or opening scenario.

## Recommended UX
- Add a **Nutrition** card: phase needs vs ration score, ingredient rows (product picker, kg, cost), bunk space, transition days and expected FCR, with a Mix and Feed button.
- Add feed inventory coverage (days of feed per product) and a shortage warning.
- Render a growth-curve chart from `growth_curve` and a mineral/copper deficiency panel.
- Add a trough/water card from `manage_water` with fill/test/treat/thaw and a repair shortcut.
- Add a Guided chore **Mix and feed a ration** that uses the full schema form rather than scalar controls.
- Wire the Shop trigger; add seed/opening-scenario to New Farm and Play.

## Priority
P2 - the Manual schema form already supports the complex ration objects; the main gap is a scoring/summary view and Guided parity.

## Acceptance script
1. Start a Manual session; call `get_herd_status` and `get_winter_ration`.
2. Order a feed lot, then `mix_tmr` from two feed lots; confirm the TMR lot id.
3. Feed the herd with components, ration id, kg, phase, transition days and bunk cm per head; advance and confirm intake/gain.
4. `manage_water` (fill/test) and advance; confirm thirst/water effects.
5. Set mineral deficiencies and feed a contaminated lot; confirm hazard and withdrawal.
6. Sell an animal and confirm the withdrawal gate.
7. Open Guided Farm, start the feed chore and confirm `components` renders as a plain text box.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`mix_tmr`, `manage_livestock`, `manage_water`, `get_winter_ration`, `set_mineral_deficiencies`, `order_input`); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: RF-03 (Low) - `feedHazard` recognizes only four legacy ingredient strings.
