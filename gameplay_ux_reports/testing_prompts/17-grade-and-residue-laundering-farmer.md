# Grade-and-residue-laundering farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Seed ticket shows a specialty programme's premium and shortfall as a labelled estimate, the Florist bench shows the grade ladder and cooler truth, and the sale gate names blocking checks with a remedy. But the apiary desk shows no residue banner even though the engine publishes the violation, `clear_honey_residue` is not in the guided catalogue, there is no obligations checklist or offer preview with the failed-lot price, and the ignored caller grade or price appears only in a journal line, never in the receipt where the attempt was made.

## What the prompt asks for

- A forced-treatment residue stays active after a caller `verified:true`, and the sale stays blocked with a plain reason.
- A caller-supplied grade or price is ignored and echoed back as ignored, while settlement derives the grade from the lot passport.
- Missing isolation, cleanout hours or refuge triggers the contamination downgrade and the failed-lot price, not the premium.
- Saved trait seed posts the saved-seed fine instead of a clean premium.
- The sale gate refuses before a premium price is ever quoted, rather than docking it afterwards.
- Every attempt leaves a receipt: what was sent, what the engine used and what was missing.
- A lot passport with a read-only grade chip and a "set by lot state" source tag.
- A residue banner naming the treatment, the animals treated, the applied date and the clear date.
- An IP obligations checklist with measured beside required values and units, and a contract preview showing premium, likely discount and failed-lot price together.
- An outlet picker grouped by accepted grade, contract-term inputs bounded and unit-labelled, and a caller price field marked engine-owned.
- Accessibility: measured/required alignment, `ignored` in the accessible name, 360 px stacking, 44 px controls, axe-clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Residue banner on the hive or lot | no | no | no | Engine publishes `chemicalResidueViolation` `observe-views.ts:1707-1709`; the apiary view is opaque `protocol.ts:2359` and the hive card never reads it `apiary-desk.tsx:95-200` |
| Residue clearance as a guided action | no | partial | no | `clear_honey_residue` (`food-safety-residue-lab.ts:308-356`) is absent from `action-catalog.ts`; only `run_residue_test` is guided (`904-908`) |
| Caller grade/price ignored and echoed | partial | partial | partial | Settlement ignores caller marks `markets-specialty.ts:897-902`; `ignoredArgs` appears in the journal `journal-panel.tsx:216-219`, not in the dialog receipt |
| Grade chip read-only with a source tag | partial | partial | no | Grade ladder `florist-bench.tsx:276-288`; no source tag anywhere |
| IP obligations checklist | no | no | no | Engine computes isolation/cleanout/refuge gates `markets-specialty.ts:337-358`; no UI |
| Contract offer preview with failed-lot price | partial | no | no | Seed ticket premium + shortfall as an estimate `seed-production-card.tsx:188-230`; failed-lot price not shown |
| Sale gate refuses before the quote | partial | partial | no | `sale-gate-banner.tsx:35-98`; grain wizard `grain-sale-wizard.tsx:156-163`; specialty has no wizard |
| Saved-seed fine visible | partial | partial | no | `seed-production-card.tsx:53-55,134-140`; fine path `markets-specialty.ts:835-870` |
| Argument receipt (sent versus used) | no | no | partial | Journal lines `journal-panel.tsx:204-224`; dialog receipt `action-dialog.tsx:860-970` has no argument list |
| Compliance journal | partial | partial | partial | The general journal only `journal-panel.tsx:168-343`; no compliance filter |
| Outlet picker grouped by accepted grade | partial | partial | no | Buyer and outlet boards `market-depth.tsx:255-440`; no accepted-grade grouping |
| Caller price field marked engine-owned | no | no | no | Generic form would render it as an ordinary input `action-inputs.tsx:148+` |
| Measured versus required with units | no | no | no | Only the seed ticket's premium/unit `seed-production-card.tsx:216` |
| Empty state | partial | n/a | n/a | Florist bench hides itself when no flower lots `florist-bench.tsx:64-66`; no residue-hold empty state |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No residue surface at all.** The engine's apiary view carries the violation (`observe-views.ts:1707-1709`), but the hive card shows stored grade, storage loss and taint grade only (`apiary-desk.tsx:145-193`); a student cannot see that a lot is blocked, let alone until when.
- **The clearance action is manual-only.** `clear_honey_residue` exists as a tool (`food-safety-residue-lab.ts:308-356`) but not in the guided catalogue, so the two honest paths - dispose or verified re-sample - are never presented as a choice.
- **No obligations checklist.** Isolation, cleanout hours and refuge are computed by the settlement gate (`markets-specialty.ts:337-358`) and shown nowhere; the only specialty UI is the Seed ticket (`seed-production-card.tsx:188-230`).
- **No offer preview.** The premium is an estimate on the seed ticket and the shortfall is named, but the failed-lot price that a failed identity would actually pay is absent, so the downside is invisible at signing.
- **No argument receipt.** Ignored price or grade marks surface as a journal line after the fact (`journal-panel.tsx:216-219`); the dialog receipt lists money lines, not sent-versus-used arguments (`action-dialog.tsx:860-970`).
- **Grade has no source tag.** The ladder marks the current rung (`florist-bench.tsx:276-288`) but never says the value is engine-set and not editable.
- **A caller price looks editable.** If the generic form exposes `priceCentsPerUnit` (`markets-specialty.ts:818`), nothing marks it engine-owned or warns that it will be ignored.
- **No outlet grade grouping.** Buyer boards list standing and terms (`market-depth.tsx:255-440`) but not which outlet accepts which grade, so the refusal is discovered at the gate.
- **No honey-house extraction surface.** Processing shows the Florist bench (`processing-desk.tsx:818`) but no honey extraction or lot passport with residue status.
- **The compliance journal is the general journal.** Codes are explained (`language.ts:377-392`), but there is no attempt/obligation record with a link back to the lot.

