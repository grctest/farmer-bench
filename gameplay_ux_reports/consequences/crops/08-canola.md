# Canola - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/08-canola.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard has the generic pieces: a stand card that reports emergence, crust loss and a replant verdict (`src/_astro/src/components/game/field-stand-card.tsx:440-541`), crop flags and pollination effect (`src/_astro/src/game/crop-plan.ts:566-606`, `src/_astro/src/components/game/crop-desk.tsx:319-322`), a rotation/credit board (`crop-desk.tsx:888-954`, `:1259-1370`) and an oilseed-specific heating gate in storage (`src/_astro/src/components/game/storage-desk.tsx:297-313`). But the crop's two signature lessons are absent: there is no 5.5 lb/ac fine-seed control with a 0.65 expected stand, and no row that says "no legume credit - canola is not a legume" even after a soybean predecessor. The generic credit board could imply exactly the phantom credit the prompt forbids.

## What the prompt asks for

- Baseline: field id, stand stage/GDD, seed rate debited, previous crop's legume status, hives, soil crust/compaction, weed seedbank, N sufficiency and opening NAV.
- Trigger: early frost or crusted seedbed, no hives, drought/heat at flowering, no harvest by Aug 15, pod shatter or a damp small-seed bin.
- Immediate damage: stand/crust failure, pollination shortfall, infection pressure or a lot graded on the oilseed profile.
- Delayed degradation: stand and Ky yield loss, shatter/seed drop, self-heating spoilage and grade decay under visible bounds.
- Spread: neighbouring fields, hired hive, shared machines/header, bins, specialty-oil buyers and the following rotation crop.
- Persistence: failed stands, seedbank, pathogen pressure, lot condition and debts survive the year boundary - no phantom legume credit.
- Observation: crust/frost risk, drought, pollination opportunity, shatter risk or self-heating bin with the resolving action.
- Recovery: price replant, hive booking, spray, drying and aeration once, with residual damage kept.
- Refusal: trace shatter-damaged, damp and off-type lots at 1,050¢/bu through every outlet.
- Settlement: reconcile seed, N with no credit, hives, fuel, drying, inventory, cash and NAV exactly once.
- Seed field bounded to stock, default 5.5 lb/ac, step 0.5, with expected stand recomputed; drying target bounded and defaulted.
- Rotation row states "no legume credit" with reason in text, never a silent zero; receipts itemise emerged %, moisture, grade and ¢/bu.

## Current UX support

Legend: yes = dedicated player surface; partial = generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD, stand, moisture, N, weeds | partial | partial | no | GDD `src/_astro/src/components/game/field-desk.tsx:225-233`; `StandCard` `src/_astro/src/components/game/field-stand-card.tsx:440-541` |
| Fine-seed card: 5.5 lb/ac and 0.65 expected stand | no | no | no | `plant` extras machine/operator only `src/_astro/src/game/action-catalog.ts:159-167` |
| Crust severity and break-crust action | partial | no | no | crust loss and high-crust badge `field-stand-card.tsx:482-501`; no break-crust verb |
| Hive booking with bloom deadline | partial | partial | no | pollination flag/effect `src/_astro/src/components/game/crop-desk.tsx:319-322`; `hire-contractor` `action-catalog.ts:755-762` |
| "No legume credit" row with reason | no | no | no | legume credit rows `crop-desk.tsx:1261-1264`, `:1338-1344`; soybean note `crop-plan.ts:550-555` |
| Shatter card / Jul 25-Aug 15 window | no | no | no | readiness moisture only `crop-desk.tsx:2086-2123` |
| Small-seed self-heating bin | partial | partial | no | oilseed heating gate `src/_astro/src/components/game/storage-desk.tsx:297-313` |
| Specialty-oil gate and commodity fallback | partial | partial | no | `settle-specialty` `action-catalog.ts:779-784`; `buyerComparison` `src/_astro/src/game/lot-quality.ts:345` |
| 1,050¢/bu price stamp | no | no | no | buyer standing multiplier `lot-quality.ts:66-73`; no crop price row |
| Plant / spray / harvest / dry / dispose verbs | partial | yes | no | `action-catalog.ts:159`, `:235`, `:264`, `:834`, `:826` |
| Sale gate with discounts and refusal | yes | partial | no | `SaleGateBanner` `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`; `lot-quality.ts:57-182` |
| Work orders / crew / header | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77` |
| Receipt with emerged %, moisture, grade, ¢/bu | partial | partial | no | receipt stage `src/_astro/src/components/game/action-dialog.tsx:1043-1085`; no emerged % line |
| Year-boundary carry-over of stand/seedbank/grade | no | no | partial | current History `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |

