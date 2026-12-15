# Night asset effects and wear - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/15-night-asset-effects-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - installed automation cards show condition, service due, rated load, last-run outcome and labour saved, and the power panel explains grid/backup state and which assets are paused by power, but the cards lack explicit power/service badges with reasons, a per-asset Night line with effect and wear, wear history and a service-ready preview.

## What the prompt asks for

- Profile, effect, power status, service state and condition are visible before night.
- An unpowered asset applies no night effect; a lapsed asset is ineligible until serviced.
- Each night applies the asset's effect exactly once and wears it exactly once.
- Cutting power or letting service lapse shows "did not run", not a silent skip.
- The Night brief reports what each asset did and what wear it took.
- Service previews cost and the first eligible night; power is a labelled toggle with its consequence.
- Condition is a bar plus a percentage; power and service each have their own word and reason.
- The student learns that automation has upkeep, not just a purchase price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Asset profile, power, service, condition before night | partial | partial | partial | Asset card in the Equipment desk (`equipment-desk.tsx:2327-2469`) reads the automation slice (`automation-plan.ts:420-490,493-560`); condition gauge `:2397-2408`; no power badge and only a binary service badge `:2391-2395` |
| Power gate | yes (engine) | yes (engine) | yes (engine) | `powerAvailable` and serviced-assets-without-power (`automation-assets.ts:292-330`); `assetForRule` skips unpowered assets |
| Service gate | yes (engine) | yes (engine) | yes (engine) | Service due at 10% and worn-out handling (`automation-assets.ts:664-707`); a worn asset stops being returned (`:246-274`) |
| One effect per night | yes (engine) | partial | partial | Last-night executions list per rule with applied/reason (`day-recap-dialog.tsx:76-125`; type `automation-plan.ts:441-450`) |
| One wear per night | yes (engine) | no | partial | `useAutomationAsset` wears one point per night (`automation-assets.ts:246-274`); the recap says wear is charged once but no history is projected (`day-recap-dialog.tsx:122-124`) |
| Honest "did not run" | partial | partial | partial | Card shows last run "ran / did not run · reason" (`equipment-desk.tsx:2422-2427`); execution rows `:100-118` in the recap |
| Wear history per night | no | no | no | Only current `conditionPct`; no per-night lines |
| Service preview (cost + first eligible night) | partial | partial | partial | Service button shows cost (`equipment-desk.tsx:2444-2448`); "Service by day X" `:2428-2430`; no eligible-night preview in the dialog |
| Per-asset power toggle | no | no | no | No asset-level power tool; power is farm-wide via the Power panel (`power-panel.tsx:124-260`) |
| Night brief line with effect and wear | partial | partial | partial | Execution rows name asset, ran/did not run and reason; no effect amount and no wear (`day-recap-dialog.tsx:96-118`) |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- The asset card has no power badge. Power appears only as a kW figure (`equipment-desk.tsx:2388-2390`) and as a farm-wide "Automation paused by power" list on another panel (`power-panel.tsx:231-234`), so an asset card cannot say "No power - grid down, generator reserve 3 h".
- Service is shown only when already due ("Service due" / "Worn out", `equipment-desk.tsx:2391-2395`); `serviceDueDay` is published but rendered as a calendar day (`:2428-2430`) rather than "due in 2 nights", and a healthy asset has no service line at all.
- Wear is a single condition gauge with no per-night line. The recap explicitly states "no condition history is projected" (`day-recap-dialog.tsx:122-124`), so the player cannot verify the once-per-night rule or spot a double charge.
- The Night brief rows derive the asset id by stripping an `asset:` prefix from `ruleId` (`day-recap-dialog.tsx:101`), a string convention rather than a published field; a rule id without that prefix shows a raw id.
- No asset-level power toggle exists, so "cut power" can only be done at the utility, not from the card that shows the consequence.
- `AutomationAssetCard.serviceDue` is binary, so the "service badge counts down" usability goal has no countdown.
- No wear amount per night and no "effect applied" summary (beds watered, hours saved) in the brief; the card's labour figures are daily totals, not last-night results.

## Proposed UX

- **Asset rack card.** Icon and name, one-line effect summary, a power badge ("Powered" / "No power - grid down" with the source), a service badge ("Serviced" / "Service in 2 nights"), a condition bar with "74%" and a last-night line "Watered 12 beds · wear 1%".
- **Skipped entry.** "Barn fan - no power - no effect, no wear" in muted text, never a silent absence.
- **Condition detail.** A small disclosure with one line per night ("Day 42: ran, 2% wear"), summed against the current condition so a double charge is visibly impossible.
- **Service dialog.** Cost, crew hours and "Eligible again tonight" or "First eligible night: day 44" before confirm; the receipt settles cost, hours and the first eligible night on the card.
- **Power toggle.** A labelled switch on the card ("Power on - stops tonight if turned off") that routes to the farm utility when per-asset switching is not supported, and says which it is doing.
- **Night brief.** "Irrigation controller - powered, serviced - watered 12 beds - wear 1% - condition 74%", grouped under the existing Night close section.
- **Empty state.** "No automation assets yet. Buy one to automate night work."

