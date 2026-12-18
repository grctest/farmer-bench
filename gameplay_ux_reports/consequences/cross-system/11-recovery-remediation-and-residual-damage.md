# Recovery, remediation and residual damage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/11-recovery-remediation-and-residual-damage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - recovery is still a collection of fragments rather than one Recovery card, but several fragments got stronger since the last pass: the sale gate is now an ordered list of every blocking check with its own countdown and remedy, herd withdrawal clocks are typed end to end, the repair engine now prices a repair's value gain and net NAV, and a repair can no longer be double-claimed while one is pending. What is still missing is the player-facing half: a remedy comparison with expected gain and residual, a post-recovery value card, a residue NAV card, and a once-only stamp on the button the player presses.

## Since the last report

- **Partly fixed - damage named before a remedy.** The shared `SaleGateBanner` now renders every gate block in engine order with a status word, a `Clock` for withdrawal / milk hold / PHI, the remaining days and the remedy action when that action is available (`sale-gate-banner.tsx:48-141`, clock mapping `:17-21`, footnote `:134-138`). It is used on the herd page (`animals-desk.tsx:1998`, `:2118`) and the grain wizard (`grain-sale-wizard.tsx:165-169`). It still names only the gate, not the damage or what a remedy leaves behind.
- **Partly fixed - withdrawal clocks.** `HerdView.withdrawalClocks` is now a typed array with product, ticks remaining, days remaining and animal ids (`protocol.ts:3866-3874`), and `CopperHerdView.withdrawal` is shaped (`protocol.ts:3820`). But `HerdView.withdrawal` is still `unknown` (`protocol.ts:3865`) and the sale block still hunts keys in it (`herd-plan.ts:752-780`).
- **Remains - no shared Recovery tab.** The only Recovery tab is on the Settlement desk (`settlement-desk.tsx:49`) and lists collateral, receivables, inventory and cash sources (`:684-704`). The herd page tabs are home/repro/sell-type sections (`animals-desk.tsx:1919-1934`) and the equipment dossier has no recovery section (`equipment-desk.tsx:1656-1758`).
- **Remains - no remedy comparison.** Machine care is still "pick a machine, then pick one operation" (`machine-care-wizard.tsx:30-43`), and its preview is condition, status and repair time only (`machine-plan.ts:43-112`). Nothing compares service vs repair vs replace on cost, time and gain.
- **Remains - no residual quote.** `RepairQuote` still carries parts, labour, total and days only (`machine-dossier.ts:24-29`), rendered as four rows at `equipment-desk.tsx:767-776`.
- **Partly fixed - repair gain exists in the engine.** `repairValueGainCents` and `repairNetNavCents` now price the asset uplift and the cash charge together (`machinery.ts:1078-1101`). No view exposes them: the UI quote has no gain field and `auctionImpact` still returns dependent orders and fields only (`machine-dossier.ts:679-736`).
- **Remains - F11-01, a cheap repair restores full value.** The charged quote scales from the current-condition resale basis (`machinery.ts:1062-1072`, `:1153-1159`) with a one-cent floor (`:1042-1054`), while `repairMachine` recomputes resale from the full-condition basis at the restored condition (`machinery.ts:466-475`, `:556-575`). At condition 0 the cash charge can still be a cent for a full-value restoration. New guards narrow the blast radius: a second claim while a repair is pending is refused (`machinery-repair.ts:125-137`) and the settlement key is checked before any write (`:322-334`).
- **Remains - no residue NAV card.** The pass credit, fail write-down and bucket cap exist in scoring (`scoring.ts:557-561`), but the dashboard NAV panel is generic asset and liability rows (`finance-desk.tsx:887`, `:1432-1453`, assembled by `finance-plan.ts:443`) and no surface names a residue bucket (no UI match for `residueCompliance` / `RESIDUE_NAV`).
- **Remains - replant is a bare button.** The stand card passes only `field_id` (`field-stand-card.tsx:597-610`). The tool refuses a failed stand unless `replant: true` is passed and returns the priced economics in its refusal data (`registry-work-order-planting.ts:841-884`), but the plant form has no replant input (`action-fields.ts:540-564`) and only the code explanation exists in the UI (`language.ts:879`).
- **Remains - no cull apportionment dialog.** `cullQuote` is a linked list of sale/quote records (`herd-plan.ts:695-700`) shown as a "Cull quote" block (`animals-desk.tsx:2125-2128`); there is no head and value apportionment or herd-after view.
- **Partly fixed - history.** The herd page now has a Linked records tab (`animals-desk.tsx:2131-2134`) fed by `herdHistory` (`:1859-1886`), but it is a generic record dump with no day, cost, gain or residual, and machines, lots and fields have no equivalent.
- **Remains - no once-only stamp on the card.** The engine is once-only (`machinery-repair.ts:322-334`), but the player only learns it from `dedupeOutcome` in the journal after the fact (`journal-panel.tsx:354-356`, `protocol.ts:4807`).
- **Remains - no "what this fixes / will not fix" lists.** `resumePlan` names the next step of a paused order (`machine-dossier.ts:584`), not what a remedy leaves behind.
- **Remains - no post-recovery value card.** The equipment desk shows a resale value (`equipment-desk.tsx:753`, `:2949`) and the security desk a collateral resale (`security-desk.tsx:332`), but there is no before/after and no link from the value to the condition record that produced it.
- **Partly fixed - the year keeps the scar.** The finance desk still owns the Year boundary panel (`finance-desk.tsx:1467-1572`) and the season recap now has an equipment line with condition value (`season-recap.ts:1037-1057`), but no hold, wear or residual history is carried across the boundary as a card.
- **Newly found - the repair quote on the card and the charged quote are two different authorities.** The card quotes from record fields via `repairQuote` (`equipment-desk.tsx:562`, regex keys `machine-dossier.ts:92-118`), while the tool charges `machineRepairQuote` from `MachineView` (`machinery-repair.ts:309-320`). If the record projection lags, the number the player reads is not the number they pay.
- **Newly found - the pinned deadline is not interactive.** It is a `Badge` whose `title` names the enabling tool (`GameScreen.tsx:864-887`); there is no button or link to act.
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
| Damage named before remedy | partial | partial | partial | Ordered sale gate `sale-gate-banner.tsx:48-141`; withdrawal clocks panel `animals-desk.tsx:2081-2084`; sprayer residue per machine `sprayer-hygiene-card.tsx:104-161`; storage hold `storage-desk.tsx:316-318` |
| Recovery quoted with time and gain | partial | partial | no | Repair quote `machine-dossier.ts:279-311` shown `equipment-desk.tsx:767-776`; cleanout cost `sprayer-hygiene-card.tsx:136-141`; calibration consequence `machine-dossier.ts:436-453`; no gain or residual in any UI quote |
| Residual stated in the damage's units | no | partial | no | Storage passport keeps moisture and grade `storage-desk.tsx:167-213`; withdrawal days `herd-plan.ts:409-430`; repair and cleanout state no residual |
| Only the real gate clears | partial | yes | partial | Gate lists every block in order `sale-gate-banner.tsx:69-133`; withdrawal block `herd-plan.ts:752-780`; cleanout is per machine `sprayer-hygiene-card.tsx:104-161` |
| Once-only claim | partial | yes | partial | Repair settlement key `machinery-repair.ts:322-334`; dedupe line after the fact `journal-panel.tsx:354-356`; residue replay returns the persisted result `food-safety-residue-lab.ts:192`, `:245-246` |
| Post-recovery value honest | partial | partial | no | Resale `equipment-desk.tsx:753`, `:2949`; collateral `security-desk.tsx:332`; auction impact is dependencies only `machine-dossier.ts:679-736` |
| Year keeps the scar | partial | partial | partial | Year boundary `finance-desk.tsx:1467-1572`; equipment recap `season-recap.ts:1037-1057`; no residual or wear card |
| Per-entity recovery history | partial | no | no | Herd linked records `animals-desk.tsx:1859-1886`, `:2131-2134`; nothing for machines, lots or fields |
| Empty state that teaches | no | n/a | n/a | Each panel prints its own line: "No repair quote reported for this machine." `equipment-desk.tsx:1752-1755`; "No machine is registered yet." `sprayer-hygiene-card.tsx:106-107`; no shared recovery empty state |
| Ranked remedy picker | no | no | no | Machine care offers one operation at a time `machine-care-wizard.tsx:30-43`; no animal or lot picker beside the machine list |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No shared Recovery surface on an entity drawer: machine, herd, lot, field and structure each carry unrelated fragments in different desks (`equipment-desk.tsx`, `animals-desk.tsx`, `storage-desk.tsx`, `crop-desk.tsx`), and the only tab named Recovery is the Settlement desk's liquidation sources (`settlement-desk.tsx:49`, `:684-704`).
- No remedy comparison with expected gain and residual: `MachineCareWizard` previews condition and warnings (`machine-plan.ts:43-112`) and the repair quote has no gain (`machine-dossier.ts:24-29`).
- No residual meter anywhere, even though the engine now has `repairValueGainCents` (`machinery.ts:1078-1091`).
- No "what this fixes / what it will not fix" lists; the sale gate shows the remaining block but not the remedy's scope (`sale-gate-banner.tsx:69-133`).
- No post-recovery value card: `auctionImpact` answers "what breaks if I sell" (`machine-dossier.ts:679-736`), not "what is it worth now".
- No residue NAV card: the bucket and cap are engine constants (`scoring.ts:557-561`) with no dashboard line.
- Replant has engine economics but no UI deal: the refusal data carries the quote (`registry-work-order-planting.ts:868-884`) and the form cannot request a replant (`action-fields.ts:540-564`).
- The cull quote is a record list, not an apportionment (`herd-plan.ts:695-700`, `animals-desk.tsx:2125-2128`).
- Duplicate completion is explained after the fact, not prevented on the card: `dedupeOutcome` is a result field (`protocol.ts:4807`).
- The pinned deadline names a tool in a `title` but cannot open it (`GameScreen.tsx:864-887`).
- The repair quote shown and the repair charge posted come from different sources (record regex vs `MachineView`), so the card can quote stale numbers (`equipment-desk.tsx:562`, `machinery-repair.ts:309-320`).

