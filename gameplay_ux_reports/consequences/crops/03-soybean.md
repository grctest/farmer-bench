# Soybean - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/03-soybean.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard does show the two ledgers at once: crop-plan names the soybean legume-N note ("soybean banked legume N in the soil", `src/_astro/src/game/crop-plan.ts:550-555`), the crop desk prints residue/legume/cover/organic-matter credits with an MRTN rate (`src/_astro/src/components/game/crop-desk.tsx:888-954`, `:1259-1370`), and pollination pressure plus bloom-spray hive risk are projected (`crop-plan.ts:286-297`). But the credit has no pending/posted/void state tied to a field, and the harvest verb takes no combine-speed input (`src/_astro/src/game/action-catalog.ts:264-272`), so the documented 0.5 bu/ac shatter rule is not a player choice. The food-grade promise is visible only as a generic specialty settlement (`:779-784`).

## What the prompt asks for

- Baseline: field id, stand stage/GDD, plant date, pod-fill water, light pollination exposure, soil N, weed seedbank, seed stock and opening NAV.
- Trigger: out-of-window/frost-exposed planting, a flowering spray beside hives, no harvest by Nov 15, a combine set too fast or a damp bin.
- Immediate damage: pod loss, pollination shortfall, infection pressure, compaction or a lot with grade and moisture.
- Delayed degradation: yield loss, the documented shatter rule, sprout and mycotoxin risk, N-credit ledger movement and night spoilage under visible bounds.
- Spread: neighbouring field, following corn/alfalfa, shared machines, bins, apiaries and specialty buyers.
- Persistence: seedbank, pathogen pressure, N credit, lot condition and debts survive the year boundary - no phantom credit.
- Observation: late window, frost/sprout risk, pollination shortfall, drydown or wet bin with the resolving action.
- Recovery: price replant, spray, drying and aeration once, with residual damage kept and no phantom credit.
- Refusal and valuation: trace the lot through spot, contract, food-grade, donation and feed at the same grade truth.
- Settlement: reconcile seed, N credit, fuel, drying, inventory, cash and NAV exactly once.
- Combine speed is a bounded mph slider with the advisory speed as default and a shatter estimate updating before Confirm.
- The harvest dialog ends in a receipt keeping lot, grade, moisture, shatter line and credit status; the credit shows pending/posted/void.

## Current UX support

Legend: yes = dedicated player surface; partial = generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD, stand, pods, moisture, N | partial | partial | no | `FieldDesk` GDD `src/_astro/src/components/game/field-desk.tsx:225-233`; `StandCard` `src/_astro/src/components/game/field-stand-card.tsx:440-541` |
| Pollination exposure / hive proximity / bloom-spray hazard | yes | partial | no | pollination chip `src/_astro/src/game/crop-plan.ts:286-297`; `hiveRisk` `:288` |
| Rotation credit: 40 lb/ac N and +2% quality | partial | partial | no | credit rows `src/_astro/src/components/game/crop-desk.tsx:888-954`, `:1259-1370`; note `crop-plan.ts:550-555` |
| Credit status pending / posted / void | no | no | no | no status field in `crop-desk.tsx:1259-1370`; History current-session only `animals-desk.tsx:2130-2135` |
| Combine speed slider with shatter estimate | no | no | no | `harvest` extras are machine/operator `src/_astro/src/game/action-catalog.ts:264-272` |
| Harvest lot: moisture, grade, cracked seed | partial | partial | no | readiness moisture `crop-desk.tsx:2086-2123`; `lot-quality.ts:57-182` |
| Food-grade identity gate and fallback | partial | partial | no | `settle-specialty` `action-catalog.ts:779-784`; `buyerComparison` `lot-quality.ts:345` |
| Grain bin: moisture, mould, heat, days held | yes | partial | no | `storage-desk.tsx:251-313`, lot table `:847-869` |
| Sprout / mycotoxin risk on a lot | partial | partial | no | mycotoxin index `lot-quality.ts:151-156`, `:316-321`; sprout not named |
| Plant / spray / harvest / dry / dispose verbs | partial | yes | no | `action-catalog.ts:159`, `:235`, `:264`, `:834`, `:826` |
| Sale gate: discounts, refusal, release | yes | partial | no | `SaleGateBanner` `sale-gate-banner.tsx:48-140`; market buyer comparison `market-desk.tsx:1273` |
| Work orders / crew / hive booking | partial | partial | no | `WorkOrdersDesk` `work-orders-desk.tsx:77`; `hire-contractor` `action-catalog.ts:755-762` |
| In-dialog receipt with shatter line and credit status | partial | partial | no | `Stage` `action-dialog.tsx:115`; receipt `:1043-1085` |
| Year-boundary carry-over without double-posting | no | no | partial | `carryover-plan.ts`; journal `journal-panel.tsx:129` |

