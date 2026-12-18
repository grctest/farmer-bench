# Fusarium head blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-05-fusarium-head-blight.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The profile is exact - $24/acre, 60% efficacy, 30% maximum loss, 15 wetness hours, a 400-degree-day band and `flowering` as the only susceptible stage (`src/farmbench/engine/pests.ts:413-425`) - and the Crop protection drawer states `vulnerable now / outside the vulnerable stage` (`src/_astro/src/components/game/pest-desk.tsx:1544-1556`). A mycotoxin index is already projected on lot quality with a numeric value and a danger/warning tone at 50 (`src/_astro/src/game/lot-quality.ts:151-156`, `:316-321`), and a glossary entry exists (`src/_astro/src/game/glossary.ts:159-160`). What is missing is the decision frame: no **flowering window strip** with days to flowering and a late zone, no named mycotoxin bands with buyer acceptance rules, no grain inspector action, and no receipt that leads with the window verdict.

## What the prompt asks for

- Make the flowering window the centre of the decision: treat in time or lose up to 30% of value.
- Show that wet, warm weather at flowering drives infection pressure.
- Make the consequence visible in both grain grade and a mycotoxin risk readout, because a buyer can reject or heavily discount the load.
- Respect PHI and the label window; a late spray must be honestly shown as late.
- Let resistance accumulate.
- Keep the 400 degree-day band advisory.
- Guided Farm: wheat/barley chip, flowering-window banner, Inbox alert, plan-queue spray, mycotoxin harvest dock card and journal.
- Manual: More Tools -> Crop protection, scout form, fungicide work order, grain quality inspector, encyclopedia and history.
- AI cockpit: flowering timeline, wetness forecast, pressure curve, treatment trace, mycotoxin index and grade attribution.
- Buyer outlets are labelled pickers; the mycotoxin index is read-only and never typed.
- Flowering spray receipt ends in-dialog with the window verdict and mycotoxin implication, then `$24 x acres` and resistance.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is generic or lacks the decision frame; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wheat/barley chip for head blight | partial | partial | no | Live observation on field card (`field-stand-card.tsx:181-194`, `:383-391`) |
| Flowering-window strip with late zone | no | no | no | Susceptible stage is `flowering` and `stageSusceptible` is projected (`pest-desk.tsx:1544-1556`); no days-to-flowering strip |
| Wetness at flowering (15 h) | partial | partial | no | Threshold printed as advisory text (`pest-desk.tsx:1561-1563`) |
| `$24/acre`, 60%, 30% max loss | yes | partial | no | Compare cost/efficacy and honesty line (`pest-plan.ts:1387-1449`; `pest-desk.tsx:1345-1360`) |
| 400-degree-day advisory | partial | partial | no | Accrued share text (`pest-desk.tsx:1557-1560`) |
| Mycotoxin risk readout | partial | partial | no | Index with tone at 50 (`lot-quality.ts:151-156`, `:316-321`) and glossary term (`glossary.ts:159-160`); no Low/Watch/Elevated/High bands |
| Buyer acceptance rules | partial | partial | no | Buyer comparison table exists (`lot-quality.ts:345`); no mycotoxin rejection rule |
| Grain inspector action | partial | partial | no | Catalog has quality-test actions (`action-catalog.ts:918`); no head-blight-specific inspector card |
| Late-spray honesty | no | no | no | No window verdict projection; generic receipt (`action-dialog.tsx:1043-1094`) |
| Resistance + mode history | partial | partial | no | Persisted factor and history (`pest-desk.tsx:1606-1637`, `:1766-1837`) |
| Grade loss to sale | partial | yes | partial | Grade discount and buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Focus trap / PHI block recovery | partial | partial | no | Action dialog traps focus and returns (`action-dialog.tsx:264`, `:284`); no PHI-specific error placement |
| AI flowering decision trace | no | no | partial | Tool/domain groups only (`decision-trace.ts:175-246`) |

## Gaps

