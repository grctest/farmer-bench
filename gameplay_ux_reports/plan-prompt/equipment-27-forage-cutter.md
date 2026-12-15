# Forage cutter/mower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-27-forage-cutter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the machinery desk already has a forage planner with the cut window, curing windrows carrying quality and moisture gauges, cure advice, a bale-window estimate, the early-cut premium and rain haircut multipliers and the baled lots, and mow/rake/bale are real actions; but the four operations are scattered across buttons, the crop scope reads as raw ids, the quality gauge has no premium marker or rain band, the rain alert offers no choices or costs, and storage capacity and full-store honesty are missing.

## What the prompt asks for

- The cutting window made tangible: a quality gauge with the early-cut premium and the rain haircut.
- The machine taught as forage-specific - alfalfa and cover mixes only, with four operations.
- Windrows and storage as part of the flow: cut, rake, store, and know when storage is full, with weather as a real gate - cut in the dry, cure in the forecast, react to rain.
- Wear, service, breakdown, repair and lay-up on one asset page.
- Every cut traceable by field, date, quality and lot.
- Guided "Cut alfalfa" card with a quality gauge and forecast, a Forage Planner with operation choice, a rain alert on a curing windrow, a storage-full notice and a cover-termination card.
- Manual: cutter in the roster; work-order forms for `harvest`, `mow_forage`, `rake_forage` and `terminate_cover`; crop-scope chips; storage panel; repair and lay-up.
- AI cockpit: a forage job view with cut timing, premium captured, rain loss, windrow handling, storage and feed value.
- Preview: acres, hours, diesel, cost, quality, premium or haircut, rain risk and a storage warning.
- After: the lot enters storage with a grade, the premium or loss appears in value, the ledger posts.
- Rain on a curing windrow produces an alert with `rake/harvest now` or `accept the haircut`, and the eventual loss shown.
- Wrong crop refused with `CROP_SCOPE_MISMATCH` explained in plain words.
- Storage full is honest: never claim bales were stored when they were not.
- Retry without double-cut acres, double fuel or a duplicate lot.
- Accessibility: reachable operation tabs, searchable field picker, gauge labels and markers, persistent icon+text rain alerts, reduced motion, units, storage table headers, 360 px, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cutter purchasable with lead, hp, width, ac/h, scope | partial | partial | no | Catalog 75 hp, 4.6 m, 5.5 ac/h, 7-day lead, scope alfalfa/cover_mix (`equipment.json:717-743`); dealer row shows hp, width, lead, raw scope ids, not ac/h (`shop-dialog.tsx:265-315`) |
| Attach cutter to a tractor | partial | partial | no | Implement configure flow (`equipment-desk.tsx:2060-2140`) |
| Mow forage action | yes | yes | no | "Mow forage" (`action-catalog.ts:279-289`); planner button (`equipment-desk.tsx:2733-2750`) |
| Rake forage action | yes | yes | no | "Rake forage" (`action-catalog.ts:290-300`) |
| Bale/harvest action | yes | yes | no | "Bale forage" (`action-catalog.ts:301-312`); separate `harvest` for the stand (`action-catalog.ts:259-268`) |
| Terminate cover action | partial | partial | no | Generic "Terminate a crop" (`action-catalog.ts:270-277`); not offered in the forage planner |
| Crop scope enforced and explained | partial | partial | no | Engine refuses a non-scoped crop at activation (`machine-capability.ts:524-560`); the shop lists raw ids with no "not for this machine" (`shop-dialog.tsx:305-309`) |
| Cut window verdict | yes | no | no | "Cut window open/closed" with detail (`equipment-desk.tsx:2752-2760`; `forage.ts:1307`; `observe.ts:587`) |
| Windrow quality and moisture gauges | yes | no | no | Gauges with safe-moisture target (`equipment-desk.tsx:2796-2820`; `protocol.ts:3182-3200`) |
| Cure advice and bale-window estimate | yes | no | no | Advice line plus `bale in ~N d (est.)` (`equipment-desk.tsx:2818-2825`) |
| Rain exposure visible | partial | no | no | Rain-hit badge and rain-risk days (`equipment-desk.tsx:2783-2789`); rain haircut only as a text multiplier (`equipment-desk.tsx:2858-2865`) |
| Early-cut premium at the cut decision | partial | no | no | Multiplier printed after the planner (`equipment-desk.tsx:2858-2865`); no premium marker or cut-now-versus-wait comparison |
| Storage capacity and full-store honesty | partial | partial | no | Baled lots listed with kg, moisture, quality and value (`equipment-desk.tsx:2867-2900`); destination is a raw storage id at bale time (`registry-work-order-forage.ts:200-215`); no capacity bars or full notice |
| Forage log by field and lot | no | no | no | Lots are a current list, not a history |
| Preview deal (operation, acres, hours, litres, dollars, quality, premium, rain) | no | no | no | Generic dry run (`action-dialog.tsx:427-530`) |
| Invalid operations disabled with a reason | partial | partial | no | Buttons disabled with `title` only (`equipment-desk.tsx:2740-2745`) |
| Retry guard | partial | no | no | Engine validates windrow acres and one lot per cut (`registry-work-order-forage.ts:160-215`); no UI retry state |
| AI forage job view | no | no | no | Generic trace (`decision-trace-panel.tsx:163-230`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The operations are not a coherent set. Mow, rake and bale are buttons in the planner while harvest and terminate cover live elsewhere in the catalog (`action-catalog.ts:260-312`), so the "four operations of one machine" mental model never forms.
- Wrong crop is explained only after a refused submit. The scope is enforced engine-side (`machine-capability.ts:524-560`) and displayed as raw ids in the shop; there is no "This cutter is for alfalfa and cover mixes" line beside the action, and no greyed "not for this machine" chips.
- The quality gauge is missing. The windrow card has quality and moisture meters, but no premium marker, no rain band, and no plain verdict ("Cut now: premium" / "Rain coming: cut or risk it"); the premium exists only as a multiplier sentence (`equipment-desk.tsx:2858-2865`).
- Rain is a badge, not an alert. `rainHits` and `rainRiskDays` are shown (`equipment-desk.tsx:2783-2789`), but there is no estimate of the eventual haircut and no `Rake now` / `Accept the haircut` choice with costs.
- The cut window says open/closed but not what waiting costs - there is no quality-if-cut-today versus quality-if-waiting comparison - and storage is a list, not a plan: no capacity, no free space, no full-store notice, and the bale form's destination is a storage id (`registry-work-order-forage.ts:200-215`) rather than named barns with space.
- Terminate cover in the forage flow is absent, and its N/residue result is not shown (see the mulcher report).
- No preview of the operation's acres, hours, fuel, quality or premium; the dry run is generic.
- No forage history by field and lot with date, quality, premium or haircut and storage.
- The shop never prints acres per hour or explains the crop scope in words.
- No AI view of timing, premium captured or rain loss.

## Proposed UX

- **Forage planner** becomes operation-first: four tabs `Mow`, `Rake`, `Harvest`, `Terminate cover`; invalid tabs are disabled with the reason on the tab ("nothing cut", "no windrow", "not a cover"). The tabs read as one machine with four jobs.
- **Crop scope chips** in the planner header and the shop card: `Alfalfa`, `Cover mix`; every other crop is a grey chip `not for this machine`, and the refusal names the right machine when one exists.
- **Quality gauge** for the selected stand or windrow: 0-100 with the early-cut premium marker and a shaded rain-haircut band; the verdict is a sentence, and `Cut today` versus `Wait one day` shows the premium difference as an estimate.
- **Windrow card** keeps the quality/moisture gauges and cure advice, adds the bale-window date, and hosts the rain alert.
- **Rain alert** on a curing windrow: "Rain in 2 days - the haircut would cost about x% of value" with `Rake now`, `Bale now` (when in band) and `Accept the haircut`; each choice states its cost.
- **Storage panel**: capacity bars per forage store with free tonnes, quality by lot, and a full-store notice that offers `Sell` or `Move` - and never claims a bale was stored when it was not.
- **Terminate cover** in the forage flow shows the biomass N and residue it books, linking to the mulcher's planner.
- **Preview block** on every operation: acres, hours, litres, dollars, quality estimate, premium or haircut and rain risk, plus a storage line when the lot could not be stored.
- **Receipt stage**: settled acres, fuel, hours, cost and the lot's grade and premium (or haircut); `Rake next` and `Done`.
- **Forage log** in Records: field, day, operation, acres, quality, premium or haircut, storage and feed value.
- Primary flow: alfalfa at peak -> Cut card -> planner with quality gauge -> Mow -> windrow card -> rake if needed -> bale -> storage grade -> premium booked.

## Data and server needs

- Project storage capacity and free space per forage store (the desk currently lists lots only, `equipment-desk.tsx:2867-2900`).
- Project the premium-if-cut-today versus wait and the rain haircut as numbers tied to each windrow, not only the global multipliers (`foragePricingView`, `observation.ts:3466-3490`).
- Project crop scope with display names plus a right-machine hint for the refusal.
- Show `acresPerHour` and `workingWidthM` on the shop row; both are already in `DealerMachineView` (`protocol.ts:2895-2910`).
- Return operation validity reasons per tab from the engine instead of a bare disabled button.
- Expose windrow width if the engine models it; otherwise state that the cutter has no live settings beyond the operations.
- Project a forage history slice (field, lot, day, operation, acres, quality, premium/haircut, storage) for the log.
- For the AI cockpit, tag each forage step with timing, quality and premium captured, and the rain loss when it happens.

## Accessibility

- The operation tabs are a real tablist, reachable by keyboard, with accessible names matching their visible labels; disabled tabs announce their reason through `aria-describedby`.
- The field picker is searchable and keyboard operable; the primary action follows the preview in DOM order.
- The quality gauge uses labels and a marker, announced as "quality 92, premium marker at 88, verdict cut now" - never colour alone.
- Rain alerts use icon + text and persist until resolved.
- Reduced motion removes windrow and gauge animation; count-ups end on the settled value.
- Units are shown (ac, ac/h, %, h, L, hp, m, t); money uses separators.
- Storage tables have headers and readable rows.
- At 360 px the tabs, gauge and storage table stack without horizontal overflow, targets are 44 px, and axe is clean with the planner and the rain alert open.

## Player mental model and learnability

- **Prerequisites:** the student knows forage (alfalfa or a cover mix) is cut, dried and stored as feed.
- **Likely misconception:** this is a general mower. It is forage-specific with four operations, and only alfalfa and cover mixes are in scope.
- **First success:** cut one alfalfa field with the guided operation and watch the windrow appear with its quality.
- **Teaching order:** crop scope -> the four operations -> the quality gauge and premium -> rain risk -> storage -> cover termination.
- **Safe practice:** a rejected job does not double-cut or double-charge, and full storage never claims bales were stored when they were not.

## Usability risks

- **Taking the cutter to an out-of-scope crop** - prevention: scope chips grey out other crops with "not for this machine"; recovery: the refusal explains and suggests the right machine.
- **Ignoring the rain forecast on a curing windrow** - prevention: the rain alert shows the eventual haircut and offers rake/harvest now or accept; recovery: the loss is shown on the lot with its cause.
- **Assuming full storage blocks everything** - prevention: the notice reflects the engine's actual rule; recovery: sell/move actions in the notice.
- **Confusing the early-cut premium with profit** - prevention: the gauge shows quality and premium together; recovery: lot value reconciles both.
- **An operation tab greyed out with no reason** - prevention: the reason is on the tab; recovery: the planner points to the valid next operation.
- **A missing moisture or quality reading treated as prime** - prevention: "quality not measured" rather than a high grade; recovery: the field card offers a sample before cutting.
- **Rain loss discovered only after it happens** - prevention: the alert shows the haircut and the choices with costs; recovery: the loss is recorded on the lot.

## Emotional experience and pacing

- **Before:** a race against the sky.
- **During:** watchful, timing-driven work.
- **After:** satisfaction when the premium is captured; honest loss when rain wins.
- **Peak and ending:** the quality gauge at cut time is the peak; the stored lot's grade is the ending. Remove the blind spot of an unnoticed cloud.

## Juice and feedback moments

- **Mowing pass** (level 2): a windrow appears behind the cutter on the map; reduced motion: instant; sound: cutter drone, opt-in.
- **Quality gauge** (level 1): the premium marker and rain band shift with the verdict; reduced motion: text verdict; sound: none.
- **Rain alert** (level 1): the alert persists on the windrow card with choices and costs; reduced motion: same; sound: none.
- **Lot stored** (level 2): the storage panel grades the lot; reduced motion: instant; sound: none.

## Open questions

- Is the early-cut premium large enough to make waiting versus cutting a real decision?
- Can students keep four operations straight, or should the planner show only the valid next operation?
- Does cover termination belong on this machine's UI at all?

## Acceptance criteria

- [ ] A student can mow, rake and store forage without reading JSON or a tool name.
- [ ] The early-cut premium and the rain haircut are visible before confirming.
- [ ] The crop scope is explicit in words, and an out-of-scope crop is refused with a suggestion.
- [ ] Rain on a curing windrow produces a visible alert with actionable choices and their costs.
- [ ] Storage capacity and lot quality are inspectable, and full storage is never misreported.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Cover termination books its N and residue in the same flow.
- [ ] Retrying a rejected job does not double-charge or double-cut.
- [ ] No raw tool name, JSON or id appears on the forage surface; the four operations read Mow, Rake, Harvest and Terminate cover, and invalid operations are disabled with the reason on the tab, not hidden.
- [ ] The quality estimate, early-cut premium and rain haircut are labelled estimates, and an unmeasured lot shows "quality not measured", never a prime grade.
- [ ] The deal (operation, acres, hours, litres, dollars, quality, premium/haircut, rain risk) is visible before commit, and the receipt keeps the lot grade and premium or haircut.
- [ ] At 360 px the planner and storage table have no horizontal overflow and axe is clean with the rain alert open; a test names the storage honesty rule (never claim bales were stored when full storage blocked intake).

## Core dependencies (out of scope)

- The exact quality, premium, rain-loss, storage and feed-value math, fuel burn and drying model are engine-owned.
- Crop scope, working width, tractor requirement, operations and lead time come from the catalog (`equipment.json:717-743`).
- Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the UI reflects the actual rule rather than promising a block the simulation does not enforce.
- Canopy-style windrow-width settings should appear only if the engine models them.
- Repair quotes, downtime and auction economics are engine numbers.
