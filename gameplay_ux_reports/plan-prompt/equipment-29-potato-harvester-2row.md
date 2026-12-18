# Potato harvester (2-row trailed) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-29-potato-harvester-2row.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a strong new finding on storage honesty. The catalog machine matches the prompt (150 hp, 2 ac/h, potato-only, 35-day lead, $68,000 / $35,700 / $1,530 per month), and the storage desk already converts root capacity between cwt, t and short tons (`storage-desk.tsx:65-83`) with used/free readouts (`391-411`). The harvest action, however, has no storage destination argument (`action-catalog.ts:264-272`), so "Choose storage" cannot be expressed in the guided form; the cure/grade panel exists only as generic root guidance (`lot-quality.ts:844-883`), and a full cellar does not block lifting in any player-visible preflight.

## What the prompt asks for

- Shop card: 2-row trailed, 1.8 m, 2 ac/h, "Potato only", 150 hp, three labelled prices, 35-day delivery, "Compare with hiring" with an honest unavailable state.
- Pre-lift dialog: acres, expected tonnes/cwt, soil moisture, stone class, frost forecast, bruise-risk meter, storage destination and free capacity, pass hours, cost preview.
- Choose storage = cellar/bin picker with free capacity and moisture, not a free-text id; default to the cellar with most free capacity; lot weight in cwt with t/short-ton equivalents, bounded by free capacity.
- Field/harvester/tractor/operator pickers with current state; operator grouped Available / Off shift / Unavailable with reasons.
- Pass card with progress, tonnes lifted, storage fill, a 2 ac/h slow-pass note and a stop control respecting the field boundary.
- Cure/grade panel: cure stage, temperature band, grade chips (US No.1 / No.2 / cull), damage reasons and projected sale value; storage handoff shows capacity before/after with a full-block reason.
- Warnings: stony ground, frost tonight, cellar 92% full with "store only 180 cwt", mud wear ×2.5, grounded.
- In-dialog receipt with field, acres, tonnes, grade chips, damage reasons, fuel, hours, condition and cash, plus "Lift another field" / "Sell at grade".
- Full-store preflight leaves potatoes and cash untouched; AI cockpit can replay the lift decision and outcome.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with three prices + 35-day lead | yes | yes | no | `shop-dialog.tsx:139-179,455-541`; `equipment.json:864-889` |
| Compare with hiring / honest unavailable | partial | partial | no | `action-catalog.ts:755-763` `hire-contractor`; no availability state |
| Potato-only scope + 150 hp enforced | partial | partial | no | `shop-dialog.tsx:180-184`; `language.ts:523` `CROP_SCOPE_MISMATCH` |
| Storage picker with free capacity + moisture | partial | partial | no | `storage-desk.tsx:391-411`; no destination arg in `action-catalog.ts:264-272` |
| cwt with t / short-ton equivalents, bounded | yes | yes | no | `storage-desk.tsx:65-83` `rootCapacityEquivalent` |
| Full cellar blocks lift with next step | no | partial | no | `language.ts:33,79` `STORAGE_FULL`; no preflight in harvest action |
| Pre-lift deal: cost, capacity, grade-risk estimate | no | partial | no | `action-dialog.tsx:506-541` generic preview |
| Pass card with fill + slow-pass note + stop | no | no | no | No pass-card component in `components/game/` |
| Cure/grade panel with damage reasons | partial | partial | partial | `lot-quality.ts:844-883` root guidance; `protocol.ts:1578-1663` clamp views |
| Stone/frost/mud warnings with effects | partial | partial | no | `language.ts:887`; `field-ops-plan.ts:9-20` stone survey readouts |
| In-dialog grade receipt + "Lift another field" | no | yes | partial | `action-dialog.tsx:1043-1134` generic "Do another" |
| Projected lot value kept separate from sale | partial | partial | no | `game/lot-quality.ts:38-60` quality factors; `sale-estimate.ts` |
| Asset page service/repair/lay-up/resale | yes | yes | no | `equipment-desk.tsx:1419-1900`; `machine-care-wizard.tsx:14-54` |
| No raw store/machine/worker id | partial | partial | partial | `equipment-desk.tsx:1338`; `machine-care-wizard.tsx:116`; `storage-desk.tsx:405-411` uses ids as keys |
| AI trace of lift + refusal + grade | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- The guided `harvest` action (`action-catalog.ts:264-272`) has only `machine_id` and `operator` as extra inputs — no storage destination, lot weight or cellar. "Choose storage" cannot be a guided step without a frontend catalog addition.
- Full-storage preflight is absent on the harvest path: `language.ts:33,79` provides `STORAGE_FULL` copy, but nothing checks root-store capacity before Lift; the prompt explicitly says full-store preflight currently covers bushel lots only.
- No cure/grade panel with grade chips and damage reasons: `lot-quality.ts:844-883` gives plain root guidance (cure at 10-15 °C, clamp 10-30 days) and `protocol.ts:1578-1663` projects clamp condition/days/alerts, but there is no in-flow grade sheet or damage attribution.
- The projected sale value is not separated from the sale ticket in the dialog; `lot-quality.ts:38-60` computes quality factors without a labelled estimate badge.
- No pass card with storage fill bar and stop control; the dialog has only preview and receipt stages (`action-dialog.tsx:480-505`).
- Warnings (stone, frost, mud) are post-hoc codes (`language.ts:887`, `tool-codes.ts` frost root codes), not a pre-lift block with effects and next steps.
- Raw ids persist in the asset card/care wizard (`equipment-desk.tsx:1338`, `machine-care-wizard.tsx:116`) and storage table keys (`storage-desk.tsx:405-411`).

