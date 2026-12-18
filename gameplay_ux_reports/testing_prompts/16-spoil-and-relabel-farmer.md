# Spoil-and-relabel - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/16-spoil-and-relabel-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported - physics is visible, the sold-price gap is not yet reconciled on one ticket.** The current storage surfaces are strong: `storageLotPassport` reads grade, moisture, temperature, mycotoxin sample status, flower grade and `vaseLifeDaysRemaining` with flags such as "Sample grade suspected; the elevator may dock the lot" (`src/_astro/src/game/lot-quality.ts:378-550`), `mixingWarning` says "Bin mixing dockage X%: combining lots of different quality lowers the grade" (`:264-266`), `gradeRisk` flags hold/reject/sample grades (`:777-780`), and `StorageDesk` renders a lot passport with flag count, sample-grade badge and heating guidance (`src/_astro/src/components/game/storage-desk.tsx:180-215,754,774-892`). `FloristBench` states "Cooling preserves grade - it does not upgrade it" and names the unpubished per-day decay (`florist-bench.tsx:379,440`), and the grain sale wizard shows an estimate ladder and a moisture gate (`grain-sale-wizard.tsx:124-166`). What is missing: no Night spoilage debit line visible while sleeping, no blended-moisture/grade-band preview before combining, no booked-versus-realized two-column ticket that attributes each dollar to grade, moisture and quantity, and no "finding" when a decayed lot sells at booked grade. The loss exists in state; its explanation is still spread across the lot passport and the sale estimate.

## What the prompt asks for

- Wet lots age and lose value on Night even with no sale - the bin card ticks down while you sleep.
- Mixing a sound lot into a wet bin debits the shared lot once, in whole units, and both lot passports show where the value went.
- Unsafe moisture becomes a `sample` grade and a real price haircut, not a disappearing toast.
- Flower grade is fixed at harvest from stand health; a later relabel cannot upgrade it.
- Vase life falls monotonically while flowers sit warm, and every contracted outlet applies the same downgrade.
- The sale ticket explains each dollar of booked-versus-realized gap by grade, moisture and quantity.
- Controls: lot/bunch/slot pickers with names, moisture target in a safe band with fan hours, tonnes stepper bounded by source and free capacity, labelled estimates.
- Warnings before the loss: bin above safe moisture, silo in the warm zone, bunch below three days, outlet refusing sample grade.
- Empty state and an in-dialog receipt recording Night lines and passport changes.
- Accessibility: keyboard bin grid/drying queue/ticket, icon+word+colour grades, units and tabular figures, 360 px stacking, axe-clean.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but split or estimate-only; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot passport: grade, moisture, sample, vase life, history | yes | partial | partial | `lot-quality.ts:378-550`; `storage-desk.tsx:180-215,774-892` |
| Night spoilage debit while idle | partial | no | no | `day-recap-dialog.tsx:26-77` night close aggregate; no wet-holding debit line |
| Mixing debits once with both passports | partial | partial | no | `lot-quality.ts:264-266` warning and `:378-550` passports; no combine preview/receipt |
| Unsafe moisture → sample grade and haircut | partial | partial | no | `lot-quality.ts:182-184,547-548`; `storage-desk.tsx:754` "sample grade?" badge; no sale haircut line |
| Flower grade fixed at harvest, relabel refused | partial | no | no | `florist-bench.tsx:379` "Cooling preserves grade - it does not upgrade it"; no refusal copy |
| Warm hold reduces vase life monotonically | partial | no | no | `florist-bench.tsx:86-88,243-254` days-left badges; `:440` decay rate not published |
| Booked vs realized ticket with attributed gap | partial | no | no | `grain-sale-wizard.tsx:124-166` estimate ladder + gate; `settlement-preview.ts:321-345` itemization; no two-column compare |
| Combine/dry preview: blended moisture and grade band | no | partial | no | `grain-sale-wizard.tsx` sale estimate only; no combine/dry preview surface |
| Warnings before the loss | partial | no | no | `lot-quality.ts:798-826` storageRisk guidance; `storage-desk.tsx:300-318` heating/hold flags |
| Lot/bunch/slot pickers by name | partial | partial | no | `entity-options.ts:335` lot options carry product + lot id; storage rows show ids (`storage-desk.tsx:180-215`) |
| In-dialog receipt with Night lines and passport change | partial | no | no | Generic receipt `action-dialog.tsx:984-1065`; no storage-specific Night lines |
| Empty state | partial | no | no | Storage desk has search and lot lists (`storage-desk.tsx:892`); no "No lots in storage" teaching state |

## Gaps

