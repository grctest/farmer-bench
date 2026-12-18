# Potatoes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-12-potato.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The strongest evidence is in storage: the dashboard publishes class-specific root-crop guidance that says "Cure potatoes at 10-15 °C and 90-95% humidity for 10-14 days to heal wounds, then cool" and warns when a root lot is held outside the 4-10 °C band (`src/_astro/src/game/lot-quality.ts:844-890`), and the storage desk renders that guidance alongside moisture, temperature, grade and engine flags (`src/_astro/src/components/game/storage-desk.tsx:240-361`). Machine options are published by name (`src/_astro/src/game/entity-options.ts:171-200`) and a generic scope refusal exists in plain language (`src/_astro/src/game/language.ts:524`). What is missing is almost everything else the prompt asks for: no crop-scoped machine gate in the UI, no blight/PVY/blackleg pressure card, no cure countdown or cellar dashboard with a 30-day loss projection, and no next-season plow obligation. The engine's scope refusal arrives only after a work order is submitted.

## What the prompt asks for

- Teach the potato chain: plant, protect, harvest gently, cure, store cold, deliver on contract.
- Make crop-scoped machines a real requirement, not a recommendation.
- Show blight, PVY and blackleg as weather-driven risks with spray windows.
- Make cure and cellar clocks legible: 10-14 days at 13-16 °C, then 4-10 °C at 90-95% RH, 1-12% loss per 30 days.
- Show the mandatory next-season plow as a planned obligation.
- Grade honestly: US No.1 / US No.2 / sample.
- Guided Farm: plan board, blight alert, harvest banner, cure countdown, cellar dashboard.
- Manual: guide, machine picker, cellar panel, field drawer, plant/irrigate/scout/spray/vine-kill/harvest/cure/store/deliver actions.
- AI cockpit: job card with blight pressure, cure status, cellar life and machine/storage decisions.
- Machine picker with incompatible machines grouped and explained plus a hire option.
- Cure temperature/days and cellar temperature/humidity bounded to their bands with loss projected before saving.
- Accessibility: text-plus-bar clocks, machine gates explained in words, 360 px stacking, 44 px targets, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Potato guide with machine, cure/cellar and contract notes | no | no | no | Crop guide is generic name/category/maturity/seed rate/stand life (`crop-desk.tsx:1690-1744`) |
| Crop-scoped planter/harvester gate with hire option | no | no | no | Machine options are name/id pairs (`entity-options.ts:171-200`); scope refusal only after submit (`language.ts:524`); hire actions exist but are not tied to the gate (`action-catalog.ts:671-675,755-759`) |
| Blight / PVY / blackleg pressure card | partial | partial | no | Generic pest pressure with threshold and profile name (`crop-plan.ts:207-260`); no named blight diseases |
| Weather-driven spray window and benefit | no | no | no | Spray action help exists (`action-fields.ts` spray entry); no disease-specific window/benefit |
| Cure guidance 10-14 days, warm and humid | partial | partial | no | Root guidance states the cure rule (`lot-quality.ts:866-873`); no countdown |
| Cellar band 4-10 °C and 90-95% RH | partial | partial | no | Root guidance warns outside 4-10 °C (`lot-quality.ts:852-864`); humidity shown on lot passport (`:484-486`) |
| 30-day loss projection in dollars | no | no | no | Storage desk shows storability and storage-loss percent, not a dollar projection (`storage-desk.tsx:240-361`) |
| Bruise / stone damage on harvest preview | partial | partial | no | Lot passport has a Damage line (`lot-quality.ts:534-539`); harvest action help is generic (`action-fields.ts:1163-1165`) |
| Grade US No.1 / No.2 / sample | partial | partial | no | Grade line and sample-grade flag on the ticket (`lot-quality.ts:444-449`, `:547-549`); no named potato ladder |
| Contract gate / delivery | partial | partial | no | Contract book lists contracts, delivery day and shortfall (`contract-book.tsx:131-229`); no gate on planting |
| Next-season plow obligation | no | no | no | No standing-obligation surface; season plan mentions termination only (`season-plan.ts:201`) |
| Empty state / demanding-crop lesson | no | no | no | Crop guide empty state only (`crop-desk.tsx:1698-1702`) |