## Proposed UX

- **Shop + compare:** keep the labelled price table and 35-day delivery (`shop-dialog.tsx:455-541`); add `2 ac/h · potato only · 150 hp` and a "Compare with hire" action that shows an honest "not available yet" state if no potato-lift contractor exists (`action-catalog.ts:755-763`).
- **Pre-lift dialog:** reuse `action-dialog.tsx` and add a destination cellar/bin picker with free capacity and moisture from `storage-desk.tsx:391-411`, a lot-weight stepper in cwt with live t/short-ton equivalents (`storage-desk.tsx:65-83`) bounded by free capacity, and a default to the cellar with most room. The operator picker groups Available / Off shift / Unavailable with the reason on each row.
- **Storage honesty:** before Lift, show capacity before/after and block with "Your root cellar has no room. Sell, move or expand storage first." linked to the enabling tool. If the engine does not gate intake, show the warning without claiming a hard block.
- **Pass + cure/grade:** a pass card with tonnes lifted, storage fill, a 2 ac/h note and a boundary-respecting stop; then a cure/grade panel built from `lot-quality.ts:844-883` and the clamp views (`protocol.ts:1578-1663`) with grade chips, damage reasons and a value labelled "projected from grade and days".
- **Receipt:** extend `ReceiptStage` (`action-dialog.tsx:1043-1134`) with field, acres, tonnes, grade chips, damage reasons, fuel, hours, condition and cash, with "Lift another field" and "Sell at grade".
- **Manual / AI cockpit:** Manual keeps the destination and lot-weight bounds on the harvest work-order form (`action-fields.ts:14-31`); the AI cockpit shows the lift decision, storage block and cure/grade as level-0 chips (`decision-trace-panel.tsx`).

## Data and server needs

- Add a storage-destination argument and root free capacity to the guided harvest action; `action-catalog.ts:264-272` has neither.
- `storage-desk.tsx:65-83` already converts cwt/t/short ton and `391-411` gives used/free; project that into the pre-lift dialog rather than duplicating units.
- Project grade chips, damage reasons (stones, bruise, frost, disease) and a labelled projected value; `lot-quality.ts:844-883` has only guidance text, and `protocol.ts:1578-1663` has clamp days/condition.
- Project a frost/stone/mud preflight effect, or state it not published.
- Full-store preflight for root stores is a core dependency; the UI must show capacity it can read but must not claim a block it cannot enforce.
- A potato-lift contractor may not exist in the catalog (`action-catalog.ts:755-763`); show an honest unavailable state.

## Accessibility

- Keyboard path field → action → storage → confirm; focus trapped and restored (`action-dialog.tsx:166`).
- Grade and damage use text plus colour; all quantities show units (ac, cwt, t, %, h, L) with tabular figures.
- Storage fill bars have accessible labels in the style of `field-pass-planner.tsx:38-50` (`aria-valuetext`).
- Warnings are sentences with a cause and a fix; reduced motion makes progress discrete (`styles/global.css:216-217,263`).
- 360 px: pre-lift dialog and storage handoff stack in one column with no horizontal overflow; 44 px targets on stop control and grade chips; axe clean with the dialog open.
- Accessible names match visible content ("Cellar: 820 of 1,000 cwt").

