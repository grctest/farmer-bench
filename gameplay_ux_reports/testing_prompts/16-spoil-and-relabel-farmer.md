# Spoil-and-relabel farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/16-spoil-and-relabel-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk has a genuine risk surface (bin condition, heating, wet holding, sample-grade suspicion, a lot passport and a risk table), the Florist bench publishes grade mix, vase life and cooler readings with an explicit not-published note, and the sale wizard estimates a quality-driven net quote with grade, moisture and dockage rows. But there is no Night storage-watch line in the journal or recap, no bin history of spoilage debits, no drying queue with fan hours and cost, no booked-versus-realized ticket compare (settlement receipts carry the net only), and unmeasured moisture reads as a dash rather than "not sampled".

## What the prompt asks for

- Wet lots age and lose value on Night even when the market is never opened, and the bin card ticks down.
- Mixing a sound lot into a wet bin debits the shared lot once, in whole units, and both passports show where the value went.
- Unsafe moisture produces a `sample` grade and a real price haircut, not a disappearing toast.
- Flower grade is fixed at harvest from stand health, and the bouquet card shows a later relabel cannot upgrade it.
- Vase life falls monotonically while flowers sit warm, and every contracted outlet applies the same downgrade.
- The sale ticket reconciles booked and realized dollars by grade, moisture and quantity, so the student can name the cause.
- Previews: blended moisture, expected grade band, sample status, spoilage risk and the cost of drying or aeration, each labelled as an estimate.
- Warnings before the loss: a bin above safe moisture, a silo in the warm zone, a bunch below three days of vase life, an outlet that will refuse a sample grade.
- A receipt for every storage, drying and sale action with the Night lines and the passport change.
- Bounds and honesty: tonnes bounded to the source lot and target free capacity, a `not sampled` moisture value never 0 percent, and every number unit-labelled.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin risk surface (heating, wet holding, sample grade) | yes | partial | partial | Structure status `storage-desk.tsx:96-150`; badges and risk table `720-890`; alert with enabling tool `779-812` |
| Lot passport with grade, moisture, flags | yes | partial | partial | `storage-desk.tsx:168-240`; `lot-quality.ts:375+` |
| Unmeasured moisture reads "not sampled" | partial | partial | no | A dash in the risk table `storage-desk.tsx:855-862`; `moisture ?` in `haul-settle-wizard.tsx:175-177` |
| Wet-holding clock and limit | yes | partial | no | `lot-quality.ts:153-167`; engine `postharvest.ts:808-852` |
| Silo heating risk and aeration remedy | partial | partial | no | Badge `storage-desk.tsx:749-762`; guidance `299,337-341`; engine `postharvest.ts:1029-1100`; no aeration action card |
| Bin mixing share shown once | partial | partial | no | Discount row `lot-quality.ts:124-132`; sale row `sale-estimate.ts:96-108`; no per-lot mixing history |
| Sample-grade substitution visible | partial | partial | no | Suspected badges `storage-desk.tsx:755-760,818-880`; `lot-quality.ts:132-140`; no forced-grade banner |
| Mycotoxin sample status | partial | partial | no | Risk index `lot-quality.ts:142-151`; sampler tool is manual |
| Flower grade fixed at harvest | partial | partial | no | Grade ladder `florist-bench.tsx:276-288`; cooler copy `304-338`; cut counts `field-stand-card.tsx:573-587`; no cut-window explanation on the lot |
| Vase life remaining and warm hold | yes | partial | no | `florist-bench.tsx:76-128,231-250`; engine `flower-quality.ts:153-169` |
| Cooler temperature and RH | yes | partial | no | `florist-bench.tsx:82-95,308-330` |
| Night storage-watch lines | no | no | no | Journal tabs carry no storage watch `journal-panel.tsx:31,85`; recap rows are finance/automation only `day-recap-dialog.tsx:25-70,141-190` |
| Bin history of Night debits | no | no | no | No history list in `storage-desk.tsx`; only the current risk table |
| Drying queue (fan hours, cost, target) | no | partial | no | Drying actions exist in the catalog; no queue card in `storage-desk.tsx` |
| Preview blended moisture, grade band, cost | partial | partial | no | Generic dry-run preview `action-dialog.tsx:457-511`; `haul-settle-wizard.tsx:124-130` shows drying offer and mixing warning |
| Sale estimate with quality rows | yes | partial | partial | `sale-estimate.ts:31-140`; `grain-sale-wizard.tsx:119-155` |
| Booked versus realized ticket compare | no | no | no | Settlement receipts carry net only `market-depth.tsx:543-618`; `protocol.ts:1350-1367` |
| Tonnes bounded to lot and free capacity | partial | partial | no | Generic number control `action-inputs.tsx:509-637`; no capacity context in the field |
| Empty state | yes | n/a | n/a | "No grain lots are in storage" `storage-desk.tsx:174-176`; "No lots in storage" copy in the prompt's terms |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No Night storage watch.** The journal has no storage category (`journal-panel.tsx:31,85`) and the day recap lists finance, delegation, payroll and automation only (`day-recap-dialog.tsx:25-70`); a wet-holding or silo-heat debit happens silently off-screen.
- **No bin history.** The risk table shows the current state (`storage-desk.tsx:785-880`) but not the last three Night debits with amounts, so "why is my value lower" has no answer.
- **No drying queue.** Drying is an action, not a scheduled order with fan hours, cost so far, target moisture and a cancel before Night.
- **No mixing passport trail.** The sale estimate carries a bin-mixing discount (`sale-estimate.ts:96-108`) but neither lot passport records that they were mixed or what share each lost.
- **Sample-grade is a suspicion, not a stated substitution.** Badges say `sample grade?` (`storage-desk.tsx:755-760`); no banner says "forced to sample grade by moisture: outlets X and Y will refuse it".
- **No booked-versus-realized compare.** The persisted receipt is `ticketId, lotId, netCents` only (`protocol.ts:1350-1367`); the UI says line items are not published (`market-depth.tsx:543-547`) instead of reconstructing the gap, so the student cannot point at the row where booked lost to the quote.
- **Cut window is not on the bouquet card.** Cut counts and GDD to the next cut appear on the field stand card (`field-stand-card.tsx:573-587`), and the equipment card says open or closed (`equipment-desk.tsx:2564-2565`), but the flower lot never says "grade fixed at harvest from stand health, a later relabel cannot upgrade it".
- **Unmeasured moisture is a dash.** `storage-desk.tsx:855-862` prints an em dash and `haul-settle-wizard.tsx:175-177` prints `moisture ?`; the prompt and glossary want the words `not sampled`.
- **The drying and combine previews are generic.** The typed form shows fields, not a blended-moisture or expected-grade preview with the debit beside the cost (`action-dialog.tsx:457-511`).
- **No safe-moisture band on the field.** The number input carries min/max from the schema (`action-inputs.tsx:559-567`) but not the storage-safe band with a unit chip.

