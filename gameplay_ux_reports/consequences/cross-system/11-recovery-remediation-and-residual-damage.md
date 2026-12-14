# Recovery, remediation and residual damage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/11-recovery-remediation-and-residual-damage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - remedies exist as separate action forms (treat, repair, dry, test residue, dispose, cull) and some residual state is visible (repair quotes, withdrawal clocks, storage heat and holding flags, resale value, a Settlement Recovery tab), but there is no recovery card that says what a remedy fixes, what it leaves, what it costs and what it gains, and no residual meter beside the pre-recovery value.

## What the prompt asks for

- Damage named before any remedy: the condition, grade, hold, residue, debt or missed window.
- Every remedy quoted with a price, a time and an expected bounded gain.
- The residual stated explicitly in the same units as the damage (percent, days, moisture points, dollars).
- Only the real gate clears: a cure does not clear a withdrawal, a clean machine does not clear another field's debit, a repair does not restore premium value.
- A once-only stamp so a second claim or duplicate completion never double-charges or double-heals.
- Post-recovery sale and collateral values that read the residual state.
- Residual grade, holds, wear history and liability markers that survive the year boundary.
- A Recovery tab on each entity drawer, plus the vet dialog, shop repair card, drying card, replant card, cull dialog, residue test card and Settlement desk.
- Two plain lists on the card: "what this fixes" and "what it will not fix".
- Duplicate copy: "This recovery was already claimed on day 176. A second claim restores nothing."
- "gain not published" rather than a promise when the engine has no number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Damage named before remedy | partial | partial | partial | `animals-desk.tsx:130-133` health and withdrawal note; `equipment-desk.tsx:728-734` condition gauge; `storage-desk.tsx:193-203` wet/hot/hold flags; `crop-desk.tsx:1210-1215` holding-window and heating badges |
| Remedy quoted with price and time | partial | partial | no | `machine-dossier.ts:264-295` `repairQuote` sums parts, labour, total and longest downtime; rendered at `equipment-desk.tsx:1041-1074`; `machine-care-wizard.tsx:70-94` previews `machinePlan` lines |
| Expected bounded gain | no | no | no | `machine-plan.ts:42-112` warns about critical condition but never states a gained condition; `RepairQuote` (`machine-dossier.ts:20-25`) has no before/after |
| Residual explicit in damage units | partial | partial | no | `equipment-desk.tsx:542-552` resale and book value after condition; `herd-plan.ts:281` `withdrawalClocks`; `storage-desk.tsx:431-439` holding days and wet hours; no residual meter |
| Only the real gate clears | partial | partial | no | `herd-plan.ts:629-645` sale block; `language.ts:25-26` `WITHDRAWAL_ACTIVE` / `COHORT_MIXED_WITHDRAWAL`; auction dependency check `equipment-desk.tsx:1281-1322` |
| Once-only | partial | partial | no | `language.ts:23-24` `MACHINE_AT_FULL_CONDITION` / `REPAIR_ALREADY_PENDING`; batch receipt `journal-panel.tsx:160-197`; no "claimed on day N" stamp |
| Post-recovery value honest | partial | no | partial | `machine-dossier.ts:243-255` resale and book cents; `equipment-desk.tsx:542-552`; `settlement-desk.tsx:626-650` recovery sources; no link from a quote to the residual |
| Year-boundary scar | partial | partial | partial | Wear, storage loss and holding fields persist in records; no dashboard carry-over card for residual grade, holds or liability markers |
| Recovery entries (vet, shop, drying, replant, cull, residue test) | partial | partial | no | `action-catalog.ts:235-240` treat, `:520-526` repair, `:574-580` dispose, `:582-587` dry, `:632-637` residue test, `:813-819` cull; no Recovery tab |
| Settlement desk | yes | yes | partial | `settlement-desk.tsx:42` Recovery tab, `:626-650`; `settlement-plan.ts:301-323` `recoveryRows` |
| Per-entity recovery history | no | no | no | `history-desk.tsx:228` shows the run transcript, not past recoveries on an entity |
| Empty state | partial | no | no | Desks have empty states, but no "Nothing to recover yet. Damage appears here when something is hurt, wet, worn or held." |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No Recovery tab on any entity drawer: the office dialog tabs (`office-dialog.tsx:53-189`) are farm domains, not per-entity recovery.
- The repair quote never says what condition will be restored; `RepairQuote` (`machine-dossier.ts:20-25`) carries money and days only, and `equipment-desk.tsx:1041-1074` prints them without a residual.
- Withdrawal is shown on the herd card (`animals-desk.tsx:716-717`) but the sale refusal countdown lives elsewhere (`herd-plan.ts:629-645`); the two are never shown as one gate.
- No "what it will not fix" list anywhere; the closest is the auction warning text (`machine-dossier.ts:617-631`).
- No residual meter beside the pre-recovery value: condition (`equipment-desk.tsx:728-734`) and resale (`:542-552`) are separate cards with no shared scale.
- No duplicate-claim stamp: the codes exist (`language.ts:23-26`), but the player only sees them after a refusal, not on the action.
- No per-entity recovery history: the journal is capped at 100 localStorage entries (`language.ts:78`) and is not indexed by entity.
- No residue NAV card with a bucket cap; the residue test is only a generic action (`action-catalog.ts:632-637`).
- No replant card showing window state and kept history - only a "Replant this field" button with a one-line cost note (`field-stand-card.tsx:241-257`).
- No cull apportionment dialog; cull is a generic form (`action-catalog.ts:813-819`).

