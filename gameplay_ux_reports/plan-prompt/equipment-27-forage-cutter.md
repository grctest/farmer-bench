# Forage cutter/mower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-27-forage-cutter.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a useful new finding: the engine already projects a `forageCutWindow` verdict (`canCut` plus plain detail) into the equipment desk (`protocol.ts:3355-3359`), but no planner uses it. The guided catalog has Mow, Rake and Bale chores (`action-catalog.ts:283-316`) and the cover-mix row carries biomass, a service credit and a termination window (`field-ops-plan.ts:190-218`), yet the prompt's four-operation tab set (Mow/Rake/Harvest/Terminate cover), quality gauge with premium and rain haircut, and in-dialog lot receipt are not built. There is also no guided `terminate_cover` verb — the only "Terminate a crop" chore calls `terminate_crop` (`action-catalog.ts:274-281`).

## What the prompt asks for

- Guided Farm: "Cut alfalfa" card with quality gauge and forecast, a Forage Planner with operation choice, a rain alert on a curing windrow, a storage-full notice and a cover-termination card.
- Manual: cutter in machinery roster, work-order forms for `harvest`, `mow_forage`, `rake_forage` and `terminate_cover`, crop-scope chips, storage panel, repair and lay-up.
- AI cockpit: job view with cut timing, premium captured, rain loss, windrow handling, storage and feed value.
- Operation tabs (Mow / Rake / Harvest / Terminate cover) lead the form; invalid operations for the field state are disabled with the reason on the tab; windrow width bounded; field, windrow and storage are pickers.
- Quality gauge 0-100 with early-cut premium marker and rain-haircut band and a plain verdict.
- Pre-commit: acres, hours, litres, dollars, quality estimate, premium or haircut, rain risk and storage warning.
- Rain on a curing windrow produces a persistent alert with "rake/harvest now" or "accept the haircut" and the loss shown when it lands.
- Storage full: never claim bales were stored when they were not; show sell/move actions; owned lots graded by quality.
- In-dialog receipt with the lot's grade and premium/haircut, "Rake next" / "Done".

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guided Mow / Rake / Bale chores | yes | yes | no | `action-catalog.ts:283-316` |
| Four operation tabs incl. Terminate cover | no | partial | no | No `terminate_cover` verb; `action-catalog.ts:274-281` is `terminate_crop` |
| Crop scope explicit + out-of-scope refusal | partial | partial | no | `shop-dialog.tsx:180-184` raw scope; `language.ts:523` `CROP_SCOPE_MISMATCH` |
| Weather / cut-window gate | partial | partial | no | `protocol.ts:3355-3359` `forageCutWindow` projected, not rendered |
| Quality gauge with premium / rain band | no | no | no | `game/field-ops-plan.ts` has no forage quality type |
| Rain alert on curing windrow | no | no | no | No projected rain-loss field; `tool-codes.ts:593` only a bale code |
| Storage capacity + lot quality | yes | yes | partial | `components/game/storage-desk.tsx:391-411,641-696`; `game/lot-quality.ts:844-883` |
| Storage honesty when full | partial | partial | no | `language.ts:33,79` `STORAGE_FULL`; no in-dialog claim check |
| Cover termination window / biomass | partial | partial | no | `field-ops-plan.ts:190-218`; `field-pass-planner.tsx:175-201` |
| Pre-commit deal (acres/hours/L/$/quality/risk) | no | partial | no | `action-dialog.tsx:506-541` generic preview |
| In-dialog lot receipt with grade + premium | no | yes | partial | `action-dialog.tsx:1043-1134` generic receipt |
| Asset page wear/service/lay-up | yes | yes | no | `equipment-desk.tsx:1419-1483,1610-1654,1077-1119` |
| Shop card 7-day lead / 5.5 ac/h / scope | partial | yes | no | `shop-dialog.tsx:139-179`; `equipment.json:717-747` |
| No raw ids on forage surface | partial | partial | partial | `field-pass-planner.tsx:179`; `machine-care-wizard.tsx:116` |
| AI trace of timing / rain / premium | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- The projected weather gate is unused. `protocol.ts:3355-3359` publishes `forageCutWindow: { canCut, detail }`, but `action-catalog.ts:283-316` and `field-pass-planner.tsx` never render it; the prompt's rain gate is therefore invisible until a rejection.
- No quality gauge, premium marker or rain-haircut band exists in the frontend; `field-ops-plan.ts` has stone/weed/cover helpers but no forage quality helper.
- No rain alert on a curing windrow and no windrow card; `tool-codes.ts:593` `FORAGE_BALE_BLOCKED` and `language.ts:801` `NO_FORAGE_STAND` are only post-hoc codes.
- The four tabs are three chores plus a different tool: Mow/Rake/Bale exist (`action-catalog.ts:283-316`), "Harvest" is not a forage-labelled verb, and "Terminate cover" calls `terminate_crop` (`274-281`) rather than `terminate_cover`. The prompt insists the operation names stay distinct.
- Storage-full handling lives in the storage desk (`storage-desk.tsx:391-411`) and generic codes (`language.ts:33,79`); there is no in-dialog check that prevents claiming bales were stored when intake was blocked.
- The receipt is generic (`action-dialog.tsx:1043-1134`), so lot grade, premium/haircut and "Rake next" are absent.
- Raw field/machine ids remain (`field-pass-planner.tsx:179`, `machine-care-wizard.tsx:116`).

