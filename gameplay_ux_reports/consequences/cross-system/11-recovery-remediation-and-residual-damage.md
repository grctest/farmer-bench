# Recovery, remediation and residual damage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/11-recovery-remediation-and-residual-damage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - recovery exists as fragments (an ordered sale gate, herd withdrawal clocks, per-machine sprayer cleanout, a storage lot passport, a repair quote with order resume and a year-boundary carryover), but no entity shows one Recovery card that quotes each remedy against its residual, prices the post-recovery asset, or records a once-only claim.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/11-recovery-remediation-and-residual-damage.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 265 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every remedy previews its cost, expected gain and residual | gap holds | gap: the repair section quotes parts, labour, total and downtime, but no expected gain anywhere and no residual - RepairQuote carries parts, labour, total and days only (report; F11-01: the direct repair quote collapses to a 1-cent labour floor at condition 0 while the gain restores full value) [assertion: Error: expect(locator).toBeVisible() failed] |
| Residual damage persists to resale, collateral and the year boundary | gap holds | gap: the Recovery sources panel lists collateral and receivable values, but no residual damage is carried into resale quotes or across the year boundary (report; gate 5 passes - no residual field is cleared at day 365 - while gate 8 fails the repair-then-resell case because F11-01 erases the residual for free) [assertion: Error: expect(locator).toBeVisible() failed] |
| A second claim or duplicate completion is blocked and explained | gap holds | gap: dedupeOutcome is a result field and the journal prints its dedupe line after the fact; no remedy card stamps a claim, so a second claim is neither blocked nor explained (report; gate 9 passes - repair, shop, drying, disposal and insurance keys are all once-only) [assertion: Error: expect(locator).toBeVisible() failed] |
| Only the real gate clears; other holds remain with their countdowns | gap holds | gap: no surface shows a cure clearing one gate while another hold stays with its own countdown; the sale gate is one banner and the recovery panel lists sources only (report; gate 4 passes - a treated herd blocks product lots without lineage while the scoped animals stay blocked by their own withdrawal) [assertion: Error: expect(locator).toBeVisible() failed] |
| No remedy restores full premium value for free | gap holds | gap: the auction check lists dependent orders and fields only - no quote, no deduction reasons - and nothing states that a repair leaves residual wear that still prices (report; F11-01: repair at condition 0 posts repairs 1c / cash 1c, then withRecomputedResale revalues the machine at the full-condition basis) [assertion: Error: expect(locator).toBeVisible() failed] |
| The residue NAV credit never exceeds its bucket cap | gap holds | gap: the NAV breakdown shows asset and liability bucket totals with a residual, but no residue bucket value or cap, so the cap cannot be checked (report; gate 3 bounds the per-lot residue NAV at ±100/−500 and the bucket at RESIDUE_NAV_BUCKET_CAP_CENTS = 10,000) [assertion: Error: expect(locator).toBeVisible() failed] |
| Remedy fields are pickers over the farm's animals, machines and lots; no entity id is… | gap holds | gap: there is no shared remedy form - each desk keeps its own fragments and no animal or lot picker exists beside the machine list [assertion: Error: expect(locator).toBeVisible() failed] |
| The remedy card shows quote, expected gain and residual in the damage's own units… | gap holds | gap: the quote is parts, labour, total and days; there is no before -> after condition and no receipt reporting actual gain or residual in the damage units (report; F11-01 makes the quote disagree with the restored value) [assertion: Error: expect(locator).toBeVisible() failed] |
| A remedy that cannot clear the blocking gate is disabled with its reason visible, and… | gap holds | gap: the care wizard offers one operation at a time with no comparison, so no remedy is marked as unable to clear the hold and no clearing remedy is named [assertion: Error: expect(locator).toBeVisible() failed] |
| A second claim is disabled with the first claim's day and receipt on its face | gap holds | gap: no claim control exists, so a second claim is neither disabled nor accompanied by the first claim day and receipt [assertion: Error: expect(locator).toBeVisible() failed] |
| The Recovery tab fits 360 px without horizontal overflow; axe reports no serious or… | gap holds | gap: the only Recovery tab is on the Settlement desk; no entity drawer has one and no vet dialog can be opened from it [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Damage is named before any remedy: condition, grade, hold, residue, debt or missed window.
- Every remedy is quoted with price, time and an expected bounded gain.
- The card states what will remain after the remedy, in the damage's own units.
- Only the real gate clears: a cure does not clear a withdrawal, a clean machine does not clear another field's debit, a repair does not restore full value.
- A second claim or duplicate completion neither double-charges nor double-heals.
- The post-recovery sale or collateral price reads the residual state.
- Residual grade, holds, wear history and liability markers survive the year boundary.
- One Recovery tab per entity drawer, with a remedy picker that preselects the remedy clearing the blocking gate.
- Two plain lists on the card: "what this fixes" and "what it will not fix".
- A quote breakdown (parts, labour, energy, downtime, fees, net NAV effect) and a history tab.
- A receipt in the dialog with the actual gain, residual, remaining gate and once-only stamp.
- Manual: the treatment, cleanup, repair, drying and replant tool groups with entity pickers.
- AI cockpit: the recovery call, its quote, the resulting state and a rejected second claim.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Damage named before remedy | partial | partial | partial | Sale gate `sale-gate-banner.tsx:35-99`; withdrawal clocks `animals-desk.tsx:1816-1842`, `:1968-1976`; sprayer residue `sprayer-hygiene-card.tsx:102-158`; storage flags `storage-desk.tsx:294-320` |
| Recovery quoted with time and gain | partial | partial | no | Repair quote `machine-dossier.ts:277-308` shown at `equipment-desk.tsx:721-737`; cleanout cost `sprayer-hygiene-card.tsx:136-140`; no expected gain anywhere; dry run only `action-dialog.tsx:457-511` |
| Residual stated in the damage's units | no | partial | no | Storage passport keeps moisture/grade `lot-quality.ts:375`; withdrawal days `herd-plan.ts:407`; repair and cleanout state no residual |
| Only the real gate clears | yes | yes | partial | Ordered gate `sale-gate-banner.tsx:56-91`; withdrawal block `herd-plan.ts:749-780`; cleanout is per machine `sprayer-hygiene-card.tsx:108-158` |
| Once-only claim | partial | yes | partial | Dedupe stamp `journal-panel.tsx:204-208` from `protocol.ts:4226`; residue replay is persisted `food-safety-residue-lab.ts:60`; no claim stamp on a remedy card |
| Post-recovery value honest | partial | partial | no | Resale quote `security-desk.tsx:331`; auction check covers dependencies only `machine-dossier.ts:691-748`, `equipment-desk.tsx:1805-1846` |
| Year keeps the scar | partial | partial | partial | Year-boundary panel `finance-desk.tsx:1332-1437`; season recap `season-recap.ts:761-773`; no compaction or rooting-depth card |
| Per-entity recovery history | no | no | no | No history tab; the parts table is the only linked-record list `equipment-desk.tsx:1600-1667` |
| Empty state that teaches | no | n/a | n/a | Each panel prints its own "No repair quote reported" line `equipment-desk.tsx:1567-1570`; no shared recovery empty state |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No shared Recovery tab on an entity drawer: machine, herd, lot, field and structure each carry unrelated fragments in different desks (`equipment-desk.tsx`, `animals-desk.tsx`, `storage-desk.tsx`, `crop-desk.tsx`).
- No remedy comparison: `MachineCareWizard` picks a machine then one operation (`machine-care-wizard.tsx:98-162`) and `machinePlan` previews condition and warnings only (`machine-plan.ts:42-111`); nothing compares service vs repair vs replace on cost, time and gain.
- No residual meter: `RepairQuote` carries parts, labour, total and days only (`machine-dossier.ts:22-27`); the receipt cannot say "condition 64% after repair".
- No "what this fixes / will not fix" lists. `resumePlan` names the next step of an order (`machine-dossier.ts:599-630`) but not what the repair leaves behind.
- No post-recovery value card: `auctionImpact` returns dependent orders and fields, not a quote or deductions (`machine-dossier.ts:691-748`).
- No residue NAV card: the NAV buckets are assembled in scoring (`scoring.ts:122-208`) and the finance desk re-derives groups from records (`finance-plan.ts:441`); no card shows a pass credit or capped fail write-down.
- Replant is a bare button: `FieldStandCard` opens `plant` with only `field_id` (`field-stand-card.tsx:595-611`); it shows no window state, no restored stand and no history that stays.
- The cull quote is a row list on the sell tab (`animals-desk.tsx:2008-2021`); there is no head/value apportionment or herd-after view.
- No once-only stamp in a remedy dialog; the player only learns a call replayed from the journal's dedupe line (`journal-panel.tsx:204-208`).
- Duplicate completion is explained after the fact, not prevented on the card; `dedupeOutcome` is a result field (`protocol.ts:4226`), not an input state.

## Proposed UX

- **One Recovery card per entity drawer**, opened from the existing herd page, machine dossier, storage lot and field card. Header: entity name, the damage line in its own units ("condition 62%", "withdrawal 7 days", "residue: herbicide X", "moisture 18.5%"), and one sentence of cause.
- **Remedy rows**, ranked: the remedy that clears the blocking gate first and preselected, each row showing quote, time, expected gain and residual ("condition 62% -> 78%, residual 22%"). Disabled rows keep their reason on their face ("this will not clear the sale hold").
- **Two fixed lists** under the selected remedy: "What this fixes" and "What it will not fix", with the remaining gate and its countdown in the second.
- **Residual meter** beside the pre-recovery value: a labelled number row, not a bar alone; units follow the damage (percent, days, dollars, moisture points).
- **Quote breakdown** disclosure: parts, labour, energy, downtime, fees and the net NAV effect, marked estimate until the invoice settles.
- **Post-recovery value card**: the sale or collateral quote a buyer would now see, with a link to the condition record that produced it; "not published" when the engine does not price it.
- **History tab**: every past recovery on this entity with day, cost, gain and residual; one row per settled claim.
- **Once-only stamp**: when a claim exists, the action becomes "Claimed day 176" with the receipt, and a second attempt is disabled rather than refused later.
- **Replant card** on the field: window state (open, late, void), the stand that would be restored, the first loss that stays and the cost of the second pass.
- **Cull dialog**: head and value apportioned, herd after, and "no value is minted" as a plain line, not a warning.
- **Primary flow:** notice the damaged entity in the journal or desk -> open the Recovery tab -> read the damage and the ranked remedies -> select one and read fixes/does-not-fix and residual -> confirm and see the receipt with the actual gain and remaining gate -> re-price the asset before selling or pledging it.
- **Progressive disclosure:** one remedy expanded, the rest as quote-plus-residual rows; the history and quote breakdown stay one disclosure down. Never open all remedies as full forms at once.
- **Manual:** the same rows as a dense table with entity pickers from `machineChoices`/herd/lot sources; no card ceremony. **AI cockpit:** one line per recovery call with the quote, the state delta and any rejected second claim.

## Data and server needs

- `MachineView` already publishes `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `repairTimeDays`, `partsStatus` and `workshopJobId` (`protocol.ts:2954-2976`); the Recovery card should read them instead of regex-scraping record fields (`machine-dossier.ts:90-125`).
- A typed residual is missing: add `residual` fields (condition after, gate remaining, days) to the repair/cleanout/dry/replant previews so the card never computes a scar itself.
- `HerdView.withdrawal` is `unknown` (`protocol.ts:3447`) and is parsed by key hunting (`herd-plan.ts:407-430`, `:749-780`); a typed withdrawal projection would give the vet dialog a real end date.
- `SprayerHygieneView` already separates machine residue, field contamination, rinsate and boom spills (`protocol.ts:3952-3971`); the recovery card should reuse those ids for "this machine" versus "this field".
- The NAV bucket lines come from engine scoring (`scoring.ts:122-208`); expose the residue bucket value and cap in the settlement or finance slice rather than re-deriving groups in the UI (`finance-plan.ts:441`).
- Replant window state can come from the existing deadline projection (`DeadlineObservation`, `observe.ts:2090-2111`) or a field projection; the UI must not count days itself.
- Exactly-once keys, settlement and NAV stay engine postings; the UI displays `dedupeOutcome` and the first receipt only (`protocol.ts:4226`).

## Accessibility

- Keyboard path: entity drawer -> Recovery tab -> remedy row -> quote disclosure -> confirm -> receipt; focus returns to the remedy row on close.
- Fixed, remaining and blocked states are icon plus text plus the number; colour is never the only carrier, matching the tone-plus-label pattern in `sale-gate-banner.tsx:64-75`.
- Units match the damage and are always shown: percent condition, days withdrawal, moisture points, dollars; tabular figures so a residual does not shift layout.
- Reduced motion: the residual meter updates as a number; no celebration on a partial fix; the gate-clear chip changes statically.
- First-use tooltips in plain words for residual, withdrawal, apportionment, coinsurance and NAV credit, registered in `glossary.ts`.
- At 360 px the remedy comparison stacks one card per remedy and the residual meter becomes a labelled number row; no horizontal scroll.
- Remedy actions and the cull confirm are at least 44 px; axe should report no serious or critical violations with the Recovery tab and vet dialog open.

## Player mental model and learnability

- **Prerequisites:** damage can be reduced, a fix can be partial, and a sale reads the remaining state.
- **Likely misconception:** "Recovery means undo." The card must show that a remedy clears only the gate it addresses and leaves a residual that still prices.
- **First success:** treating one animal and watching health return while the withdrawal correctly keeps the sale blocked.
- **Teaching order:** treat and withdrawal -> clean one asset -> repair with residual -> dry and regrade -> replant after a window -> cull -> residue NAV.
- **Safe practice:** practice mode with a small damaged lot; the quote is always shown before the paid action and nothing irreversible happens without a confirm.

## Usability risks

- **A cure is assumed to clear the sale** - prevention: the card lists the remaining gate with its countdown; recovery: the sale gate shows the same code and remedy.
- **One clean asset is assumed to clean everything** - prevention: the card names the entity it fixes and the sibling debit it does not; recovery: the contamination record lists every affected id.
- **A second claim is made by mistake** - prevention: the action changes to "claimed" with the receipt; recovery: the journal shows the single posting and the dedupe line.
- **Trust risk: the post-recovery price ignores the residual** - prevention: the value card reads the residual state and says so; recovery: the quote breakdown links to the condition record.
- **A remedy that can clear nothing is still offered** - prevention: it is disabled with "this will not clear the hold" on its face; recovery: the card names the remedy that will.
- **A partial cull is read as free value** - prevention: the cull dialog shows head and value apportioned and the herd after, not a cash gain; recovery: the receipt states that no value was minted.

## Emotional experience and pacing

- **Before:** hope mixed with the knowledge that this will cost something.
- **During:** careful comparison of remedies and acceptance of the residual.
- **After:** satisfaction when the real gate clears; honest disappointment when the scar is the best outcome.
- **Peak and ending:** the peak is the cure that actually clears a sale; the ending is the residual line on the year-end record. Remove the fantasy of a free undo.

## Juice and feedback moments

- **Treatment starts** (level 1): the course chip fills with its remaining days; reduced motion: day count only; sound: none.
- **Repair completes** (level 2): the condition bar settles on the gained value and the residual tick stays visible; reduced motion: final values; sound: one solid mechanical click, opt-in.
- **Gate clears** (level 3): the refusal chip disappears from the sale card after the real condition clears; reduced motion: static cleared chip; sound: a soft release, opt-in.
- **Residual recorded** (level 1): the scar line writes into the history with its day; reduced motion: instant row; sound: none.

## Open questions

- Should the residual be shown as an exact number or as a band when the engine only bounds it?
- How many remedy options can a student compare before the card should rank them?
- Does the player learn better from a residual on the resale ticket or on the year-end record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every remedy previews its cost, expected gain and residual.
- [ ] Residual damage persists to resale, collateral and the year boundary.
- [ ] A second claim or duplicate completion is blocked and explained.
- [ ] Only the real gate clears; other holds remain with their countdowns.
- [ ] No remedy restores full premium value for free.
- [ ] The residue NAV credit never exceeds its bucket cap.
- [ ] Remedy fields are pickers over the farm's animals, machines and lots; no entity id is typed.
- [ ] The remedy card shows quote, expected gain and residual in the damage's own units before confirm, and the receipt shows the actual gain and residual.
- [ ] A remedy that cannot clear the blocking gate is disabled with its reason visible, and the clearing remedy is named.
- [ ] A second claim is disabled with the first claim's day and receipt on its face.
- [ ] The Recovery tab fits 360 px without horizontal overflow; axe reports no serious or critical violations with the vet dialog open.

## Core dependencies (out of scope)

- Treatment courses, withdrawal lengths, contamination factors and drying rates are engine models.
- Repair quotes, parts delays and residual condition are engine and catalog truth.
- Residue NAV bucket values and caps are engine scoring rules.
- Exactly-once keys, settlement and NAV are engine postings; the UI displays them and never recomputes them.