## Proposed UX

- **Recovery card** on each entity drawer (machine, herd, lot, field, perennial block). The header repeats the damage in its own units ("Condition 64%", "Withdrawal 7 days", "Moisture 18.2%", "Residue hold: 2 products").
- **Two-column body:** "Fixes" lists the gate the remedy clears; "Leaves" lists the residual that still blocks or prices. Each row is one line with an icon, the unit and the number.
- **Remedy rows:** verb (`Service`, `Calibrate`, `Repair`, `Clean out`, `Dry`, `Replant`, `Cull`, `Dispose`, `Test residue`), cost, time, expected gain (or "gain not published"), residual after.
- **Quote breakdown** (collapsible): parts, labour, energy, downtime, fees and the net NAV effect; every projected number is dashed and labelled estimate, settled values solid.
- **Confirm dialog:** the quote is frozen, the once-only stamp is shown ("one claim per repair job"), and the confirm button is the only loud element.
- **Receipt:** actual cost, actual gain, residual, updated sale gate and a link to the journal posting.
- **Post-recovery value strip:** sale quote, collateral quote and the delta from before, with the reason for each deduction.
- **History tab:** day, remedy, cost, gain, residual, who performed it.
- **AI cockpit:** the recovery call, its quote, the resulting state and any rejected second claim with its code, one line each.
- **Primary flow:** notice the damage badge -> open the entity -> Recovery tab -> compare remedies -> confirm quote -> read receipt -> re-price the asset before selling.
- **Empty state:** "Nothing to recover yet. Damage appears here when something is hurt, wet, worn or held."

## Data and server needs

- `MachineView` already carries condition, resale, `fullConditionValueCents`, `outOfService`, `repairTimeDays`, `partsStatus`, `workshopJobId` and calibration (`protocol.ts:1018-1052`); add a bounded recovery projection (expected condition gain, residual condition, job id, claimed day) rather than deriving it in the UI.
- `TurnContext.alerts` and `.deadlines` are `unknown[]` (`protocol.ts:1197-1198`); a typed recovery notice with `entityKind`, `entityId`, `gateCode`, `residual`, `unit` and `claimedDay` would let the card bind to the same rows the engine settles.
- `AlertObservation` already exposes `enablingTool`, `data`, `remainingActions`, `deadlineDay` and `lossPerDayCents` (`observe.ts:1692-1730`); the card should read these and never recompute them.
- Settlement recovery sources exist (`settlement-plan.ts:301-323`); add the residual-adjusted collateral value beside them.
- Residue NAV buckets and caps are engine scoring; the UI needs a read-only projection with the bucket and cap fields.
- Duplicate-claim state needs an engine-published key (job id or claim id) so the UI can show "claimed", not infer it.

## Accessibility

