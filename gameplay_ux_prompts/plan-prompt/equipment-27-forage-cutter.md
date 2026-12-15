# Forage cutter/mower - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-27-forage-cutter.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The alfalfa is at its peak and the sky is deciding your profit. You cut before the premium slips, rake a clean windrow, and get it into storage before the rain. Every day of timing is money, and every dark cloud is a threat you can read.

## Goals

- Make the cutting window tangible: a quality gauge with the early-cut premium and the rain haircut.
- Teach that this machine is forage-specific: alfalfa and cover mixes only, with four distinct operations.
- Make windrows and storage part of the flow: cut, rake, store, and know when storage is full.
- Make weather a real gate: cut in the dry, cure in the forecast, react to rain.
- Keep the cutter's wear, service, breakdown, repair and lay-up in the same asset page.
- Every cut traceable by field, date, quality and lot.

## Where it appears

- **Guided Farm:** a "Cut alfalfa" card with a quality gauge and forecast; a **Forage Planner** with operation choice; a rain alert on a curing windrow; a storage-full notice; a cover-termination card.
- **Manual:** the cutter in the machinery roster; work-order forms for `harvest`, `mow_forage`, `rake_forage` and `terminate_cover`; crop-scope chips; storage panel; repair and lay-up forms.
- **AI cockpit:** a forage job view showing the model's cut timing, premium captured, rain loss, windrow handling, storage and the resulting feed value.

## Core loop

1. **Notice** - the field card shows "Alfalfa - quality 92% - rain in 2 days" and the cutter chip reads "Ready - alfalfa/cover mix only".
2. **Choose** - open the planner and pick the operation: cut, rake, harvest or terminate cover.
3. **Adjust** - choose the field and windrow; the preview shows acres, hours, diesel, quality, premium and rain risk.
4. **Confirm** - review the premium if cut today versus waiting, and the rain haircut if it rains.
5. **See** - the forage lot enters storage with a quality grade; the premium or haircut posts to value.
6. **Continue** - rake and bale/ensile, or terminate the cover before planting.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease cutter | Shop > Machinery | New, used or lease | Cash or lease posts; 7-day lead |
| Attach | Cutter card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Mow forage | Field card, plan queue | Field, windrow width if exposed | Forage cut; windrow created; diesel and hours charged |
| Rake forage | Field card, plan queue | Field, windrow | Windrow merged/turned; drying improves |
| Harvest forage | Field card, plan queue | Field, storage destination | Forage lot stored; quality graded |
| Terminate cover | Cover card | Field | Cover ends; biomass N and residue booked |
| Service / repair | Cutter card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Cutter card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Cutter | Private or auction | Proceeds or receivable |

- Operation tabs (Mow / Rake / Harvest / Terminate cover) lead the form; operations invalid for the field's state are disabled with the reason; windrow width, if exposed, is bounded; field, windrow and storage destination are pickers.

## Screens and panels

- **Forage Planner:** field picker with crop (alfalfa or cover mix only), stand stage, moisture, quality, forecast; operation tabs; preview of acres, hours, diesel, quality, premium/haircut and cost.
- **Quality gauge:** 0-100 with the early-cut premium marker and a rain-haircut band; a plain verdict ("Cut now: premium" / "Wait: quality rising" / "Rain coming: cut or risk it").
- **Crop-scope chips:** Alfalfa, Cover mix - other crops shown greyed with "not for this machine".
- **Windrow card:** windrow width, drying days, rain exposure, rake action.
- **Storage panel:** capacity bars for hay/forage lots, quality by lot, and a full-store notice with next actions.
- **Cutter asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 7-day lead, 75 hp, 4.6 m, 5.5 ac/h, crop scope.
- **Records:** forage log by field and lot with date, quality, premium/haircut and storage.

## Feedback and consequences

- **Before commitment:** acres, hours, diesel, cost, quality estimate, premium or haircut, rain risk, and a storage warning.
- **After commitment:** the lot enters storage with a grade; the premium or loss appears in the value; the ledger posts.
- **Rain on windrow:** a curing-windrow alert with "rake/harvest now" or "accept the haircut", and the eventual loss shown.
- **Wrong crop:** refused with CROP_SCOPE_MISMATCH explained ("This cutter is for alfalfa and cover mixes").
- **Storage full:** mowing and raking remain possible only if the engine allows it; the UI must not claim bales were stored when they were not. If full storage blocks intake, the notice says so and offers sell/move.
- **Wear:** a low-condition cutter covers fewer acres and leaves a rougher windrow in the preview.
- **The deal before the trigger:** the preview shows the operation, acres, hours, litres, dollars, quality estimate, premium or haircut and rain risk in one block, plus a storage line when the lot could not be stored.
- **In-dialog receipt:** the result stage seals the step and keeps the settled acres, fuel, hours, cost and the lot's grade and premium (or haircut) with "Rake next" / "Done".

## Progression and unlocks