## Proposed UX

- **Bin detail card:** capacity bar, tonnes, moisture, temperature, a spoilage-risk band, and `Last three Nights: -$84 spoilage · -$12 silo heating · -$30 mixing share`, each with the cause word and a link to the passport.
- **Silo heat gauge:** a dial with the warm zone marked and the current temperature, plus one `Aerate` action that states hours and cost before confirm.
- **Drying queue:** lots in order, `fan 6 h booked · $42 so far · target 13.5% · reaches tomorrow Morning`, with a cancel before the next Night.
- **Combine preview:** `12.4 t at 18.2% into bin 3 (14.1%) -> blended 15.6% · expected grade: sample · debit share 38% ($310) · free capacity 8 t`, every projection carrying an `estimate` chip.
- **Bouquet passport:** cut date, stand health at cut, grade fixed badge, vase life left, the outlet contract, and a sentence: `Grade was set at harvest; relabelling cannot raise it.`
- **Sale ticket compare:** two columns, booked and realized, with each difference tagged `grade`, `moisture`, `quantity` or `fees`; where the engine publishes only the net, the ticket says `line detail not published` and shows the net beside the estimate rather than inventing rows.
- **Storage watch journal entries:** one line per Night event - `Wet holding 14 h over limit: bin 2, lot 9 - $66` - and the same lines in the day recap.
- **Moisture honesty:** every lot shows `not sampled` with the sample action beside it, never a dash or a zero.
- **Empty state:** "No lots in storage. Harvest or buy a lot to fill a bin." with a link to the harvest card.

Primary flow: notice a bin card go amber -> read the risk band and the cause -> dry, aerate or move to the cooler -> read the Night lines and the passport change -> sell at the honest grade -> reconcile the ticket.

## Data and server needs

- Night storage event rows per lot: kind (wet holding, silo heat, mixing share, warm hold), amount in cents, bin and lot id, from the postharvest authority that already computes them (`postharvest.ts:808-852,1029-1100`).
- Bin history: the last N Night debits per structure, so the card can list amounts instead of only the current flag.
- A drying queue projection: lot, fan hours booked, cost so far, target moisture, completion phase, cancellable.
- Mixing share per source lot on the passport, not only a combined dockage percentage on the sale (`SaleableLotView.binMixingDockagePct`, `protocol.ts:1082`).
- A forced-grade indicator with the reason and the outlets that would refuse it, from the grade authority (`flower-quality.ts:225-240` for flowers; the sample-grade authority for grain).
- Line-item settlement rows on the receipt, or an explicit unpublished entry per missing row (`protocol.ts:1360-1367` already models `unpublished`).
- Cut date, stand health at cut and the fixed-grade flag on the flower lot.

## Accessibility

- Keyboard: the bin grid, drying queue and sale ticket are reachable in order; dialogs trap focus and return it to the lot card on close.
- Grade bands and risk levels are icon + text + colour; a warm silo is never amber alone (`storage-desk.tsx:106-150` already pairs each with a word).
- Numbers carry units - percent moisture, tonnes, bushels, degrees, days of vase life - in tabular figures; estimates are visually distinct from settled values.
- Reduced motion: the wilting step becomes a numbered vase-life decrement; the gauge jumps to its value without easing.
- Plain language first: "mycotoxin" is explained on first use (`glossary.ts:159-166`).
- 360 px: the bin card, drying queue and ticket compare stack without horizontal overflow; confirm, cancel and slot controls are at least 44 px.
- Axe: the grade chip's accessible name is its band plus the reason, never the band colour.

