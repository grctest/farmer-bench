# Baler + hay equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-20-baler-hay-equipment.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - windrow moisture, the safe band, rain damage, combustion risk and lot quality are all real engine state, and the Equipment and Storage desks show baled lots with moisture, quality and risk badges, but the moisture decision happens blind: the rich `manage_forage status` readout has no UI, there is no moisture gauge before baling, no combustion alert with recovery actions, no honest contractor compare, and no bale log.

## What the prompt asks for

- Moisture as the star: cut at 20-30%, bale at 15-18%, with a clear danger zone above.
- Spontaneous combustion as an understandable, preventable Night risk with a visible consequence and recovery actions.
- The contractor alternative as an honest economic comparison, not a hidden default.
- Bale quality, storage capacity and feed value visible downstream.
- Wear, service, breakdown, repair and lay-up on one baler asset page.
- Every bale job traceable by field, moisture and lot quality.
- Guided Farm: a "Hay is ready?" card with a moisture gauge and bale-now/wait verdict, a Baling Planner, a combustion alert, a contractor compare and a bale-lot quality card.
- Manual: `bale_straw`/`bale_forage` forms, a moisture test action, a storage panel, repair and lay-up.
- AI cockpit: a baling job view with moisture at decision time, forecast, bales made, lot quality and combustion outcome - ideal for comparing a cautious model to an eager one.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| "Hay is ready?" card with moisture gauge | no | no | no | Windrow moisture is engine state (`forage.ts:580-596`) and `manage_forage status` returns it with band reason and cure advice (`registry-work-order-forage.ts:273-305`); no frontend renders it |
| Baling Planner with verdict and forecast | partial | partial | partial | `manage_forage` appears only as a generic specialist form (operation, field, lot, head-days) via the specialist branch of `action-catalog.ts:1250-1266`; no gauge, band or forecast |
| Moisture test action | no | partial | partial | `manage_forage action=test` exists (`registry-work-order-forage.ts:225-235`); the form offers it as a raw operation value with no explanation |
| Safe band and harvest range explained | partial | partial | partial | Forage guidance in the Storage desk explains the 18% safe band per lot (`lot-quality.ts:481,757-796`; `storage-desk.tsx:164-227`); the 20-30% cut range is never shown |
| Bale preview: bales, acres, diesel, cost, quality, risk badge | no | partial | partial | Generic preview panel (`action-dialog.tsx:249-357`); combustion risk is stamped at settlement (`forage.ts:1025-1038`) and never previewed |
| Bale lot card with grade, feed value, storage, actions | partial | partial | partial | Forage lots list id, crop, kg, moisture, Q, risk badges and value (`equipment-desk.tsx:1488-1524`; `protocol.ts:1138-1152`); no sell/feed/discard actions on the row |
| Combustion alert with open/move/discard actions | partial | partial | partial | Night draw and notices are engine-side (`forage.ts:731-800,1628-1635`); the UI shows a `heating` flag in Storage (`storage-desk.tsx:349-353`) and risk badges in Equipment (`equipment-desk.tsx:1509-1513`); no action set |
| Honest contractor compare | partial | partial | partial | Baling appears as a contractor service (`contractor-desk.tsx:44`) and `hire_contractor` maps baling to `bale_straw` (`hire-contractor.ts:781`), but baling is recorded-only; the alert says curing risk stays with the player (`observe-alerts.ts:2724`) - the compare cannot show what is actually avoided |
| Storage capacity blocks the job with a next step | partial | partial | partial | Engine returns `STORAGE_FULL` with available kg and next storage or sell action (`forage.ts:1000-1020`); the UI shows capacity per structure (`storage-desk.tsx`) but no pre-job check |
| Baler asset page with calibration | partial | partial | partial | Machine dossier (`equipment-desk.tsx:758-1074`); `baler` is a calibration kind (`calibration.ts:52-65`) with a 365-day interval (`calibration.ts:84-98`) |
| Bale log per field and lot | no | partial | partial | Field history seasons only (`protocol.ts:1062-1080`); journal capped at 100 (`language.ts:78,141`) |
| AI baling decision auditable | no | partial | partial | `manage_forage` is not grouped in the decision trace (`decision-trace.ts` domain map); the transcript lists raw calls (`RunDetail.tsx:553`) |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The central number is invisible before the decision. Windrow moisture cures day by day and rises with rain (`forage.ts:580-596`), and the safe band is catalog-derived (`forage.ts:80-106`), but the only moisture the player ever sees is on a lot after baling (`equipment-desk.tsx:1505`). The `manage_forage status` payload already carries `moisturePct`, `safeMoistureBandPct`, `cutMoistureBandPct`, `moistureBandReason`, `cureAdvice` and the cut window (`registry-work-order-forage.ts:273-330`) and is never rendered.
- The "test moisture" verb is buried as a raw operation value in a generic form; a student has no reason to type `test` and no reading appears as a gauge.
- Wet baling is an invisible choice. Combustion risk is computed from the moisture above the safe ceiling (`forage.ts:1025-1038`) and only surfaces after the fact as a badge; the pre-confirm line `Baling at 24% - expected quality drop and combustion risk` does not exist.
- The Night consequence has no recovery UI. The draw can burn up to 20% of a lot (`forage.ts:154`, `FORAGE_COMBUSTION_MAX_LOSS_SHARE`) and leaves a notice (`forage.ts:1628-1635`), but the player sees a `heating` flag and can do nothing from it - no open, move or discard.
- The contractor compare is not honest because the contractor does not cure or bale the windrow; it books crew-days and cost only (`hire-contractor.ts:199,781`; `observe-alerts.ts:2724`). The UI cannot claim `you avoid the hours and wear` without also saying `the curing risk stays with you`.
- Rain damage is quiet: a rained-on windrow loses 6 quality points per hit and gains 9 moisture points (`forage.ts:580-590`), with a mustiness grade cap at baling (`forage.ts:1035-1046`), and the player is told nothing before the lot is graded.
- Storage full is only discovered at settlement (`forage.ts:1000-1020`); no card warns before the job and no row offers `Clear storage`.
- There is no bale log, no lot actions, and the baler asset page has no calibration consequence (the `baler` kind exists, but no density/pickup effect is explained).

