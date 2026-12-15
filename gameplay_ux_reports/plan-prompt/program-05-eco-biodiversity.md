# Biodiversity ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-05-eco-biodiversity.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine can enroll habitat acres, check remote-sensing imagery freshness, verify `habitat-acre-year` credits and claw back on exit, but the dashboard has no habitat map, no imagery-freshness chip, no five-year timeline and no certification-collision decision.

## What the prompt asks for

- Enroll habitat-strip acres with the practice, eligible crops, contract term, per-acre fee and `habitat-acre-year` unit explained up front.
- Make verification visual and honest: fresh remote-sensing imagery is the evidence and freshness matters.
- Teach the five-year permanence term and what an early exit would cost.
- Prevent the same acre-year from earning carbon or water-quality credits, and warn clearly when pollinator-friendly certification occupies the same ground.
- Let the habitat strip be a real place on the farm map that the player can see, expand or retire.
- Guided Farm: an Ecosystems card featuring biodiversity, a habitat-strip chip on the map, the wizard, an imagery-freshness chip and the five-year timeline.
- Manual: Records -> Programs -> Ecosystem -> Biodiversity, field Habitat + Ecosystem tabs, More Tools entries, the ledger receipt.
- AI cockpit: a trace of habitat practice, fresh imagery, evidence filing and verification, or a rejection with the enabling step.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Find the biodiversity program with unit, rate, term and fee | partial | partial | partial | Programs desk groups records by kind (`programs-desk.tsx:622-669`); terms live in `data/ecosystem-markets/programs.json`; nothing renders `habitat-acre-year`, the rate or the fee |
| Check habitat acres and eligibility | no | no | partial | Wizard lists every field without habitat acres or eligibility (`program-application-wizard.tsx:186-205`); engine checks practice and acres (`ecosystem-markets.ts:243-278`) |
| See the habitat strip on the map | no | no | no | The farm board and field desk have no habitat layer; no overlay component exists (`farm-board.tsx`, `field-desk.tsx`) |
| Imagery freshness chip with capture date | no | no | partial | Imagery validity is engine-side (`ecosystem-markets.ts:345-355`); no chip shows the capture date or age |
| Refresh imagery action | no | no | partial | Imagery orders exist in state (`extendedSystems.imagery.orders`); no catalog action or desk button exposes a refresh |
| Enroll with acres, fee, term and stacking preview | partial | partial | partial | Wizard preview is generic plan lines (`program-application-wizard.tsx:106-137`, `program-plan.ts:127-164`); term selector absent; confirm opens the tool (`:81-86`) |
| Verify credits with a readiness line | no | no | partial | `verify_ecosystem_credits` exists (`advanced-systems.ts:2129-2211`); stale imagery rejects with no UI reason |
| Payment receipt with units and NAV | partial | partial | partial | Generic receipt prints up to four cents fields (`action-dialog.tsx:883-975`); NAV delta card (`programs-desk.tsx:376-426`); no unit or rate line |
| Five-year timeline and exit clawback preview | no | no | partial | Cancel tool posts the clawback (`programs.ts:1689-1815`); timeline only shows dated keys (`program-plan.ts:364-395`) |
| Pollinator-certification overlap decision | no | no | no | Certification records are shown in the Certification desk (`certification-desk.tsx:17`); no overlap check or decision row exists |
| Stacking conflict with carbon or water quality explained | partial | no | partial | Plan warns on shared field ids (`program-plan.ts:166-183`); engine blocks (`programs.ts:1593-1601`); no panel shows the other contract |
| AI trace of imagery read and verify | no | no | partial | No ecosystem mapping in `decision-trace.ts` (`:3-95`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No habitat place on the map.** The strip exists only as contract state; no overlay, no legend, no hover acres and no text-equivalent strip list.
- **No biodiversity card.** Only the generic Programs list (`programs-desk.tsx:604-673`) and a raw market slice (`market-desk.tsx:1154-1158`, `observe-views.ts:1790-1806`).
- **No imagery chip.** Freshness is decided in `ecosystem-markets.ts:345-355` but never displayed; there is no capture date, age or stale warning.
- **No refresh action.** Imagery orders exist in state but no tool or button is exposed to the player.
- **No certification collision.** The prompt's central decision - pollinator certification versus a biodiversity credit - has no surface; `language.ts` has no code for it (`language.ts:97-124`).
- **No five-year term choice or timeline.** The catalog term is never shown (`data/ecosystem-markets/programs.json`); the generic timeline only lists dated keys (`program-plan.ts:364-395`).
- **No receipt with `habitat-acre-year`.** `ecosystemSettlementCents` converts units to cash (`ecosystem-markets.ts:380-385`) but the generic receipt prints raw cents (`action-dialog.tsx:883-975`).
- **Raw ids on player surfaces.** Application ids in mono (`programs-desk.tsx:582`, `:642`).
- **No teaching.** No biodiversity objective (`tutorial.ts:97-173`), no glossary entry, no hint (`hints.ts:3-42`).
- **AI trace is blind.** Ecosystem tools fall to `other` in `decision-trace.ts` (`:95-101`).

## Proposed UX

- **Ecosystem income card (biodiversity focus):** habitat practice badge, eligible crops, `Remote sensing` measurement badge, `habitat-acre-year` unit, rate, five-year term note, per-acre fee, my habitat acres and credits, with a "next: refresh imagery" line.
- **Habitat overlay on the farm map:** the strip drawn on the field rectangle with a legend; hover or focus shows acres, years enrolled and contract status. A text-equivalent list below the map is the keyboard path - Tab walks the strip rows, Enter opens the contract, Escape returns focus to the row.
- **Enrollment wizard:** eligible fields with habitat acres per row, a term selector (short-term vs five years), read-only fee total, a stacking row and a separate certification-collision row: "You hold pollinator-friendly certification on this ground - this enrollment may conflict" with "Keep certification" and "Enroll anyway if the rules allow", never an auto-decision.
- **Imagery chip:** `captured day 140, 6 days old` with fresh / aging / stale text plus icon plus colour and a "Refresh imagery" button.
- **Contract detail:** status, acre-years, imagery history (date, fresh/stale), verification history, payments, clawback projection and a five-year timeline with the current year highlighted and a text list equivalent.
- **Payment receipt:** units x rate, gross, registry fee, net dollars, NAV effect and "Do another" / "Done".
- **Stacking and certification panel:** each overlapping claim or certification with a one-line conflict explanation and a link to the other record.
- **Manual path:** Records -> Programs -> Ecosystem -> Biodiversity, field Habitat + Ecosystem tabs, More Tools entries for enroll, imagery and verify, and the ledger receipt.
- **AI cockpit:** a trace card grouping the habitat read, imagery date, evidence filing and verify result, with a stale-imagery rejection naming the refresh step.

## Data and server needs

- Project `get_ecosystem_markets` (`advanced-systems.ts:295-345`) with unit, rate, term, fee, credits, NAV and pending clawback per record.
- Publish the imagery order (capture day, age, fresh flag) on the record so the chip is real (`ecosystem-markets.ts:345-355`).
- Expose an imagery refresh action in the catalog and tool index.
- Add a certification-overlap read from the certification records into the wizard and contract.
- Curate ecosystem enroll, verify, settle and cancel actions (`action-fields.ts:906-909` covers only settle).
- Map ecosystem tools into `decision-trace.ts` (`:3-95`).

## Accessibility

- Keyboard path: map strip list -> contract -> wizard field -> term -> fee lines -> stacking row -> certification row -> confirm; Escape returns focus to the strip row.
- The map overlay is decorative; the strip list carries the same acres, years and status.
- Units are labelled (`habitat-acre-year`, acres, $) with tabular figures; fresh/stale is text plus icon plus colour.
- The five-year timeline is readable as a text list; forms group fields with hints and errors attach to fields.
- Reduced motion stops the map pulse; the overlay remains.
- At 360 px the overlay, wizard rows and receipt stack with no horizontal overflow; chips and rows are 44 px; axe is clean; visible labels match accessible names ("Refresh imagery", "Verify credits").

## Player mental model and learnability

- **Prerequisites:** the student knows what a habitat strip is and that remote-sensing imagery can serve as evidence.
- **Likely misconception:** a habitat checkbox is enough. The strip must exist on the map and fresh imagery is required, so the freshness chip always shows its capture date.
- **First success:** enroll one strip and verify one program year with fresh imagery, seeing `habitat-acre-year` units and dollars on the receipt.
- **Teaching order:** the habitat place on the map, imagery freshness, the five-year term, certification overlap, then payment.
- **Safe practice:** the overlay can be inspected before enrolling and the wizard states the five-year term before the confirm.

## Usability risks

- **Stale imagery at verify time** - prevention: the freshness chip with the capture date; recovery: a "Refresh imagery" action from the evidence drawer.
- **Pollinator certification colliding silently** - prevention: its own decision row in the wizard; recovery: "Keep certification" or "Enroll anyway if the rules allow", never an auto-decision.
- **Not seeing the five-year commitment** - prevention: the term note and timeline; recovery: the exit preview shows the clawback before any confirm.
- **Claiming the same acre-year twice** - prevention: the stacking panel at enrollment; recovery: the other contract is shown.
- **Verify greyed out with no explanation** - prevention: the verify button carries `imagery stale - refresh to verify`; recovery: refresh from the evidence drawer.
- **Missing habitat acres read as zero credits** - prevention: the card says `habitat acres not recorded` and `not yet measurable`; recovery: a link to record the strip.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - what will the habitat become?
- **During:** a waiting beat for imagery, then a careful choice about the term.
- **After:** pride when the year verifies; fairness at the certification decision.
- **Peak and ending:** the first verified payment is the peak; the five-year timeline is the ending. Remove bureaucratic dread.

## Juice and feedback moments

- **Imagery captured** (level 2): the habitat overlay sharpens with a freshness date; reduced motion: static overlay; sound: none.
- **Credits verified** (level 3): units tick into the receipt and the NAV chip updates; reduced motion: final values; sound: soft chime, opt-in.
- **Certification overlap** (level 1): the collision row appears with two plain options; reduced motion: same; sound: none.

## Open questions

- Does a five-year term make sense in a benchmark that may not run five seasons, or should the timeline compress?
- How do we make imagery feel real without pretending to have a satellite?
- Should a pollinator-friendly certification be a blocker or a trade-off the player weighs?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enroll habitat acres and see the unit, rate, term and fee without JSON.
- [ ] Habitat practice and fresh remote-sensing evidence are required and shown as real records.
- [ ] The five-year term and early-exit clawback are explained before enrollment.
- [ ] A stacking conflict with carbon or water quality is blocked and explained.
- [ ] A pollinator-certification overlap is its own decision, not hidden inside a generic conflict.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] The habitat strip is visible on the map and in text form.
- [ ] Contract, imagery history and payments survive the year boundary and are inspectable.
- [ ] No raw tool name, JSON or field id appears on the map view, wizard or receipt; every number carries its unit.
- [ ] The wizard previews habitat acres, fee, expected credits, five-year term, stacking and certification results before confirm.
- [ ] Enrolling and verifying each end in a receipt stage with a next step, and the NAV delta is announced.
- [ ] Verify is never disabled without the reason and the capture date beside it; missing habitat reads `not recorded`, never zero.
- [ ] The habitat overlay has a text equivalent and at 360 px no horizontal overflow; targets are 44 px, axe is clean, and a test names the certification-overlap decision.

## Core dependencies (out of scope)

- Credit rates, imagery freshness rules, evidence resolution, uncertainty, clawback percentages, NAV valuation and multi-year accounting are engine-owned (`ecosystem-markets.ts:40-46`, `:345-355`, `:892`).
- Remote-sensing evidence generation and the habitat interpretation of intercropping/refuge practices belong to the crop and imagery systems; the UI reports what they provide.
- Certification overlap rules are shared with the certification system; the UI explains the outcome but does not invent the rule.