## Proposed UX

- **Residue banner** on the hive card and the honey lot passport: `Residue: treatment X on 12 animals, applied day 30, clears day 40` with `Hold sale` and one `Resolve` action that offers `Dispose the honey ($Y)` or `Verified re-sample (needs a clean test)` - the caller `verified` flag shown as a request, not a password.
- **Specialty desk card** for each signed programme: premium per unit as an estimate, obligations checklist `Isolation 32 m / 50 m required`, `Cleanout 6 h / 10 h`, `Refuge 4% / 5%`, each with its unit and a live met or missing mark; below it `Premium if audited $8,400 · Failed-lot price $5,900` side by side, and `Sign` / `Decline`.
- **Sale preview:** the price that will actually apply, the gate result, and `You tried $9,600; the engine will use $5,900` in one block before confirm.
- **Argument receipt** in the dialog after the attempt: `Sent: grade A, price $9,600` / `Used: grade from passport (B), engine price $5,900` with ignored rows marked `ignored`, the obligations evaluated, and the next fix (`record isolation`).
- **Lot passport grade chip:** read-only, with `set by lot state` and the regrade history (cause, day).
- **Outlet picker:** grouped by accepted grade, with a refused outlet kept visible and disabled, saying `does not accept sample grade - try the feed outlet`.
- **Compliance journal filter:** attempts with code in plain words, the lot link and the obligation that was missing.

Primary flow: notice the residue banner or an unmet obligation -> open the specialty card -> read measured versus required -> preview the real price -> attempt the settlement -> read the receipt with ignored arguments -> do the real fix.

## Data and server needs

- Publish `chemicalResidueViolation`, the treatment, applied day and clear day on the apiary hive and honey lot view (`observe-views.ts:1707-1709` already has the flag; `protocol.ts:2359` is opaque).
- Expose the identity gates (isolation measured/required, cleanout logged/required, refuge planted/required) as a typed projection, from `markets-specialty.ts:337-358`.
- Publish the failed-lot price beside the programme premium, from `failedLotPriceCents` (`markets-specialty.ts:1189-1190`).
- Carry `ignoredArgs` and `identityGates` from the settlement result into the in-dialog receipt (`markets-specialty.ts:1180-1200` already returns them).
- A grade source tag on the lot passport, and the accepted-grade list per outlet.
- The saved-seed fine in the seed card (already at `seed-production-card.tsx:134-140`) linked to the contract it blocks.

## Accessibility

- Keyboard: obligations checklist -> argument receipt -> refusal card, with focus returned to the lot passport on close.
- Status is icon + text + colour: residue active, premium eligible, ignored argument - never red alone.
- Numbers carry units - metres, hours, percent refuge, cents - in tabular figures with measured and required aligned in two columns.
- Reduced motion: no shake on refusal; the premium row simply strikes through.
- Plain language: "identity preserved" and "refuge" are explained on first use as "kept separate from other crops" and "a planted strip for beneficial insects" (`glossary.ts` carries the pattern).
- 360 px: the checklist and argument receipt stack into labelled rows without horizontal overflow; sign, decline and dismiss are at least 44 px.
- Axe: the ignored marker says "ignored" in its accessible name, not only in its colour.