## Data and server needs

- Extend the automation asset view (`automation-plan.ts:420-490`) with `powered`, `powerReason`, `serviceNightsRemaining`, `lastEffectSummary`, `lastWearPct` and a bounded `wearHistory` from `automationServiceObservation` (`automation-assets.ts:671-707`) and `useAutomationAsset` (`:246-274`).
- Publish the wear charge and effect summary per night in the automation execution record instead of only `applied`/`reason` (`automation-plan.ts:441-450`).
- Add `assetId` directly to each execution row rather than deriving it from `ruleId`.
- Expose a power action per asset (or an explicit "power is farm-wide" field) so the toggle can be honest.
- Keep power, service and once-per-night effect/wear as engine authority (`automation-assets.ts:246-330`); the UI reports them.

## Accessibility

- Power and service are icon plus text, never colour alone.
- Condition is a bar plus a percentage; wear lines carry units ("1%") and tabular figures.
- The rack is a list of cards; Tab moves between cards, Enter opens one, Service and Power are reachable in order, Escape closes and returns focus.
- At 360 px the condition bar, badges and last-night line stack under the asset name; the power switch and service button meet the 44 px target.
- Reduced motion: condition updates instantly; no spinning machinery.
- Sound is opt-in: a soft hum when an asset runs and a quiet clunk when it is skipped.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need power and maintenance.
- **Likely misconception:** "Bought automation runs forever for free." The power, service and wear badges correct it.
- **First success:** a powered, serviced asset doing its job and showing one wear line.
- **Teaching order:** asset card -> power -> service -> night effect -> wear -> skip states.
- **Safe practice:** Practice mode; power can be toggled and service is receipted.

## Usability risks

- **An unpowered asset still runs** - prevention: the power gate is enforced and the brief says "did not run"; recovery: the power badge and toggle.
- **Wear is charged twice** - prevention: one charge per night and one log line; recovery: the condition history sums to one line per night.
- **A lapsed asset looks fine** - prevention: the service badge counts down; recovery: service is one click away.
- **Trust risk - the card's condition disagrees with the log** - prevention: both come from the engine's asset state; recovery: "Report a mismatch" keeps the night and asset id.
- **An asset is disabled with no visible reason** - prevention: no-power and lapsed service are separate badges with their own words, and the fix for each is on the card; recovery: the badge links to the utility or the service action.
- **A missing condition reads as 100%** - prevention: an unpublished condition shows "not available", not a full bar; recovery: the condition history lists the known nights.

## Emotional experience and pacing

- **Before:** stewardship - the farm's helpers need care.
- **During:** simple maintenance decisions with clear costs.
- **After:** quiet satisfaction when every asset ran and none was overcharged.
- **Peak and ending:** the peak is the first full night of automation; the ending is a healthy rack. Remove the feeling that automation is a black box or a trap.

## Juice and feedback moments

- **Asset runs** (level 2): the effect line lands in the Night brief and the condition bar drops one notch; reduced motion: static line and bar; sound: a soft mechanical hum, opt-in.
- **Service restored** (level 2): the service badge resets and the asset glows once; reduced motion: static badge; sound: a short wrench-and-chime, opt-in.
- **All assets healthy** (level 3): the rack settles with every badge green and the night summary closes; reduced motion: static rack; sound: a warm maintenance motif, opt-in.

## Open questions

- Should wear be visible per night or only as a total condition?
- Is power a farm-wide switch or per asset, and how should the player learn the difference?
- Should a skipped night ever auto-notify, or is the Night brief enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unpowered asset applies no night effect, and the skip is stated.
- [ ] An unserviced asset is ineligible until serviced.
- [ ] Each asset applies its effect exactly once per night.
- [ ] Wear is charged exactly once per night, and the history shows one line per night.
- [ ] Power status, service state and the single wear charge are inspectable each night.
- [ ] No raw asset id, profile key or JSON appears on a player surface; the asset reads by name and its profile in plain words.
- [ ] Condition is a percentage with a text value, and power and service each have their own word and reason.
- [ ] Service previews its cost and first eligible night, and the Night brief line receipts each night's effect and wear.

## Core dependencies (out of scope)

- The engine owns asset profiles, the power and service gates, and the once-per-night effect and wear (`automation-assets.ts:246-330`); the UI displays them.
- Farm utilities determine power availability; the asset card reflects the utility state.
- Crew hours for service come from the labour systems; the receipt reports the settlement.