- **No flowering timeline.** The engine treats `flowering` as the only susceptible stage (`pests.ts:424`), but the UI only says whether the current stage is vulnerable (`pest-desk.tsx:1544-1556`); there is no `pre-flower / flowering / past` strip with days and a red late zone.
- **Mycotoxin is a number, not a rule.** `lot-quality.ts` prints the index with a tone threshold (`lot-quality.ts:151-156`) but no named bands, no `Buyers may discount or reject at High` sentence and no per-outlet acceptance rule.
- **No grain inspector card.** A generic quality action exists (`action-catalog.ts:918`), but no field/lot inspector with grade, test weight, moisture and mycotoxin band beside each buyer rule.
- **Late application has no outcome.** No `Applied after flowering - protection is much lower` projection; receipts carry settlement lines only (`settlement-preview.ts:37-49`, `:63-65`).
- **Degree days are a share.** `400 · X% accrued` advisory text with no band or maturity (`pest-desk.tsx:1557-1560`).
- **Resistance has no preview.** Persisted factor only (`pest-desk.tsx:1606-1637`).
- **Trust risk: missing test weight.** Lot quality treats absent values defensively in places, but there is no explicit `not reported` label for test weight on the inspector.
- **Alert copy leaks tool names.** Generic alert rows render `Open {enablingTool}` (`game-ui.tsx:103-113`).

## Proposed UX

- **Flowering window strip:** `pre-flower / flowering / past` with days and a forecast overlay; the safe spray window is green and the late zone red, named `past flowering - late` for screen readers.
- **Inbox alert + plan-queue chore:** `Flowering in 3 days - humid forecast` and `Spray at flowering`, opening the drawer rather than a blank form.
- **Pressure gauge:** threshold notch plus an advisory ghost; wetness at flowering and the 400 degree-day band shown as labelled estimates, never dollars.
- **Mycotoxin risk card:** a 0-100 index with bands `Low / Watch / Elevated / High` and the sentence `Buyers may discount or reject at High`; the band always carries its word and number.
- **Treatment compare:** Spray `$24/acre, 60%, resistance +`; Rotate; Wait (risk of 30% loss); the flowering state sits beside Review before commitment.
- **Grain inspector:** grade, test weight, moisture, mycotoxin band and each buyer's acceptance rule; `hold and inspect` offered beside `sell`.
- **Primary flow:** flowering banner -> chip -> drawer -> Compare -> curated form with acres (1..field, default all) and buyer/mode pickers -> Review showing `Spray 30 acres - $720 - flowering in 2 days, PHI 21` -> receipt leading with `Window met - head protected; mycotoxin risk Elevated -> Watch`, then cost and resistance -> harvest -> buyer acceptance check at sale.
- **Failure copy:** past flowering, no cash, PHI, late application, high mycotoxin rejection, duplicate - each specific and non-destructive.

## Data and server needs

- Publish days to flowering and a window state (pre/flowing/past), derived from the stage ladder and field observation; only `stageSusceptible` exists today (`pest-plan.ts:1331-1335`).
- Publish named mycotoxin bands and per-buyer acceptance rules; the index exists (`lot-quality.ts:151-156`) but the rules do not.
- Publish a grain-inspection result with grade, test weight, moisture and mycotoxin band; missing values must read `not reported`, not zero.
- Publish accrued degree days, the 400 threshold and a maturity day (`pests.ts:850`).
- Publish the economic threshold and crop value (`pests.ts:1055-1117`), and a resistance preview.
- Carry the window verdict into receipt details so it can be restated; receipts currently read settlement keys only (`settlement-preview.ts:63-65`).
- Redaction: never show a buyer id or tool name where an outlet name works; use `toolLabel` for alerts (`tool-labels.ts:60-64`).

## Accessibility