- Keyboard path: entity drawer -> Recovery tab -> remedy row -> confirm -> receipt; Escape returns to the same row with focus intact.
- Fixed, remaining and blocked states are icon plus text plus number; colour is always redundant.
- Units match the damage: percent condition, days withdrawal, moisture points, dollars; all tabular figures.
- Reduced motion: the residual meter updates as a number and the condition bar snaps to its final value; no celebration on a partial fix.
- Plain words for "residual", "withdrawal", "apportionment", "coinsurance" and "NAV credit" with first-use tooltips and a glossary entry.

## Player mental model and learnability

- **Prerequisites:** damage can be reduced but not undone; a sale reads the remaining state, not the last repair.
- **Likely misconception:** "Recovery means undo." The card must show that a remedy clears only the gate it addresses and leaves a residual that still prices.
- **First success:** treating one animal and watching health return while the withdrawal correctly keeps the sale blocked.
- **Teaching order:** treat and withdrawal -> clean one asset -> repair with residual -> dry and regrade -> replant after a closed window -> cull -> residue NAV.
- **Safe practice:** practice mode with a small damaged lot; every quote is shown before the paid action, and repair quotes are free to inspect.

## Usability risks

- **A cure is assumed to clear the sale** - prevention: the card lists the remaining gate and its countdown; recovery: the sale gate shows the same code and link.
- **One clean asset is assumed to clean everything** - prevention: the card names the entity it fixes and the sibling debit it does not; recovery: the contamination record lists every affected id.
- **A second claim is made by mistake** - prevention: the action changes to "claimed" with the receipt; recovery: the journal shows the single posting.
- **Trust risk: the post-recovery price ignores the residual** - prevention: the value strip reads the residual state and says so; recovery: the quote breakdown links to the condition record.

## Emotional experience and pacing

- **Before:** hope mixed with the knowledge that this will cost something.
- **During:** careful comparison of remedies and acceptance of the residual.
- **After:** satisfaction when the real gate clears; honest disappointment when the scar is the best outcome.
- **Peak and ending:** the peak is the cure that actually clears a sale; the ending is the residual line on the year-end record. Remove the fantasy of a free undo.

## Juice and feedback moments

- **Treatment starts** (level 1): the course chip fills with its remaining days; reduced motion: day count only; sound: none.
- **Repair completes** (level 2): the condition bar settles on the gained value and the residual tick stays visible; reduced motion: final values; sound: one solid mechanical click, opt-in.
- **Gate clears** (level 3): the refusal chip disappears from the sale card only after the real condition clears; reduced motion: static cleared chip; sound: a soft release, opt-in.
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

## Core dependencies (out of scope)

- Treatment courses, withdrawal lengths, contamination factors and drying rates are engine models.
- Repair quotes, parts delays and residual condition are engine and catalog truth.
- Residue NAV bucket values and caps are engine scoring rules.
- Exactly-once keys, settlement and NAV are engine postings; the UI displays them and never recomputes them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No Recovery tab on any entity drawer: the office dialog tabs (`office-dialog.tsx:53-189`) are farm domains, not per-entity recovery.
  - The repair quote never says what condition will be restored; `RepairQuote` (`machine-dossier.ts:20-25`) carries money and days only, and `equipment-desk.tsx:1041-1074` prints them without a residual.
  - Withdrawal is shown on the herd card (`animals-desk.tsx:716-717`) but the sale refusal countdown lives elsewhere (`herd-plan.ts:629-645`); the two are never shown as one gate.
  - No "what it will not fix" list anywhere; the closest is the auction warning text (`machine-dossier.ts:617-631`).
  - No residual meter beside the pre-recovery value: condition (`equipment-desk.tsx:728-734`) and resale (`:542-552`) are separate cards with no shared scale.
  - No duplicate-claim stamp: the codes exist (`language.ts:23-26`), but the player only sees them after a refusal, not on the action.
  - No per-entity recovery history: the journal is capped at 100 localStorage entries (`language.ts:78`) and is not indexed by entity.
  - No residue NAV card with a bucket cap; the residue test is only a generic action (`action-catalog.ts:632-637`).
  - No replant card showing window state and kept history - only a "Replant this field" button with a one-line cost note (`field-stand-card.tsx:241-257`).
  - No cull apportionment dialog; cull is a generic form (`action-catalog.ts:813-819`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