## Proposed UX

- **Hay is ready? card** on a field with a curing windrow: a moisture gauge with three labelled bands (`too wet to bale`, `safe 15-18%`, `still curing 18-20%+`), a verdict (`Bale now: safe` / `Wait: too wet` / `Rained on: quality dropping`), a two-day forecast strip, and `Test moisture` / `Bale` / `Call contractor`.
- **Baling Planner**, three steps:
  1. **Windrow** - picker rows with crop, moisture, rain hits, quality, and the cut window.
  2. **Setup** - operation (forage or straw), bale size/density only if the engine models them, storage destination with free capacity, machine and operator.
  3. **Review** - bales estimate, acres, hours, diesel, cost, expected quality grade, a combustion-risk badge for wet windrows, and the storage check.
- **Moisture gauge**: a needle with labeled bands, a plain verdict, and the note `lower is drier`; after a test, the reading is stamped with the day and the source.
- **Wet-baling confirm line** when above the band: `Baling at 24% - expected quality drop and combustion risk`, with `Wait for it to cure` as the primary and `Bale anyway` as the secondary.
- **Combustion alert card** on the lot: `Lot F-2026-03 is heating - 41 °C. Open the stack or move it before it smoulders.` with `Open stack`, `Move to ventilated storage` and `Discard`, each showing its cost. It persists until resolved.
- **Bale lot card** with bales, average moisture, grade, feed value, storage, combustion badge, and `Sell`, `Feed` or `Discard` actions that open the right form with the lot prefilled.
- **Contractor compare**: own cost (diesel, hours, wear) against the contractor fee, plus a plain caveat row `Curing and moisture risk stay with you` and a recommendation that explains itself.
- **Storage capacity strip** before the job: free kg per structure, with `Clear storage` or `Sell bales` when full.
- **Baler asset page**: condition ring, hours, service marker, calibration chip with the density/pickup consequence, attached tractor, repair quote and lay-up in one card.
- **Bale log** per field and lot: day, moisture, rain hits, bales, grade, storage, combustion outcome, and the sale or feed that followed.
- **AI cockpit baling row**: moisture at decision time, forecast, bales, grade, combustion outcome and the resulting lot, so a cautious model and an eager one are directly comparable.