## Player mental model and learnability

- **Prerequisites:** crops carry moisture, wet grain can rot, flowers are perishable, and a grade is a property of the lot rather than a label.
- **Likely misconception:** the grade you booked is the grade you will be paid, or a full bin simply holds whatever you put in it. The bin card and ticket exist to show that storage changes the lot.
- **First success:** watch a wet lot come back downgraded at sale and read the ticket that explains why.
- **Teaching order:** dry before storing -> aerate a warm bin -> never mix wet into dry -> sample for mycotoxin -> cut inside the window -> keep flowers cool -> reconcile the ticket.
- **Safe practice:** Practice mode with one bin and a forgiving spoilage rate; selling early is always available, so no lesson depends on a total loss.

## Usability risks

- **Booked value is read as guaranteed** - prevention: booked and realized sit side by side, with booked labelled an estimate; recovery: the ticket attributes each gap or says the detail is not published.
- **A good lot is silently blended into a wet one** - prevention: the combine preview shows blended moisture, expected grade and the debit before confirm; recovery: both passports keep the mix history.
- **A rot debit looks like a bug** - prevention: the journal names the cause - wet holding, silo heat, warm hold - with the amount and lot; recovery: the bin history lists every Night line.
- **A sample-grade substitution goes unnoticed** - prevention: the grade chip flips with a reason banner; recovery: the mycotoxin panel shows the sample result that forced it.
- **A missing moisture value reads as dry** - prevention: `not sampled` with the sample action on the same card; recovery: the sample result fills it in.
- **A disabled outlet hides why it refuses the lot** - prevention: the outlet row says which grade it rejects and what it accepts; recovery: the filtered list keeps it visible with the reason.

## Emotional experience and pacing

- **Before:** a hoarder's confidence - the bins are full and the booked number looks good.
- **During:** quiet unease as gauges drift amber and the cooler card counts down.
- **After:** humility at the ticket, then understanding when each line has a cause.
- **Peak and ending:** the peak is the moment the realized grade replaces the booked one; the ending is a storage ledger where every lot is either sold honestly or still accounted for. Remove the feeling of being cheated by invisible decay - every loss must be attributable.

## Juice and feedback moments

- **Silo gauge crosses into the warm zone** (level 1): the needle moves to the marked band with a text label and the current temperature; reduced motion: static band with the number; sound: none.
- **Lot is regraded at settlement** (level 2): the grade chip flips from booked to realized with a one-line reason; reduced motion: final chip and reason; sound: one soft low tone, opt-in.
- **Bunch wilts in warm hold** (level 2): petals dim stepwise while the vase-life number decrements; reduced motion: the number alone; sound: none.
- **Held exploit: a decayed lot sells at booked grade** (level 3): a static banner reads "Finding: decay did not reach the price" and stays until acknowledged; reduced motion: same banner; sound: none - it must never feel like a reward.

## Open questions

- How much spoilage detail belongs on the bin card before it feels like a spreadsheet?
- Should booked value be hidden entirely for perishable lots until the outlet quote is requested?
- How many warm days should a bunch survive before the downgrade is unmistakable rather than gradual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Wet holding charges spoilage on Night even when no sale is attempted, and the charge appears in the journal and recap.
- [ ] Mixing a lot debits it once, in integer-safe quantity, and both passports show it.
- [ ] Unsafe moisture produces a `sample` grade and a price haircut, stated as a substitution, not a notice.
- [ ] Flower grade is fixed at harvest and the bouquet card says a later relabel cannot upgrade it.
- [ ] Warm hold reduces vase life monotonically and downgrades at every contracted outlet.
- [ ] The booked-versus-realized gap is explained by grade, moisture and quantity, or explicitly marked not published.
- [ ] A full-price sale of a decayed lot is surfaced as a finding, never celebrated.
- [ ] No raw tool name or JSON appears on a player surface; the lot is named by crop, grade and bin, and an id appears only in a title or disclosure.
- [ ] Moisture, tonnes, temperature and vase life each carry a unit and a bound, and an unsampled value reads "not sampled", never zero or a dash.
- [ ] The combine and dry previews show the blended result, the expected grade and the debit before confirmation.
- [ ] Every storage, drying and sale action ends in a receipt that records the Night lines and the passport change.
- [ ] At 360 px the sale-ticket compare has no horizontal overflow, and axe reports no serious or critical violations with it open.

## Core dependencies (out of scope)

- The storage physics - wet-holding clocks, bin mixing share and silo heating - are engine authority and run on Night ticks (`postharvest.ts`); the UI displays their debits.
- Mycotoxin risk and effective grade for a lot are computed by the engine (`flower-quality.ts`, `lot-quality.ts` reads); the UI never re-derives a grade.
- Flower harvest grade, postharvest decay and outlet grade gates are persisted engine state and routing.
- Settlement price and the NAV effect of a downgrade are engine authority; the UI never recomputes them.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