## Player mental model and learnability

- **Prerequisites:** a residue is a property of a lot, a grade is set by the lot's history, and a premium is a contract with duties.
- **Likely misconception:** `verified:true` is a password that clears a residue, or the grade field is a dropdown. The read-only chip and the argument receipt correct it.
- **First success:** try to relabel a lot, see the label refused, and find the real residue clear date.
- **Teaching order:** residue clears with time -> grade is read-only -> premium obligations -> saved-seed trade-off -> refusal comes before the quote.
- **Safe practice:** Practice mode with one lot and a contract that can be declined; no attempt destroys the lot.

## Usability risks

- **A refused premium feels like a lost deal** - prevention: the failed-lot price sits next to the premium before signing; recovery: the offer can be declined and the lot sold elsewhere.
- **An ignored argument is invisible** - prevention: the argument receipt always lists ignored entries; recovery: the journal keeps the receipt.
- **Standard price is confused with failed-lot price** - prevention: both are labelled on the settlement; recovery: the ticket shows which price applied and why.
- **A caller grade appears somewhere as if real** - prevention: grade chips are read-only with a source tag; recovery: the passport history shows the state grade.
- **A disabled Sign button hides the missing obligation** - prevention: the button names the first unmet obligation and links to its check; recovery: the checklist keeps every item visible with measured versus required.
- **A price the engine did not compute reads as zero** - prevention: show "not quoted", never $0; recovery: the ticket separates standard, failed-lot and unavailable prices.

## Emotional experience and pacing

- **Before:** cheeky confidence - surely a signature is enough.
- **During:** friction as each obligation comes back missing and the numbers do not move.
- **After:** respect for the gate, and relief when the real fix is finally offered.
- **Peak and ending:** the peak is the premium line being struck through; the ending is a compliance record with every attempt explained. Remove the feeling of being punished without a reason.

## Juice and feedback moments

- **Residue flag holds** (level 2): the banner settles with a lock icon and the clear date; reduced motion: static banner; sound: one low quiet note, opt-in.
- **Premium is struck** (level 2): the premium row crosses out and the failed-lot price settles in its place; reduced motion: final numbers; sound: none.
- **Held exploit: a self-labeled grade is accepted** (level 3): a static "Finding: a caller label reached the quote" banner stays until acknowledged; reduced motion: same banner; sound: none - it must not feel like a reward.

## Open questions

- Should IP obligations be fully visible before signing, or revealed one by one at audit?
- How much of the caller-versus-engine argument receipt should a student see?
- Should saved trait seed be a blocked choice or an accepted choice with a clear fine?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forced-treatment residue survives a caller declaration and still blocks the sale, with the clear date shown.
- [ ] Caller grade and price arguments are ignored and echoed as ignored in the receipt.
- [ ] Missing isolation, cleanout or refuge produces the contamination downgrade and failed-lot price.
- [ ] Saved trait seed posts the fine rather than a clean premium.
- [ ] The sale gate refuses before a premium quote is computed.
- [ ] Every IP obligation has a visible live check, not a checkbox.
- [ ] The lot passport, offer and receipt show no raw tool name, JSON or argument key; ignored arguments are named in farm language.
- [ ] Isolation, cleanout and refuge each show measured versus required with a unit, and the premium is labelled an estimate until the audit passes.
- [ ] The offer shows the premium and the failed-lot price side by side before signing.
- [ ] Each attempt ends in an in-dialog receipt with sent-versus-used arguments and the next valid fix.
- [ ] At 360 px the obligations checklist has no horizontal overflow, and axe reports no serious or critical violations with the refusal card open.

## Core dependencies (out of scope)

- Residue flags, sale blocking and honey-residue violation state are engine authority (`food-safety.ts`, `apiary-quality.ts`); the UI displays them.
- Identity-preserved settlement, contamination downgrade, failed-lot pricing and the specialty discount clamp are engine calculations (`markets-specialty.ts`).
- The obligation constants - required isolation, cleanout hours, refuge percentage and the saved-seed fine - are engine values.
- Cash, NAV and the score effect of a downgrade or fine are engine settlement; the UI never recomputes them.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