## Data and server needs

- Project the `manage_forage status` payload into a typed client view: windrows with moisture, safe/cut bands, band reason, cure advice, rain hits, quality, and lots with combustion risk and tested RFV (`registry-work-order-forage.ts:273-330`).
- Add a baling dry-run with named lines: `bales`, `acres`, `hours`, `dieselL`, `costCents`, `expectedGrade`, `combustionRiskPct`, `storageFreeKg`.
- Project the Night combustion risk and notices into the lot view with an action set (`open`, `move`, `discard`) and their costs; the draw already exists (`forage.ts:731-800`).
- Show the contractor's real scope: `recorded-only` baling, fee, crew-days, and the risk that stays with the player (`hire-contractor.ts:199`; `observe-alerts.ts:2724`).
- Reuse the moisture/gauge guidance already in `lot-quality.ts:757-796` for the lot card rather than a second copy.
- Persist a bale log or extend field history (`protocol.ts:1062-1080`).
- Add `manage_forage` and baling operations to the decision-trace domain map (`decision-trace.ts`).

## Accessibility

- The moisture test and bale actions are reachable in order; the gauge has a text verdict and pattern bands, not red/green alone.
- Combustion alerts are not color-only and persist until resolved; the alert text includes temperature and the action cost.
- Units are shown (`%`, `bales`, `ac`, `h`, `L`, `hp`, `m`) and moisture is explained (`lower is drier`).
- Storage lots are a table with sortable columns and real headers.
- Reduced motion removes windrow and gauge animation while keeping the settled needle and numbers; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows hay is cut, dried and baled, and that bales store feed for the herd.
- **Likely misconception:** dry-looking hay is safe to bale. The gauge must separate the 15-18% safe band from the 18-20% curing zone, and the card must say wet bales can heat and burn at Night.
- **First success:** test moisture, bale inside the safe band, and see the bale lot card with a grade.
- **Teaching order:** moisture testing, the safe band, bale-now vs wait, storage capacity, combustion risk, then contractor compare.
- **Safe practice:** the guided first job uses a safe window, and a rained-on windrow warns rather than silently losing quality.

## Usability risks

- **Baling above the safe band** - prevention: the preview shows the quality drop and combustion risk before confirm; recovery: the lot carries the badge and the alert offers open/move/discard with costs.
- **Missing that storage is full** - prevention: the capacity strip shows free kg before the job; recovery: the job queues with `Clear storage` or `Sell bales`.
- **Ignoring a rained-on windrow** - prevention: the quality haircut is shown with `wait or bale at a loss`; recovery: the player chooses and the log records it.
- **Assuming the contractor fee is pure loss** - prevention: the compare shows hours and wear avoided beside the fee, and the risk that stays; recovery: the recommendation explains itself.
- **Trusting the lot quality badge as a guarantee** - prevention: quality is labelled as a settled lot value, not a future feed value; recovery: the feed outcome is recorded after use.

## Emotional experience and pacing

- **Before:** weather tension - the windrow is dry but the sky is deciding.
- **During:** race-like focus testing, deciding and baling.
- **After:** satisfaction of bales in the barn, or a sharp lesson if a wet lot heats.
- **Peak and ending:** the bale lot grade settling is the peak; the Night combustion check is the ending. Remove the smugness of baling wet by making the risk line unmissable.