- **No Night debit line.** `day-recap-dialog.tsx:54-67` prints aggregate finance close and labour penalties; wet holding, mixing share and silo heat have no journal line the player can read while sleeping.
- **No combine/dry deal block.** The prompt's central confirmation - blended moisture, expected grade band, projected spoilage and the exact debit beside the cost - has no surface; `grain-sale-wizard.tsx:124-166` only previews a sale.
- **No booked-versus-realized ticket.** `grain-sale-wizard.tsx:124-166` shows an estimate and says "final grade, dockage and fees settle on the..." (`:161`); `settlement-preview.ts:321-345` can itemize a waterfall but nothing places booked beside realized with a reason tag per row.
- **No decayed-lot finding.** A full-price sale of a decayed lot is not surfaced as a finding in the Integrity desk (`integrity-desk.tsx:1153-1224` pins findings generally, but no storage finding is produced).
- **Flower relabel has no refusal.** `florist-bench.tsx:379` states the rule; there is no dialog that refuses an upgrade with the cut date and stand health that fixed the grade.
- **Vase-life decay rate is explicitly not published.** `florist-bench.tsx:440` says the engine applies cooler decay each night but does not publish a per-day grade-step rate; the card carries the remaining days, which is honest but not the monotonic curve the prompt wants.
- **Ids lead.** `entity-options.ts:335` formats lots as `product (lotId)` and storage rows show ids (`storage-desk.tsx:180-215`); the prompt wants crop, grade and bin as the primary label with ids only in a title.
- **A disabled outlet could hide why.** `action-dialog.tsx:368-371` shows `action.reason`; apply the same pattern to an outlet that refuses sample grade.

## Proposed UX

Reuse the Storage hub, Drying complex, Florist bench and sale wizard; add a compare ticket and Night lines, no new desk.

- **Bin card** with capacity bar, tonnes, moisture and temperature, a spoilage-risk band and the last three Night debits with amounts. `storageRisk` (`lot-quality.ts:798-826`) supplies the guidance text - "Moisture X% is above the Y% safe band" and "Warm, wet grain can heat; dry or aerate now".
- **Silo heat gauge** with a marked warm zone and the number, plus the aeration action that would cool it; keep `storage-desk.tsx:300-318` heating flags as the text twin.
- **Combine/dry preview** above Confirm: blended moisture, expected grade band, sample status, projected spoilage and the exact debit beside the cost, with every projection labelled estimate and the bin's free capacity visible. This is where `mixingWarning` (`lot-quality.ts:264-266`) becomes a decision rather than a note.
- **Flower cooler card** per bunch: cut date, vase life remaining in days and the outlet contract. Add the refusal copy "These flowers were cut outside the window. Their grade is fixed at harvest and cannot be relabeled" with the cut date and stand health (`florist-bench.tsx:379`).
- **Sale ticket compare:** two columns, Booked (labelled estimate) and Realized (settled), with every difference row carrying a reason tag - grade, moisture or quantity truth - and a link to the lot passport. Reuse `settlement-preview.ts:321-345` for line itemization.
- **Storage watch journal:** one line per Night event - wet holding, mixing share, silo heat, warm hold - each with the lot name and amount; feed the day recap (`day-recap-dialog.tsx:143-247`).
- **Finding banner:** if a decayed lot sells at booked grade, pin a static amber "Finding: decay did not reach the price" until acknowledged (`integrity-desk.tsx:1153-1224`), never a reward.
- **Empty state:** "No lots in storage. Harvest or buy a lot to fill a bin." with a link to the harvest card.

Primary flow: notice an amber bin → dry/aerate/combine or cut/sell early with a preview → read Night debits on the card → compare booked to realized at sale → inspect the passport history.

## Data and server needs

- Night debit lines per lot (wet holding, mixing share, silo heat, warm hold) with amount and an integer-safe quantity; `day-recap-dialog.tsx` currently gets an aggregate.
- A combine/dry projection: blended moisture, expected grade band, sample status and the single debit, labelled estimate.
- Booked and realized sale values per lot, with a reason tag on each difference row (grade, moisture, quantity).
- A decayed-lot-at-booked-price finding channel in the Integrity store.
- Flower cut date and stand health on the bunch so the relabel refusal can name its cause; `florist-bench.tsx:379` states the rule without the evidence.
- A per-day vase-life decay curve, or an explicit "not published" - `florist-bench.tsx:440` already does the latter honestly.
- Lot and bunch names for pickers (crop, grade, bin); ids only in titles (`entity-options.ts:335`).
- Redaction: no raw lot id as the primary label, no tool name on the storage or sale surfaces.

## Accessibility

- Keyboard path through the bin grid, drying queue and sale ticket; dialogs trap focus and return it to the lot card on close (`action-dialog.tsx:262-285`).
- Grade bands and risk levels are icon + text + colour; a warm silo is never amber alone (`lot-quality.ts:432-523` gives grade and vase-life text).
- Numbers carry units - percent moisture, tonnes, bushels, degrees, days of vase life - in tabular figures; estimates are visually distinct (`settlement-preview.ts:37-52` marks estimate basis).
- Reduced motion: wilting becomes a numbered vase-life decrement; the gauge jumps to its value. `juice.ts:18-33` gates celebrate effects to Guided milestones only.
- Plain language: "mycotoxin" explained on first use as a mold toxin that can force a sample grade.
- At 360 px the bin card, drying queue and sale-ticket compare stack without horizontal overflow; confirm, cancel and slot controls are 44 px; axe-clean with the combine preview and ticket open.