- Keyboard path with focus management in the window strip; action dialog focus trap and return (`action-dialog.tsx:264`, `:284`).
- Window status uses icon + word + colour; the late zone's accessible name is `past flowering - late`.
- Units: `$`, acres, `bu`, `%`, days and a mycotoxin index with words; reduced motion (`global.css:216-233`) keeps band changes static.
- Chart tables for screen readers; the mycotoxin band is announced textually.
- At 360 px the flowering strip, mycotoxin card and compare stack without horizontal overflow; 44 px targets on flowering days and spray controls; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student knows wheat heads at flowering and can read a forecast strip.
- **Likely misconception:** there is always time to spray. The late zone and the late-spray outcome make timing legible.
- **First success:** catch the flowering banner, spray inside the window and see the window-met result.
- **Teaching order:** flowering timing -> wetness at flowering -> gauge -> cost and PHI -> mycotoxin and buyer rules.
- **Safe practice:** a late application is reported honestly and the grain inspector lets the player inspect before selling.

## Usability risks

- **Missing the flowering window** - prevention: Inbox alert and plan-queue spray with days to flowering; recovery: a late spray explains reduced protection and the next step is harvest and sort.
- **Treating mycotoxin risk as cosmetic** - prevention: card says buyers may discount or reject at High; recovery: inspector lists each buyer rule before sale.
- **Selling a high-risk lot without knowing** - prevention: lot card shows the band; recovery: hold and inspect beside sell.
- **Assuming the advisory band is a loss figure** - prevention: ghost tagged advisory; recovery: only grade and dockage show money.
- **A High band carried by colour alone** - prevention: word and number always accompany the band; recovery: inspector explains the dock.
- **Trust risk: a missing test weight read as zero** - prevention: `not reported`; recovery: inspect before sale.

## Emotional experience and pacing

- **Before:** urgency - heading wheat, humid forecast, a narrow window.
- **During:** timing pressure - spray now or accept the risk.
- **After:** relief if protected; a fair, explained dock if not.
- **Peak and ending:** the flowering spray decision is the peak; the buyer acceptance check at sale is the ending.
- **Feeling to remove:** the ambiguity of "did I make the window?".

## Juice and feedback moments

- **Flowering banner** (level 1): strip highlights flowering days with text and forecast overlay; reduced motion: static highlight; sound: none.
- **Spray at flowering** (level 2): ledger line and journal with window-met badge; reduced motion: instant; sound: mist, opt-in.
- **Mycotoxin band change** (level 1): index moves bands with a sentence, warm not alarm colours; reduced motion: static band; sound: none.
- **Buyer rejection** (level 2): ticket explains refusal and offers hold or lower outlet; reduced motion: static; sound: none.

## Open questions

- Do students understand mycotoxin as a buyer rule rather than a yield problem?
- Is one flowering window per season enough tension, or should weather shift it?
- Should blending be offered at all if buyer rules vary?

## Acceptance criteria

- [ ] A student can time a spray to flowering and understand why timing matters.
- [ ] The preview shows `$24/acre`, PHI, window and resistance.
- [ ] A late or missed spray has an honest, visible consequence.
- [ ] Head blight changes grain grade and mycotoxin risk, not just a note.
- [ ] Buyer rules are consistent at every outlet and explained in plain language.
- [ ] The advisory band is never money; resistance is visible.
- [ ] A High-mycotoxin lot cannot be sold without the buyer rule shown; missing test weight reads `not reported`.
- [ ] Acres bounded/defaulted; `$/acre`, `$`, days and `%` carry units.
- [ ] Flowering days, PHI and cost are visible together on Review and repeated in the receipt.
- [ ] No tool name, JSON or raw index appears on player surfaces.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the late-spray message.

## Core dependencies (out of scope)

- Pressure math, flowering-stage gating, the 400-degree-day band (advisory-only), threshold formula and resistance constants are engine-owned (`src/farmbench/engine/pests.ts`).
- The mycotoxin risk index model and how grade/dockage settle at each sale outlet are engine policy; the UI displays settled values only.
- A flowering-window state and buyer acceptance rules require projection work; this report does not invent a dock.