## Juice and feedback moments

- **Moisture test** (level 1): the needle settles in its labeled band with a plain verdict; reduced motion: numeric verdict; sound: none.
- **Baling pass** (level 2): bales drop behind the baler and the storage count rises; reduced motion: counter update; sound: baler thump, opt-in.
- **Combustion alert** (level 1): the alert card enters with the lot temperature and actions; reduced motion: same; sound: none.
- **Bale lot graded** (level 2): the grade stamps onto the lot card; reduced motion: instant; sound: stamp, opt-in.

## Open questions

- Do students understand the difference between the harvest range (20-30%) and the bale band (15-18%)?
- Is the Night combustion consequence dramatic enough to teach without being punishing?
- When is hiring the contractor actually the better deal, and does a recorded-only service make the compare misleading?

## Acceptance criteria

- [ ] A student can bale a field and understand the moisture verdict without reading JSON or a tool name.
- [ ] The safe band (15-18%) and the harvest range (20-30%) are explained in the UI.
- [ ] Baling above the safe band previews a quality drop and a combustion risk.
- [ ] A wet lot produces a visible Night consequence with recovery actions.
- [ ] The contractor alternative shows its fee and the costs it avoids - and the ones it does not.
- [ ] Bales, quality, storage and cash each change exactly once.
- [ ] Full storage blocks the job with a clear next step.
- [ ] The bale log is inspectable per field and lot.

## Core dependencies (out of scope)

- The exact moisture-to-quality, combustion probability, feed value and contractor pricing math are engine-owned.
- Working width, tractor requirement and bale sizes come from the catalog/engine (75 hp, 1.5 m).
- A baler calibration control should exist only if the engine consumes it; if calibration has no settlement consumer, show moisture and density as read-only feedback.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - The central number is invisible before the decision. Windrow moisture cures day by day and rises with rain (`forage.ts:580-596`), and the safe band is catalog-derived (`forage.ts:80-106`), but the only moisture the player ever sees is on a lot after baling (`equipment-desk.tsx:1505`). The `manage_forage status` payload already carries `moisturePct`, `safeMoistureBandPct`, `cutMoistureBandPct`, `moistureBandReason`, `cureAdvice` and the cut window (`registry-work-order-forage.ts:273-330`) and is never rendered. - still open
  - The "test moisture" verb is buried as a raw operation value in a generic form; a student has no reason to type `test` and no reading appears as a gauge. - still open
  - Wet baling is an invisible choice. Combustion risk is computed from the moisture above the safe ceiling (`forage.ts:1025-1038`) and only surfaces after the fact as a badge; the pre-confirm line `Baling at 24% - expected quality drop and combustion risk` does not exist. - still open
  - The Night consequence has no recovery UI. The draw can burn up to 20% of a lot (`forage.ts:154`, `FORAGE_COMBUSTION_MAX_LOSS_SHARE`) and leaves a notice (`forage.ts:1628-1635`), but the player sees a `heating` flag and can do nothing from it - no open, move or discard. - still open
  - The contractor compare is not honest because the contractor does not cure or bale the windrow; it books crew-days and cost only (`hire-contractor.ts:199,781`; `observe-alerts.ts:2724`). The UI cannot claim `you avoid the hours and wear` without also saying `the curing risk stays with you`. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - Rain damage is quiet: a rained-on windrow loses 6 quality points per hit and gains 9 moisture points (`forage.ts:580-590`), with a mustiness grade cap at baling (`forage.ts:1035-1046`), and the player is told nothing before the lot is graded. - still open
  - Storage full is only discovered at settlement (`forage.ts:1000-1020`); no card warns before the job and no row offers `Clear storage`. - still open
  - There is no bale log, no lot actions, and the baler asset page has no calibration consequence (the `baler` kind exists, but no density/pickup effect is explained). - _likely addressed - verify_ (wave: "calibration state")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