## Gaps

- No credit-status card. The crop desk prints MRTN and previous-crop credits (`crop-desk.tsx:1259-1370`) but has no pending/posted/void state owned by one field, and the journal is current-session (`animals-desk.tsx:2130-2135`), so a lost or double-posted credit cannot be reconciled on screen.
- Combine speed is not a player input: `harvest` exposes only `machine_id` and `operator` (`action-catalog.ts:264-272`). The shatter rule cannot be previewed or traded off in the dialog, and the harvest receipt cannot itemise a speed-driven loss.
- Food grade is a settlement tool, not a visible gate: `settle-specialty` carries `contract_id` and `lot_id` (`action-catalog.ts:779-784`), but no row names identity requirements or the fallback price.
- Pollination is a chip, not a booking card: `crop-plan.ts:286-297` produces "set" and "bee hazard" text; no hive-arrival date, distance band or bloom deadline control is wired into the field page.
- Sprout risk has no surface; mycotoxin is modelled (`lot-quality.ts:151-156`) but a wet/ sprouted bean lot has no named gate before sale.
- Raw ids print as labels (`lot.lotId` `storage-desk.tsx:190`); the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`); buttons are 28 px (`button.tsx:25`).

## Proposed UX

**Mode presentation.** Guided Farm keeps the field, pollination and harvest cards at level 1-2 while the speed slider moves, then spends level 3 only when the successor's credit posts; the receipt is ARIA-live and readable with motion off (`src/_astro/src/components/game/action-dialog.tsx:1065`, `:264`). Manual exposes scout, spray, harvest, dry and specialty settlement as quiet schemas (`src/_astro/src/game/action-catalog.ts:245`, `:235`, `:264`, `:834`, `:779`) with inline validation and no pod-fill animation. The AI cockpit shows field jobs, credit lines and rejected codes in status and log views (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1. The autonomy label stays visible (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Crops desk → soybean field page; header carries stage, GDD to target, stand, pod fill, moisture, soil N and weed pressure with units.
- **Rotation-credit card (reuse `crop-desk.tsx` credit rows):** "This field's successor gets 40 lb/ac N and +2% quality" with a status of pending, posted or void and the source field named. One card owns the credit; the history reconciles it to a single line so no phantom credit is minted. The successor's card shows the posted credit next season.
- **Pollination card (reuse pollination chip, `hire-contractor`):** light exposure as a band, hive distance, bloom date and a bloom-spray warning; hive booking is a dated, costed action with a conflict flag when a spray overlaps bloom.
- **Harvest card (new control, reuse `harvest` verb):** combine speed as a bounded mph slider with the header's advisory speed as default; the shatter estimate updates before Confirm, and the dialog ends in a receipt keeping lot, bushels, grade, moisture, shatter line and credit status with "Do another". Escape returns focus to the harvest card with the draft intact (`action-dialog.tsx:264`).
- **Food-grade gate (reuse `SaleGateBanner`, `buyerComparison`, `settle-specialty`):** identity requirements on each outlet row, disabled rows keep the gate in text (`action-inputs.tsx:221-223`), and a fallback price always selectable; a cracked/mouldy lot cannot be relabeled.
- **Grain bin (reuse `StorageDesk`):** moisture, mould, heat and days held; Dry/Aerate receipts show points removed and shrink; a drydown estimate is labelled and the measured value shown on receipt.
- **Records and plan queue:** stage scout → spray → harvest → dry; a spray conflict pauses the plan with a reason in `WorkOrdersDesk`. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-field projection of: plant date, pod-fill water, pollination exposure factor and hive risk, soil N, weed seedbank, N-credit source/status, shatter rule and advisory speed, and per-lot grade, moisture, cracked-seed and food-grade eligibility.
- Publish a bounded combine-speed input and the shatter estimate on the harvest preview; the client cannot derive the rule.
- Publish credit status (pending/posted/void) with source field on the successor's observation; `crop-plan.ts:550-555` has the note but not a ledger state.
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: Crops desk → soybean field → tab/action → confirm; dialog focus trap, Escape discard and focus return (`action-dialog.tsx:76`, `:264`).
- Pollination, food grade and credit status are icon + text; credit shown in lb/ac, not a vague bonus.
- Numbers in bu/ac, lb/ac N, %, ¢/bu and bushels in tabular figures; a drydown estimate is styled as estimate with a text label (`crop-desk.tsx:2089`).
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); sliders, steppers and outlet rows need 44 px.
- At 360 px field page, harvest card and sale gate have no horizontal overflow; `LineTable` needs a one-column fallback.
- Reduced motion: pod-fill animation freezes; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with harvest dialog open; control names match visible labels ("Combine speed", "Outlet", "Target moisture", `action-inputs.tsx:388`).

## Player mental model and learnability

- **Prerequisites:** beans fix nitrogen and leave a credit; pollination is light but real; a fast combine loses grain.
- **Likely misconception:** "the credit is automatic." The successor's card must show pending, posted or void tied to this field's outcome.
- **First success:** harvesting a clean lot and seeing the credit post to next year's corn.
- **Teaching order:** plant window → pollination → speed/shatter → moisture/storage → food-grade gate → rotation credit → consecutive-bean pressure.
- **Safe practice:** Practice mode; a food-grade lot routed to crush has no penalty beyond price.

## Usability risks

- **The credit is assumed and double-counted** - prevention: one card owns it and shows source field; recovery: history reconciles to a single line.
- **A wet lot is relabelled food grade** - prevention: gate reads moisture, grade and identity together; recovery: every outlet discounts the same lot.
- **Combine speed hidden in a submenu** - prevention: harvest card exposes the shatter trade-off; recovery: ticket itemises loss.
- **Pollination looks binary** - prevention: card shows exposure as a band; recovery: hive booking explains change.
- **Trust risk: drydown estimate read as settled moisture** - prevention: dotted/text label and measured value on receipt; recovery: receipt reconciles estimate with charged shrink.
- **The harvest dialog traps the player** - prevention: Escape closes with discard guard and focus returns to harvest card (`action-dialog.tsx:264`); recovery: draft kept with "resume preview".

## Emotional experience and pacing

- **Before:** quiet confidence - beans are the reliable rotation crop.
- **During:** attention to pod fill, hives and combine setting; level 1 at the decision.
- **After:** satisfaction when the credit posts; a sting when food grade is refused.
- **Peak and ending:** successor's credit card turning green is the peak; year-boundary rotation review is the ending. Remove complacency, keep the reward.

## Juice and feedback moments

- **Credit posts** (level 3): successor card fills with 40 lb/ac N and +2%, one count-up; reduced motion: final numbers; sound: low warm tone, opt-in.
- **Hives arrive** (level 2): marker moves to field edge; reduced motion: static marker; sound: soft buzz, opt-in.
- **Food-grade ticket** (level 3): premium and deductions settle on one ticket; reduced motion: final ticket; sound: bright chime, opt-in.

## Open questions

- Should the N credit be shown on this year's card or only on the successor's?
- How much combine-speed detail is teachable before it feels like spreadsheet tuning?
- Does a food-grade refusal teach identity preservation better than the premium does?
- Can a pending credit be honestly shown if the engine only publishes the settled value?

## Acceptance criteria

- [ ] A student can plant, harvest at a chosen speed and sell without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Rotation card shows 40 lb/ac and +2% as pending, posted or void.
- [ ] Harvest card shows shatter trade-off before speed is committed.
- [ ] A bloom spray near hives shows the pollination hazard.
- [ ] A food-grade lot cannot be relabeled after moisture/grade failure.
- [ ] Credit and pathogen pressure survive year boundary without double-posting.
- [ ] Combine speed bounded, mph-labelled, defaulted; shatter estimate updates before Confirm.
- [ ] Harvest dialog ends in a receipt keeping lot, grade, moisture, shatter and credit status.
- [ ] Unpublished values read "not published"/"pending", never 0.
- [ ] Field page, harvest dialog and sale gate overflow-free at 360 px and axe clean.

## Core dependencies (out of scope)

- N credit, rotation quality, pollination sensitivity, bee hazard and pathogen pressure are engine agronomy; the UI displays them.
- Food-grade identity gates, discounts and settlement are engine/catalog truth.
- Combine speed and its shatter rule must be published by the engine; without a speed input and estimate the UI cannot teach the trade-off.
- Year-boundary carry-over and no-double-post depend on engine persistence; unpublishable values stay unavailable.