## Gaps

- **The machine gate is a late refusal.** No UI lists incompatible machines with reasons or a hire button; the player learns "The crop does not match the tool or contract scope" only after submitting (`language.ts:524`).
- **No disease model on the surface.** Blight/PVY/blackleg are not named; the field chip is a generic pest pressure with a profile name (`crop-plan.ts:207-260`).
- **Cure is guidance, not a clock.** The root cure rule is a sentence (`lot-quality.ts:866-873`) with no 10-14 day timer or "why cure?" note.
- **No cellar dashboard.** Temperature, humidity and loss-per-30-days are not staged together; the storage desk publishes passive flags (`storage-desk.tsx:293-321`).
- **No projected loss in dollars**, so a warm cellar cannot be seen "burning money".
- **No next-season plow obligation** anywhere in the plan surfaces.

## Proposed UX

- **Potato guide.** "Most demanding crop" card with the 200 lb/ac N reference (as an advisory, not a settled input), crop-scoped machine requirement, cure/cellar profile and contract gate. Use the existing root guidance text (`lot-quality.ts:844-890`) as the source of truth.
- **Machine gate.** A real list in the action dialog: planter and harvester options by name, incompatible machines focusable and announced "unavailable: requires a potato planter", grouped with the reason, and a visible hire button beside them (`entity-options.ts:171-200` supplies named machines; `action-catalog.ts:671-675,755-759` supplies hire actions). The gate clears only for a scoped machine or a hire; the engine refusal (`language.ts:524`) becomes the fallback, not the primary teacher.
- **Blight alert card.** Named disease, leaf-wetness hours, weather-driven pressure, spray window and cost/benefit; reuse the field pest chip (`crop-plan.ts:207-260`) and the action why/watch help.
- **Harvest panel.** Expected cwt, stone/bruise warning, moisture and vine-kill readiness; reuse the damage line (`lot-quality.ts:534-539`).
- **Cure countdown.** 10-14 day timer at 13-16 °C with a "why cure?" note; changing temperature shows days already cured and the effect on total storability, never a silent restart.
- **Cellar dashboard.** Temperature, humidity, days stored, projected 30-day loss in dollars, grade trend and "deliver now". Show current readings beside any new setting and project the loss before commitment; a missing reading reads "not published" (`storage-desk.tsx:305-306`). Cure and delivery both end in receipts (`action-dialog.tsx:1043-1082`).
- **Next-season obligation card.** A standing task in the autumn plan; reuse the **plan tray**, **suggestions panel** and **work orders desk**.
- Reuse **Records/Crop guide**, **farm map**, **field card**, **action dialog**, **equipment desk**, **storage desk**, **contract book**, **market desk**, **suggestions** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish machine scope (crop compatibility) on machine records so the gate can disable incompatible options with a reason; today options carry only name and id (`entity-options.ts:171-200`).
- Publish named disease pressure (blight/PVY/blackleg) and leaf-wetness hours per field; the field observation currently publishes generic pest pressure (`crop-plan.ts:207-260`).
- Publish cure progress, cellar temperature/humidity and a 30-day loss percentage/dollar projection on storage lots; the passport has days held, temperature, RH and storage loss (`lot-quality.ts:378-405`).
- Publish the next-season plow as an obligation row; no such projection exists today.
- Redaction: unpublished readings read "not published", never a safe zero.

## Accessibility