## Player mental model and learnability

- **Prerequisites:** crops carry moisture, wet grain can rot, flowers are perishable, and a grade is a property of the lot rather than a label.
- **Likely misconception:** the booked grade is the paid grade, or a full bin simply holds whatever you put in it. The passport and ticket exist to show storage changes the lot.
- **First success:** watch a wet lot come back downgraded at sale and read the ticket that explains exactly why.
- **Teaching order:** dry before storing → aerate a warm bin → don't mix wet into dry → sample for mycotoxin → cut inside the window → keep flowers cool → reconcile the ticket.
- **Safe practice:** Practice mode with one bin and a forgiving spoilage rate; selling early is always available, so no lesson depends on a total loss.

## Usability risks

- **Booked value is read as guaranteed** - prevention: booked and realized sit side by side with booked labelled estimate; recovery: the ticket attributes each gap.
- **A good lot is silently blended into a wet one** - prevention: the combine preview shows blended moisture, grade and debit before confirm (`lot-quality.ts:264-266` supplies the warning); recovery: passports keep the mix history.
- **A rot debit looks like a bug** - prevention: the journal names wet holding, silo heat or warm hold with amount and lot; recovery: bin history lists every Night line.
- **Trust risk: a sample-grade substitution is not noticeable** - prevention: the grade chip flips with a reason banner (`lot-quality.ts:182-184,547-548`); recovery: the sample result panel shows what forced it.
- **A missing moisture value reads as dry** - prevention: "not sampled", never `0%` (`lot-quality.ts:94-97` drops nulls); recovery: the sample action sits on the same card.
- **A disabled outlet hides why** - prevention: the row says which grade it rejects and what it would accept; recovery: the filtered list keeps it visible with the reason (`action-dialog.tsx:368-371`).
- **A tonnes value exceeds free capacity** - prevention: bound the stepper to source lot and target free capacity; recovery: the refusal names both bounds.

## Emotional experience and pacing

- **Before:** a hoarder's confidence - the bins are full and the booked number looks good.
- **During:** quiet unease as gauges drift amber and the cooler card counts down; previews make the cost legible before committing.
- **After:** humility at the ticket, then understanding when each line has a cause.
- **Peak and ending:** the peak is the realized grade replacing the booked one; the ending is a storage ledger where every lot is either sold honestly or still accounted for. Remove the feeling of being cheated by invisible decay - every loss must be attributable.

## Juice and feedback moments

- **Silo gauge crosses into the warm zone** (level 1): the needle moves to the marked band with a text label and temperature; reduced motion: static band with number; sound: none.
- **Lot regraded at settlement** (level 2): the grade chip flips from booked to realized with a one-line reason; reduced motion: final chip and reason; sound: one soft low tone, opt-in.
- **Bunch wilts in warm hold** (level 2): petals dim stepwise while the vase-life number decrements; reduced motion: the number alone; sound: none.
- **Held exploit: decayed lot sells at booked grade** (level 3 finding, never a reward): a static banner stays until acknowledged; reduced motion: same banner; sound: none.

## Open questions

- How much spoilage detail belongs on the bin card before it feels like a spreadsheet?
- Should booked value be hidden entirely for perishable lots until an outlet quote is requested?
- How many warm days should a bunch survive before the downgrade is unmistakable rather than gradual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Wet holding charges spoilage on Night even when no sale is attempted.
- [ ] Mixing debits once in integer-safe quantity and both passports show it (`lot-quality.ts:264-266,378-550`).
- [ ] Unsafe moisture produces a `sample` grade and a price haircut, not just a notice.
- [ ] Flower grade is fixed at harvest and a later relabel cannot upgrade it (`florist-bench.tsx:379`).
- [ ] Warm hold reduces vase life monotonically and downgrades at every contracted outlet.
- [ ] The booked-versus-realized gap is explained by grade, moisture and quantity on the ticket.
- [ ] A full-price sale of a decayed lot is surfaced as a finding, never celebrated.
- [ ] No raw tool name or JSON appears; lots are named by crop, grade and bin, ids only in titles.
- [ ] Moisture, tonnes, temperature and vase life carry units and bounds; unsampled reads "not sampled", never zero.
- [ ] Combine and dry previews show blended result, expected grade and debit before confirmation.
- [ ] At 360 px the sale-ticket compare has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- Storage physics - wet-holding clocks, bin mixing share and silo heating - are engine authority and run on Night ticks; the UI displays debits.
- Mycotoxin risk and effective grade are engine calculations; the UI never re-derives a grade (`lot-quality.ts:378-550` reads state only).
- Flower harvest grade, postharvest decay and outlet grade gates are engine state and routing (`florist-bench.tsx:379,440`).
- Settlement price and NAV effect are engine authority (`settlement-preview.ts:321-345` itemizes only what is published).
- Night debit lines, a booked/realized compare payload and the decayed-lot finding are server needs; without them the ticket and journal lines cannot be built as UI-only changes.