## Proposed UX

- **Forage Planner:** reuse `FieldPassPlanner` (`field-pass-planner.tsx:203-230`) with four tabs named Mow / Rake / Harvest / Terminate cover; map them to the existing `mow-forage`, `rake-forage`, `bale-forage` and a cover action, disabling invalid tabs with the reason on the tab. Do not rename `terminate_cover` to `terminate_crop` in copy.
- **Weather gate:** surface the already-projected `forageCutWindow` (`protocol.ts:3355-3359`) as a plain sentence on the tab and in the preview; if `canCut` is false, keep the reason visible and offer the next dry window.
- **Quality gauge:** add a 0-100 gauge with the early-cut premium marker and a rain-haircut band, with a verdict "Cut now: premium" / "Wait: quality rising" / "Rain coming: cut or risk it". Source numbers must be engine-projected; otherwise show "quality not measured", never a prime grade.
- **Windrow + rain alert:** a windrow card with width, drying days, rain exposure and a persistent alert offering "rake/harvest now" or "accept the haircut", with the loss recorded on the lot with its cause.
- **Storage honesty:** before commit, show capacity and lot quality from `storage-desk.tsx:391-411` and `lot-quality.ts:844-883`; if intake is blocked, the receipt says nothing was stored and offers sell/move.
- **Receipt:** extend `ReceiptStage` (`action-dialog.tsx:1043-1134`) with the settled lot grade and premium/haircut, plus "Rake next" / "Done".
- **Manual / AI cockpit:** Manual keeps the four operations as distinct schema forms with bound windrow width and labelled storage picker; the AI cockpit shows timing, quality and premium as level-0 chips (`decision-trace-panel.tsx`).

## Data and server needs

- `forageCutWindow` is already projected (`protocol.ts:3355-3359`); the frontend must render it, not request a new tool.
- Project quality 0-100, early-cut premium and rain-haircut figures; `field-ops-plan.ts` currently has no forage quality helper.
- Project a windrow state (width, drying days, rain exposure) and a rain-loss estimate, or show explicit not-published states.
- Project whether storage intake is blocked for this lot so the dialog can avoid claiming bales were stored (`storage-desk.tsx:391-411` has capacity but no intake gate).
- Crop scope, working width, tractor requirement, operations and lead time are catalog facts (`equipment.json:717-747`).
- Repair quotes, downtime and auction economics are engine-owned.

## Accessibility

- Keyboard: operation tabs reachable, field picker searchable, primary action follows the preview; focus trapped and restored (`action-dialog.tsx:166`).
- Quality gauge uses labels and a marker, not colour alone; rain alerts use icon + text and persist until resolved.
- Units: ac, ac/h, %, h, L, hp, m, t; money with separators and tabular figures.
- Reduced motion removes windrow/gauge animation (`styles/global.css:216-217,263`).
- 360 px: tabs, gauge and storage table stack with no horizontal overflow, 44 px targets, axe clean with the planner and rain alert open.
- Tab accessible names match visible labels; "Mow", "Rake", "Harvest", "Terminate cover" are distinct names.