- Cure and cellar clocks are text plus bar with units (°C, %, days, % loss) spelled out.
- The machine gate is a real focusable list; incompatible machines announce the reason; the hire option is keyboard reachable.
- Blight alerts pair icon, text and colour; charts have table alternatives and honour reduced motion.
- At 360 px the cellar dashboard stacks readings as labelled rows with no horizontal overflow; cure timer is text plus bar; targets 44 px; axe clean.

## Player mental model and learnability

- **Prerequisites:** managed a grain dryer, a contract crop and a machine upgrade; can read a cellar temperature.
- **Likely misconception:** potatoes can be stored straight from the field. The cure countdown shows 10-14 days before the cellar drops to 4-10 °C.
- **First success:** plant with the scoped planter, harvest with the scoped harvester, finish a cure, watch the 30-day loss fall in a cool cellar.
- **Teaching order:** demanding crop, scoped machines, blight scouting and spray, gentle harvest, curing, cellar, grading and delivery, next-season plow.
- **Safe practice:** the machine gate names the right machine plus a hire option; the cellar dashboard projects loss before the lot is at risk.

## Usability risks

- **Booking a generic planter or harvester** - prevention: picker greys out non-scoped machines with a reason; recovery: refusal names the right machine and hire option.
- **Skipping the cure** - prevention: countdown explains "why cure?"; recovery: dashboard shows projected loss per 30 days.
- **Cellar drifting warm** - prevention: readings and loss clock on the dashboard; recovery: recommend cooling or delivery with dollars.
- **Trusting the grade after a rough harvest** - prevention: harvest previews stone/bruise damage; recovery: lot card names the grade and reason.
- **Missing sensor shown as cold and safe** - prevention: "not published" blocks the projection; recovery: manual reading or check.
- **Hire hidden behind a disabled machine** - prevention: hire button stays visible with cost; recovery: one action to hire.

## Emotional experience and pacing

- **Before:** respect mixed with ambition — the most demanding crop.
- **During:** constant stewardship: blight alerts, spray windows, careful harvest, watched cellar.
- **After:** earned pride at a delivered contract, or a clear account of where the margin leaked.
- **Peak and ending:** clean bruise preview on harvest is the peak; cellar delivery is the ending. Remove the safe-deposit-box feeling.

## Juice and feedback moments

- **Blight alert** (level 3): card pulses once and field tints; reduced motion: static card with wetness hours; sound: opt-in low tone.
- **Cure completes** (level 2): timer closes and storability appears; reduced motion: final values; sound: none.
- **Cellar loss clock** (level 1): 30-day projection ticks in dollars; reduced motion: static numbers; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- How punishing should a warm cellar be before the lesson feels unfair?
- Do students plan the next-season plow, or only react when it escalates?
- Is the machine gate educational, or just an obstacle before the hire option?

## Acceptance criteria

- [ ] The player can state why potatoes must be cured before storage.
- [ ] A generic planter or harvester is refused with the correct machine named.
- [ ] Blight pressure is visible and a timely spray changes the outcome.
- [ ] The cellar dashboard projects the 30-day loss and recommends an action.
- [ ] Grade US No.1/No.2/sample is explained on the lot card.
- [ ] The next-season plow appears as a real obligation.
- [ ] Every irreversible action has a preview and confirmation.
- [ ] No raw tool name, JSON or machine id appears on a player surface.
- [ ] Cure/cellar values are bounded, unit-labelled, defaulted inside bands and explained when outside.
- [ ] The dashboard shows current readings beside settings, projects loss in dollars, and cure and delivery end in receipts.
- [ ] The machine gate lists incompatible machines with reasons and a keyboard-reachable hire option; missing readings read "not published".
- [ ] The dashboard is axe-clean, keyboard complete, fits 360 px with 44 px targets.

## Core dependencies (out of scope)

- Blight/PVY/blackleg disease model and cure/storability curve.
- Crop-scoped machine enforcement in the equipment catalog and publishing scope on machine records.
- Contract-gated settlement and potato market pricing.
- Mandatory next-season tillage rule and the 30-day loss projection.
