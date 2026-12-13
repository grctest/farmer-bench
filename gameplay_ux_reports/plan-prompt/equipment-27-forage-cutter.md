# Forage cutter/mower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-27-forage-cutter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Needs core work** - the dashboard shows baled forage lots and raw alerts, but there is no forage planner, no mow/rake actions in the action catalog, no windrow projection and no quality gauge, so the cut-rake-store flow exists only as a generic `manage_forage` form and engine alerts.

## What the prompt asks for

- Make the cutting window tangible: a quality gauge with the early-cut premium and the rain haircut.
- Teach that the machine is forage-specific: alfalfa and cover mixes only, four distinct operations.
- Make windrows and storage part of the flow: cut, rake, store, and know when storage is full.
- Make weather a real gate: cut dry, cure in the forecast, react to rain.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Trace every cut by field, date, quality and lot.
- Provide a Forage Planner, quality gauge, crop-scope chips, windrow card, storage panel, rain alert and a cover-termination card.
- Queue "cut, rake, harvest" with holds on rain or full storage, and show the AI's timing, premium captured and feed value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage Planner with crop scope, stage, moisture, quality, forecast | no | partial | no | Only the generic `manage_forage` specialist form (`registry-work-order-forage.ts:31-60`); no field or windrow projection reaches the planner |
| Quality gauge with premium marker and rain band | no | no | no | Quality and drying are engine-side (`forage.ts:528-594`) and the premium prices cut timing (`940-949`); nothing is rendered |
| Crop-scope chips (alfalfa/cover only) | no | no | no | The catalog scope is `["alfalfa","cover_mix"]` (`equipment.json:735-740`) and the engine refuses mismatches (`machine-capability.ts:807-830`), but the UI never shows the scope |
| Windrow card (width, drying days, rain exposure, rake) | no | no | no | Windrow state is engine data (`forage.ts:217-240`); only baled lots are projected (`observation.ts:1228-1232`) |
| Storage capacity and quality by lot | partial | partial | no | Forage lots with moisture, quality and risk badges (`equipment-desk.tsx:1488-1520`); structure capacity gauge (`storage-desk.tsx:322-341`); no forage-store capacity or full-store next action |
| Four operations cut/rake/harvest/terminate | partial | partial | partial | `manage_forage` schedules mow/rake/bale (`registry-work-order-forage.ts:31`); harvest is the generic operation gated on a pending cut (`registry-work-orders.ts:478-500`); terminate is the `Terminate a crop` action (`action-catalog.ts:144-152`) |
| Rain alert on a curing windrow with choices | partial | no | partial | `forageAlerts` emits "Rain hit the windrow" (`forage.ts:1595-1640`) into the alerts list (`observe-views.ts:4409`); the journal renders it as plain text (`journal-panel.tsx:346-372`) |
| 7-day lead visible | partial | partial | no | Delivery window on the machine dossier (`equipment-desk.tsx:901-931`); catalog lead is 7 days (`equipment.json:745`) |
| Cutter asset page | partial | partial | partial | Generic dossier (`equipment-desk.tsx:758-1261`); bale calibration is a supported routine (`machinery-logistics.ts:120`) |
| Forage log by field and lot | no | no | no | Records is a generic id index (`records-dialog.tsx:38-60`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No forage verbs in the action catalog.** `manage_forage` is a specialist tool, so mow/rake/bale are buried in a generic schema form rather than the four labeled operations the prompt describes (`registry-work-order-forage.ts:31-60`; `action-catalog.ts:879-885` only has `Sell forage`).
- **Windrows are invisible.** The dashboard receives baled lots but not curing windrows, moisture, drying days or rain hits (`observation.ts:1228-1232`; `forage.ts:217-240`), so the central "curing in the forecast" tension cannot be shown.
- **No quality gauge or premium.** The early-cut premium and per-day delay loss are computed in the engine (`forage.ts:940-949`) but never previewed before a cut.
- **Crop scope is discovered by error.** The scope exists in the catalog and engine (`equipment.json:735-740`; `machine-capability.ts:807-830`); the player only meets `CROP_SCOPE_MISMATCH` after submitting.
- **Rain alerts are passive.** The alert says rain hit the windrow but offers no `rake/harvest now` or `accept the haircut`, and no eventual loss figure (`forage.ts:1618-1625`).
- **Storage full is a notice, not a decision.** Bale intake is capacity-gated (`forage.ts:987-1000`) and produces a `FORAGE_BALE_BLOCKED` result (`1154-1200`), but the UI shows no capacity bars per forage store and no sell/move actions.
- **The cover-termination card and the operation tabs do not exist**, and there is no forage log or lot history.

## Proposed UX

- **Forage card** on an alfalfa or cover-mix field: `Alfalfa - quality 92% - rain in 2 days`, a quality gauge 0-100 with the premium marker and a rain-haircut band, and a verdict `Cut now: premium` / `Wait: quality rising` / `Rain coming: cut or risk it`.
- **Forage Planner** dialog: operation tabs `Cut | Rake | Store | End cover` with only the valid next operation emphasized; a searchable field picker where alfalfa and cover mix are enabled and others are greyed with `not for this machine`; a windrow picker for rake/store; a preview with `Acres`, `Hours`, `Diesel`, `Quality est.`, `Premium est.` or `Haircut est.`, `Rain risk` and a storage warning.
- **Windrow card**: width, drying days, rain exposure and a `Rake` button.
- **Rain alert** on the windrow card with two choices - `Rake/harvest now` and `Accept the haircut` - and the eventual loss in quality points and money.
- **Storage panel**: one bar per forage store with used/free, lots sorted by quality, moisture and combustion risk, and a full-store notice with `Sell` and `Move` actions.
- **Cutter asset page**: condition ring, hours, service due, attached tractor, bale calibration status.
- **Records**: a forage log by field and lot with date, operation, quality, premium or haircut and storage.
- **Primary flow:** field card -> planner -> operation -> preview with premium/haircut and rain risk -> confirm -> windrow appears -> rake -> store -> lot graded in storage -> next action.
- **AI cockpit:** each step as a trace group with cut timing, quality, premium captured, rain loss, storage destination and feed value (`decision-trace-panel.tsx:190-200`).

## Data and server needs

- Project forage windrow fields (id, field, status, moisture, quality, rain hits, drying) into `TurnContext`; today only baled lots flow through `extendedSystems.forage` (`observation.ts:1228-1232`; `forage.ts:217-240`).
- Add typed `mow_forage`, `rake_forage` and `bale_forage` operations to the action catalog from `manage_forage` (`registry-work-order-forage.ts:31`).
- Publish pre-commit quality, premium and rain-loss estimates; the engine already computes the multipliers (`forage.ts:940-949`).
- Include the machine crop scope in the view or action target filter (`equipment.json:735-740`; `machine-capability.ts:807-830`).
- Surface `FORAGE_BALE_BLOCKED` as a typed card with sell/move actions (`forage.ts:1154-1200`).
- Add forage storage capacity and lot grades to `EquipmentDeskView` or the storage desk (`protocol.ts:988-996`, `1137-1148`).
- Emit a typed forage lot and cut record for the log.

## Accessibility

- Operation tabs are reachable by keyboard and the field picker is searchable; the primary action follows the preview.
- The quality gauge uses labels and a marker, not color alone; the premium and rain bands are named in text.
- Rain alerts use icon plus text and persist until resolved.
- Reduced motion removes windrow and gauge animation; the verdict text remains.
- Units shown: ac, ac/h, %, h, L, hp, m, t; money with separators; storage tables have headers.

## Player mental model and learnability

- **Prerequisites:** the student knows forage (alfalfa or a cover mix) is cut, dried and stored as feed.
- **Likely misconception:** this is a general mower. It is forage-specific with four operations - cut, rake, harvest, terminate cover - and only alfalfa and cover mixes are in scope.
- **First success:** cut one alfalfa field with the guided operation and watch the windrow appear.
- **Teaching order:** crop scope, the four operations, the quality gauge and premium, rain risk, storage, then cover termination.
- **Safe practice:** a rejected job does not double-cut or double-charge, and full storage never claims bales were stored when they were not.

## Usability risks

- **Taking the cutter to an out-of-scope crop** - prevention: scope chips grey out other crops; recovery: the refusal explains and suggests the right machine.
- **Ignoring rain on a curing windrow** - prevention: the alert shows the eventual haircut and offers rake/harvest now or accept; recovery: the loss is shown when it happens.
- **Assuming full storage blocks everything** - prevention: the notice reflects the engine's actual rule; recovery: sell/move actions in the notice.
- **Confusing the early-cut premium with profit (trust)** - prevention: the gauge shows quality and premium together, both labeled `est.`; recovery: the stored lot value reconciles them.

## Emotional experience and pacing

- **Before:** a race against the sky.
- **During:** watchful, timing-driven work with a windrow to manage.
- **After:** satisfaction when the premium is captured; an honest loss when rain wins.
- **Peak and ending:** the quality gauge at cut time is the peak; the stored lot's grade is the ending. Remove the blind spot of an unnoticed cloud.

## Juice and feedback moments

- **Mowing pass** (level 2): a windrow appears behind the cutter on the map; reduced motion: instant; sound: cutter drone, opt-in.
- **Quality gauge** (level 1): the premium marker and rain band shift with the verdict; reduced motion: text verdict; sound: none.
- **Rain alert** (level 1): the alert persists on the windrow card with choices and costs; reduced motion: same; sound: none.
- **Lot stored** (level 2): the storage panel grades the lot and stamps its value; reduced motion: instant; sound: none.

## Open questions

- Is the early-cut premium large enough to make waiting versus cutting a real decision?
- Can students keep four operations straight, or should the planner show only the valid next operation?
- Does the cover-termination operation belong on this machine's UI at all?

## Acceptance criteria

- [ ] A student can mow, rake and store forage without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The early-cut premium and the rain haircut are visible before confirming.
- [ ] The crop scope is explicit and an out-of-scope crop is refused with a suggestion.
- [ ] Rain on a curing windrow produces a visible alert with actionable choices.
- [ ] Storage capacity and lot quality are inspectable, and a full store offers sell/move.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Cover termination books its N and residue in the same flow.
- [ ] Retrying a rejected job does not double-charge or double-cut.

## Core dependencies (out of scope)

- The quality, premium, rain-loss, storage and feed-value math, fuel burn and drying model are engine-owned.
- Crop scope, working width, tractor requirement, operations and lead time come from the catalog.
- Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the UI must reflect the actual rule.
- Repair quotes, downtime and auction economics are engine numbers.