## Player mental model and learnability

- **Prerequisites:** the student knows forage (alfalfa or a cover mix) is cut, dried and stored as feed.
- **Likely misconception:** this is a general mower. It is forage-specific with four operations and only alfalfa/cover mixes in scope; the crop-scope chips and refusal teach the correction.
- **First success:** cut one alfalfa field with the guided operation and watch the windrow appear.
- **Teaching order:** crop scope → four operations → quality gauge and premium → rain risk → storage → cover termination.
- **Safe practice:** a rejected job does not double-cut or double-charge; full storage never claims bales were stored when they were not.

## Usability risks

- **Out-of-scope crop** - prevention: crop-scope chips grey other crops with "not for this machine"; recovery: refusal suggests the right machine (`language.ts:523`).
- **Trust risk — rain loss discovered only after it happens** - prevention: rain alert shows the eventual haircut and choices with costs before commit; recovery: loss recorded on the lot with its cause.
- **Assuming full storage blocks everything** - prevention: notice reflects the engine's actual rule; recovery: sell/move actions in the notice.
- **Premium confused with profit** - prevention: gauge shows quality and premium together; recovery: lot value in storage reconciles both.
- **Disabled tab with no reason** - prevention: invalid operations keep a reason on the tab; recovery: planner points to the valid next operation.
- **Missing quality read as prime** - prevention: "quality not measured"; recovery: sample before cutting.

## Emotional experience and pacing

- **Before:** a race against the sky.
- **During:** watchful, timing-driven work.
- **After:** satisfaction when the premium is captured; honest loss when rain wins.
- **Peak and ending:** the quality gauge at cut time is the peak; the stored lot's grade is the ending. Remove the blind spot of an unnoticed cloud.

## Juice and feedback moments

- **Mowing pass** (level 2): windrow appears behind the cutter; reduced motion: instant; sound: opt-in cutter drone.
- **Quality gauge** (level 1): premium marker and rain band shift with the verdict; reduced motion: text verdict; sound: none.
- **Rain alert** (level 1): persists on the windrow card with choices and costs; reduced motion: same; sound: none.
- **Lot stored** (level 2): storage panel grades the lot; reduced motion: instant; sound: none.

## Open questions

- Is the early-cut premium large enough to make waiting versus cutting a real decision?
- Can students keep four operations straight, or should the planner show only the valid next one?
- Does cover termination belong on this machine's UI at all, given it has no guided verb today?

## Acceptance criteria

- [ ] A student can mow, rake and store forage without reading JSON or a tool name.
- [ ] The early-cut premium and rain haircut are visible before confirming.
- [ ] Crop scope is explicit; out-of-scope crops are refused with a suggestion.
- [ ] Rain on a curing windrow produces an alert with actionable choices.
- [ ] Storage capacity and lot quality are inspectable; no false "bales stored" claim.
- [ ] Four operations are distinct, with a guided terminate-cover path.
- [ ] Fuel, hours, condition and cash change exactly once; retry does not double-charge.
- [ ] No raw field/machine id appears on the forage surface.
- [ ] The deal is visible before commit and the receipt keeps the lot grade and premium/haircut.
- [ ] At 360 px the planner and storage table have no horizontal overflow and axe is clean; a test names the storage honesty rule.

## Core dependencies (out of scope)

- Quality, premium, rain-loss, storage and feed-value math, fuel burn and drying model are engine-owned.
- Crop scope, working width, tractor requirement, operations and lead time come from the catalog (`equipment.json:717-747`).
- Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the UI must reflect the actual rule, not promise an unenforced block.
- A guided `terminate_cover` verb is a frontend catalog change (`action-catalog.ts`), but the operation itself is engine-owned (`registry-work-order-forage.ts:32`).
- Repair quotes, downtime and auction economics are engine numbers.