## Proposed UX

- **One Recovery card per entity drawer**, opened from the herd page, machine dossier, storage lot and field card. Header: entity name, the damage line in its own units ("condition 62%", "withdrawal 7 days", "residue: herbicide X", "moisture 18.5%"), and one sentence of cause.
- **Remedy rows, ranked**: the remedy that clears the blocking gate first and preselected, each row showing quote, time, expected gain and residual ("condition 62% -> 78%, residual 22%"). Disabled rows keep their reason on their face ("this will not clear the sale hold").
- **Two fixed lists** under the selected remedy: "What this fixes" and "What it will not fix", with the remaining gate and its countdown in the second.
- **Residual meter** beside the pre-recovery value: a labelled number row, not a bar alone; units follow the damage (percent, days, dollars, moisture points).
- **Quote breakdown** disclosure: parts, labour, energy, downtime, fees and the net NAV effect, marked estimate until the invoice settles.
- **Post-recovery value card**: the sale or collateral quote a buyer would now see, with a link to the condition record that produced it; "not published" when the engine does not price it.
- **History tab**: every past recovery on this entity with day, cost, gain and residual; one row per settled claim.
- **Once-only stamp**: when a claim exists, the action becomes "Claimed day 176" with the receipt, and a second attempt is disabled rather than refused later.
- **Replant card** on the field: window state (open, late, void), the stand that would be restored, the first loss that stays and the cost of the second pass - reusing the economics the tool already returns (`registry-work-order-planting.ts:868-884`).
- **Cull dialog**: head and value apportioned, herd after, and "no value is minted" as a plain line, not a warning.
- **Primary flow:** notice the damaged entity in the journal or desk -> open the Recovery tab -> read the damage and the ranked remedies -> select one and read fixes/does-not-fix and residual -> confirm and see the receipt with the actual gain and remaining gate -> re-price the asset before selling or pledging it.
- **Progressive disclosure:** one remedy expanded, the rest as quote-plus-residual rows; the history and quote breakdown stay one disclosure down. Never open all remedies as full forms at once.
- **Manual:** the same rows as a dense table with entity pickers; no card ceremony. **AI cockpit:** one line per recovery call with the quote, the state delta and any rejected second claim.