## Gaps

- No fine-seed control. The `plant` verb exposes only machine and operator (`action-catalog.ts:159-167`), so the 5.5 lb/ac default, 0.5 step, stock bound and recomputed 0.65 stand are never shown. `StandCard` prints emerged plants and a target (`field-stand-card.tsx:504-540`) but not a seed-rate input.
- No crust-break action. High crust loss is a badge (`field-stand-card.tsx:494-501`) and a replant verdict exists (`:465-469`, `:537-539`), but the partial-recovery "break crust" action is not offered.
- The no-legume-credit rule is missing. `crop-desk.tsx:1261-1264` prints a legume credit row when present and the MRTN board applies `previousCropId` (`:1334-1335`); the soybean-specific note (`crop-plan.ts:550-555`) does not generalise to "canola is not a legume", so a soybean predecessor could imply a phantom credit.
- There is no shatter card or harvest window; `crop-desk.tsx:2086-2123` is moisture/readiness only.
- Specialty oil is a settlement verb (`action-catalog.ts:779-784`), not a visible gate with identity requirements on disabled rows and a crush fallback.
- No 1,050¢/bu reference appears on tickets; `buyerComparison` (`lot-quality.ts:345`) scales by standing only.
- Raw ids print as labels (`lot.lotId` `storage-desk.tsx:190`); the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`); buttons are 28 px (`button.tsx:25`).

## Proposed UX

**Mode presentation.** Guided Farm treats the fine-seed and crust cards as level 1-2 with the expected stand labelled in text, reserving level 3 for neither a seed pour nor a shatter discount but for a genuinely earned clean lot; the no-credit row is always text, never a zero-colored cell. Manual exposes plant, spray, harvest and dry as level-1 schemas (`src/_astro/src/game/action-catalog.ts:159`, `:235`, `:264`, `:834`), with the seed rate bounded and the legume predicate named inline. The AI cockpit shows field jobs, stand deltas and rejected codes through status and log lines (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Crops desk → canola field page; header shows stage, GDD to 1,100, stand near 0.65 with a "expected stand" label (not a failure), moisture, N and weed pressure.
- **Fine-seed card (new, reuse `action-inputs` bounds/units):** seed rate as a number in lb/ac, default 5.5, step 0.5, bounded to stock, with the expected stand recomputed in the preview; shallow-planting note visible.
- **Crust card (reuse `StandCard`, new action):** crust severity, expected recovery band and a "Break crust" implement picker ending on a receipt with emerged percentage before the next action; a high-crust badge stays text-labelled (`field-stand-card.tsx:494-501`).
- **Hive card (reuse `hire-contractor`):** bloom date, hives booked, pollination band and bee-hazard window; disabled bloom-spray rows keep the reason (`action-inputs.tsx:221-223`).
- **Rotation-credit card (new, reuse credit rows):** previous crop named plus "No legume credit applies to canola" in plain text, with the reason "canola is not a legume"; the N plan shows the full requirement. Never a silent zero.
- **Shatter and harvest (new):** pod condition, wind risk and Jul 25-Aug 15 window; the harvest dialog shows shatter risk before commit and keeps a receipt with lot, moisture, grade and `¢/bu` settled.
- **Small-seed bin and sale (reuse `StorageDesk`, `SaleGateBanner`, `buyerComparison`):** moisture, self-heating risk and days held on an oilseed card; the sale gate stamps 1,050¢/bu and itemises shatter/self-heating discounts; damaged seed routed to crush at commodity value.
- **Records and plan queue:** stage plant → break crust → book hives → harvest → dry; a bloom-overlapping spray is flagged in `WorkOrdersDesk`. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-field projection of: GDD target, seed rate and stock bound, expected and measured stand, crust severity and recovery band, bloom date/hive count/pollination band, shatter risk and harvest window, previous crop and legume-credit predicate, and per-lot moisture, heating risk, grade and crop price reference.
- Publish a seed-rate input and expected-stand projection on the plant preview; the client cannot derive a stand fraction from a seed rate.
- Publish an explicit no-credit predicate for canola in the observation; `crop-plan.ts:550-555` only names soybean.
- Publish a 1,050¢/bu reference on the sale response so tickets can stamp it; `buyerComparison` (`lot-quality.ts:345`) has no crop price.
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: Crops desk → canola field → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Crust, pollination and self-heating are icon + text; the 0.65 stand is labelled "expected stand" with the crop's normal range.
- Numbers in lb/ac seed, bu/ac, %, ¢/bu and bushels in tabular figures; the tiny seed rate is always shown in lb, never implied.
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); seed stepper and hive date controls need 44 px.
- At 360 px fine-seed, crust and bin cards fit without horizontal overflow.
- Reduced motion: emergence animation freezes; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with sale dialog open; accessible name states the unit ("Seed rate, pounds per acre", `action-inputs.tsx:33-56`).

## Player mental model and learnability

- **Prerequisites:** small seed needs a fine seedbed; canola is an oilseed, not a legume; hives improve set.
- **Likely misconception:** "following soybeans gives canola the nitrogen credit." The rotation card must say no in plain words with the reason.
- **First success:** an even emergence from a fine seedbed despite the low 0.65 stand.
- **Teaching order:** fine seedbed → crust → hives → shatter → small-seed storage → specialty sale → rotation interval.
- **Safe practice:** Practice mode with a legume predecessor and a crust event so both lessons can be seen without real loss.

## Usability risks

- **A legume credit is assumed from rotation** - prevention: card reads "none" and names predecessor and reason; recovery: N plan shows full requirement.
- **The 0.65 stand is read as a failure or a missing value** - prevention: label "expected stand 0.65" with range; recovery: field header shows measured stand beside it.
- **Shatter invisible until the lot shrinks** - prevention: pod card shows risk before harvest; recovery: ticket itemises loss.
- **Self-heating discovered at sale** - prevention: bin page shows heat risk and airflow action; recovery: dry and keep discount visible.
- **Trust risk: shatter and heating estimates read as settled** - prevention: label estimates with text (`crop-desk.tsx:2089` pattern); recovery: settled ticket replaces them.
- **Disabled specialty outlet with invisible reason** - prevention: row reads "needs clean, dry seed" while disabled; recovery: crush fallback selectable.

## Emotional experience and pacing

- **Before:** precision anxiety - everything about this crop is small and exact.
- **During:** careful emergence checks, then bloom and pod watch; level 1 at decisions.
- **After:** relief at a clean lot, wince at a shatter discount.
- **Peak and ending:** perfect emergence from tiny seed is the peak; oilseed ticket is the ending. Remove fiddliness, keep precision.

## Juice and feedback moments

- **Fine seed pours** (level 1): seed counter ticks down 5.5 lb/ac; reduced motion: final number; sound: none.
- **Hives at bloom** (level 2): hive marker settles at edge and pollination band lifts; reduced motion: static marker; sound: soft buzz, opt-in.
- **Shatter warning** (level 2): pods flicker once and card turns amber with harvest action; reduced motion: static amber card; sound: dry rattle, opt-in.

## Open questions

- How can the "no legume credit" rule be taught without a lecture?
- Should crust-breaking be a distinct tool or a replant variant?
- Is the tiny seed rate better understood through the seed tile or the planting animation?
- Can a no-credit predicate be shown honestly before the successor crop is planted?

## Acceptance criteria

- [ ] A student can plant at 5.5 lb/ac, break crust, book hives, harvest and sell without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Seed rate and 0.65 expected stand shown, not row-crop defaults.
- [ ] Legume predecessor grants no credit and card says so.
- [ ] Hives show boost and bloom deadline; crusting/shatter visible before sale discount.
- [ ] Damp lot shows self-heating risk before sale.
- [ ] Seed field bounded to stock, defaults 5.5 lb/ac, labels pounds.
- [ ] Rotation row states "no legume credit" with reason, never silent zero.
- [ ] Crust-break receipt shows recovered stand; shatter/heating estimates labelled and replaced on ticket.
- [ ] At 360 px crust card and sale dialog do not overflow; axe serious/critical clean.

## Core dependencies (out of scope)

- Seed rate, stand fraction, oilseed profile and rotation interval are catalog truth; the UI displays them.
- Pollination sensitivity, crusting and storage-heating models are engine calibration.
- The legume-credit predicate, grade discounts and settlement are engine truth; no phantom credit can be minted client-side.
- A seed-rate input, crust-break tool and explicit no-credit projection must be published; without them the UI cannot teach the crop's precision.
- Year-boundary carry-over depends on engine persistence; unpublishable values stay unavailable.