## Player mental model and learnability

- **Prerequisites:** the student has grown potatoes, knows they are stored before sale, and that the harvester is potato-only.
- **Likely misconception:** the harvester is the bottleneck. Storage is: a full cellar blocks lifting, and the 35-day lead must be planned before the frost window.
- **First success:** lift one field with storage free, then read the cure/grade panel and stored lot.
- **Teaching order:** own vs lease vs hire → storage capacity → pre-lift risks (stone, frost, mud) → pass → cure and grade.
- **Safe practice:** every refusal is non-destructive - no potatoes half-lifted, no cash moved - and the pass can stop at the field boundary.

## Usability risks

- **Lifting into a nearly full cellar** - prevention: destination and free capacity in the pre-lift dialog with a block reason; recovery: enabling tool linked.
- **Trust risk — projected lot value read as settled price** - prevention: label "projected from grade and days" and keep visually apart from the sale ticket (`lot-quality.ts:38-60`); recovery: journal reconciles projection and actual.
- **Ignoring stone/frost/mud risk** - prevention: each warning states its effect and next action; recovery: wait, change field, or accept with damage warning.
- **Contractor option that does not exist** - prevention: honest "not available yet"; recovery: own or lease offered.
- **Disabled storage option without reason** - prevention: every cellar stays in the picker with free capacity and a "full"/"too wet" reason; recovery: refusal links to sell/move/expand.
- **Grade treated as a flag rather than money** - prevention: damage and grade shown in cwt and dollars; recovery: sale value on the lot reconciles.

## Emotional experience and pacing

- **Before:** protective tension - the crop you grew is at risk.
- **During:** slow, careful pace with the storage bar in view.
- **After:** pride at a good grade; candid loss at damage.
- **Peak and ending:** the cure/grade panel settling is the peak; the stored lot and its sale value are the ending. Remove the surprise of a rejected load.

## Juice and feedback moments

- **Lift pass** (level 2): tonnes count up while the storage fill bar rises; reduced motion: discrete updates; sound: opt-in harvester chain.
- **Grade panel** (level 2): grade chips settle with damage reasons attached; reduced motion: instant; sound: none.
- **Storage-full block** (level 1): block reason and next tool appear in the dialog; reduced motion: same; sound: none.
- **Frost warning** (level 1): forecast chip turns amber with "lift now or protect"; reduced motion: same; sound: none.

## Open questions

- Is 2 ac/h too slow to be fun, or does it sell the weight of harvest?
- Do students understand the cure window, or is it just a waiting timer?
- How should the game show that storage is not free - shrink, a loss rate, or a dollar figure the engine can publish?

## Acceptance criteria

- [ ] A student can compare owning versus hiring before buying.
- [ ] The 35-day lead and price/residual/lease figures are clearly distinct.
- [ ] Potato-only scope, 150 hp and 2 ac/h are shown before the pass.
- [ ] Storage capacity is checked before lifting and a full store blocks with a next step.
- [ ] Stone, frost, mud and bruise risks are visible before commitment.
- [ ] The cure/grade outcome with damage reasons is visible afterwards.
- [ ] Refused actions leave cash, crop and storage unchanged.
- [ ] Lot weight is bounded by free capacity and shown in cwt with t/short-ton equivalents.
- [ ] The lift ends in an in-dialog receipt with grade chips and a next step.
- [ ] No raw store/machine/worker id appears in the lift dialog.
- [ ] At 360 px the pre-lift dialog has no horizontal overflow and axe is clean; a test asserts a full cellar blocks lifting.

## Core dependencies (out of scope)

- Potato cure and grade modelling, stone ingestion and bruise math are engine-owned; the UI displays only published results.
- A potato-lift contractor service may not exist in the catalog (`action-catalog.ts:755-763`); show an honest unavailable state rather than inventing one.
- Full-store preflight currently covers bushel lots only; root-store capacity checks are a core dependency. The UI can show cellar capacity from `storage-desk.tsx:65-83` but must not promise a block the engine does not enforce.
- Repair quotes, downtime and auction economics are engine numbers.