## Data and server needs

- `MachineView` already publishes condition, `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `repairTimeDays`, `partsStatus` and `workshopJobId` (`protocol.ts:3449-3484`); the Recovery card should read them instead of regex-scraping record fields (`machine-dossier.ts:92-118`).
- A typed residual is missing: add residual fields (condition after, gate remaining, days) to the repair, cleanout, dry and replant previews so the card never computes a scar itself. The engine already has the gain (`machinery.ts:1078-1091`).
- `HerdView.withdrawalClocks` is typed (`protocol.ts:3866-3874`) but `HerdView.withdrawal` is still `unknown` (`protocol.ts:3865`); type it or retire it in favour of the clocks.
- `SprayerHygieneView` already separates machine residue, field contamination, rinsate and boom spills (`protocol.ts:4504-4523`); the recovery card should reuse those ids for "this machine" versus "this field".
- The NAV bucket lines come from engine scoring (`scoring.ts:122-244`); expose the residue bucket value and cap (`scoring.ts:557-561`) in the settlement or finance slice rather than re-deriving groups in the UI (`finance-plan.ts:443`).
- Replant window state can come from the existing deadline projection (`DeadlineObservation`, `observe.ts:2072-2093`) or a field projection; the UI must not count days itself.
- Exactly-once keys, settlement and NAV stay engine postings; the UI displays `dedupeOutcome` and the first receipt only (`protocol.ts:4807`).

## Accessibility

- Keyboard path: entity drawer -> Recovery tab -> remedy row -> quote disclosure -> confirm -> receipt; focus returns to the remedy row on close.
- Fixed, remaining and blocked states are icon plus text plus the number; colour is never the only carrier, matching the tone-plus-label pattern in `sale-gate-banner.tsx:102-108`.
- Units match the damage and are always shown: percent condition, days withdrawal, moisture points, dollars; tabular figures so a residual does not shift layout.
- Reduced motion: the residual meter updates as a number; no celebration on a partial fix; the gate-clear chip changes statically.
- First-use tooltips in plain words for residual, withdrawal, apportionment, coinsurance and NAV credit, registered in `glossary.ts`.
- At 360 px the remedy comparison stacks one card per remedy and the residual meter becomes a labelled number row; no horizontal scroll.
- Remedy actions and the cull confirm are at least 44 px; axe should report no serious or critical violations with the Recovery tab and vet dialog open. Not re-run this pass (no test execution allowed).

## Player mental model and learnability

- **Prerequisites:** damage can be reduced, a fix can be partial, and a sale reads the remaining state.
- **Likely misconception:** "Recovery means undo." The card must show that a remedy clears only the gate it addresses and leaves a residual that still prices.
- **First success:** treating one animal and watching health return while the withdrawal correctly keeps the sale blocked.
- **Teaching order:** treat and withdrawal -> clean one asset -> repair with residual -> dry and regrade -> replant after a window -> cull -> residue NAV.
- **Safe practice:** practice mode with a small damaged lot; the quote is always shown before the paid action and nothing irreversible happens without a confirm.

## Usability risks

- **A cure is assumed to clear the sale** - prevention: the card lists the remaining gate with its countdown; recovery: the sale gate shows the same code and remedy.
- **One clean asset is assumed to clean everything** - prevention: the card names the entity it fixes and the sibling debit it does not; recovery: the contamination record lists every affected id (`sprayer-hygiene-card.tsx:431-451`).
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