- Unlocks with the first alfalfa or cover-mix field; the first cut is guided with a fixed operation.
- Later unlocks: premium timing, raking, storage management, cover termination, crop-scope awareness, service and repair.
- Knowledge cards: "The early-cut premium", "Rain is a haircut", "Cut, rake, store".

## Failure and recovery

- **7-day lead not cleared:** delivery tracker plus alternative.
- **Out-of-scope crop:** refusal with the correct machine suggestion.
- **Wet field / frost:** refusal with next window.
- **Rain on windrow:** alert with actionable choices and their costs.
- **Full storage:** notice with sell/move actions; no silent loss.
- **Missing operator / dry tank / grounded cutter:** specific card and next step.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-cut acres, no double fuel, no duplicate lot.

## Workers and automation

- Cutting is a crew duty with a tractor-operator requirement; the crew panel shows hours and skill.
- A forage plan can be queued ("cut, rake, harvest") and delegated; the queue shows each step and will hold on rain or full storage.
- The AI cockpit shows each step with timing, quality and premium captured, ideal for comparing a bold model to a cautious one.

## Accessibility and comfort

- Keyboard: operation tabs are reachable; the field picker is searchable; the primary action follows the preview.
- Quality gauge uses labels and a marker, not color alone.
- Rain alerts use icon + text and persist until resolved.
- Reduced motion removes windrow and gauge animation.
- Units shown (ac, ac/h, %, h, L, hp, m, t); money with separators.
- Storage tables have headers and readable rows.
- At 360 px the operation tabs, quality gauge and storage table stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner and the rain alert open.
- The quality gauge announces its value, the premium marker and the verdict as text, and the operation tabs' accessible names match their visible labels.

## Player mental model and learnability

- **Prerequisites:** the student knows forage (alfalfa or a cover mix) is cut, dried and stored as feed.
- **Likely misconception:** this is a general mower. It is forage-specific with four operations - cut, rake, harvest, terminate cover - and only alfalfa and cover mixes are in scope.
- **First success:** cut one alfalfa field with the guided operation and watch the windrow appear.
- **Teaching order:** crop scope, the four operations, the quality gauge and premium, rain risk, storage, then cover termination.
- **Safe practice:** a rejected job does not double-cut or double-charge, and full storage never claims bales were stored when they were not.

## Usability risks

- **Taking the cutter to an out-of-scope crop** - prevention: crop-scope chips grey out other crops with "not for this machine"; recovery: the refusal explains and suggests the right machine.
- **Ignoring the rain forecast on a curing windrow** - prevention: the rain alert shows the eventual haircut and offers rake/harvest now or accept; recovery: the loss is shown when it happens.
- **Assuming full storage blocks everything** - prevention: the notice reflects the engine's actual rule rather than promising a block it cannot enforce; recovery: sell/move actions in the notice.
- **Confusing the early-cut premium with profit**: prevention: the gauge shows quality and the premium marker together; recovery: the lot value in storage reconciles both.
- **An operation tab greyed out with no reason** - prevention: invalid operations (rake with no windrow, harvest with nothing cut) are disabled with the reason on the tab; recovery: the planner points to the valid next operation.
- **A missing moisture or quality reading treated as prime** - prevention: an unmeasured lot shows "quality not measured" rather than a high grade; recovery: the field card offers a sample before cutting.
- **Rain loss discovered only after it happens** - prevention: the curing-windrow alert shows the eventual haircut and the choices with costs; recovery: the loss is recorded on the lot with its cause.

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
- Does the cover-termination operation belong on this machine's UI at all?

## Acceptance criteria

- [ ] A student can mow, rake and store forage without reading JSON or a tool name.
- [ ] The early-cut premium and the rain haircut are visible before confirming.
- [ ] The crop scope is explicit, and an out-of-scope crop is refused with a suggestion.
- [ ] Rain on a curing windrow produces a visible alert with actionable choices.
- [ ] Storage capacity and lot quality are inspectable.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Cover termination books its N and residue in the same flow.
- [ ] Retrying a rejected job does not double-charge or double-cut.
- [ ] No raw tool name, JSON or id appears on the forage surface; the four operations read Mow, Rake, Harvest and Terminate cover, and out-of-scope crops are refused in plain words with the right machine suggested.
- [ ] Invalid operations for the field's state are disabled with the reason on the tab, not hidden.
- [ ] The quality estimate, early-cut premium and rain haircut are labelled estimates, and an unmeasured lot shows "quality not measured", never a prime grade.
- [ ] The deal (operation, acres, hours, litres, dollars, quality, premium/haircut, rain risk) is visible before commit, and the receipt keeps the lot grade and premium or haircut.
- [ ] At 360 px the planner and storage table have no horizontal overflow and axe is clean with the rain alert open; a test names the storage honesty rule (never claim bales were stored when full storage blocked intake).

## Core dependencies (out of scope)

- The exact quality, premium, rain-loss, storage and feed-value math, fuel burn and drying model are engine-owned.
- Crop scope, working width, tractor requirement, operations and lead time come from the catalog.
- Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the UI should reflect the actual rule rather than promise a block the simulation does not enforce.
- Repair quotes, downtime and auction economics are engine numbers.
