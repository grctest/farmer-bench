# Biodiversity ecosystem program - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/program-05-eco-biodiversity.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the engine now models both a catalog multi-year contract and a one-season option, projects NAV and pending clawback per record, checks stacking, CRP and duplicate enrollment, and can settle or cancel with a real clawback; the imagery tools (`order_imagery`, `get_imagery_status`) also exist. But the dashboard still has no biodiversity card, no habitat strip on the map, no imagery-freshness chip, no term selector, no five-year timeline and no pollinator-certification collision decision. Records surface only as generic `ecosystemMarket` entities in the Programs desk, where the first 14 scalar fields are printed and the rest are dropped, and the program's name and credit rate are never published to the client. Since the previous report the data projection improved (`get_ecosystem_markets` now returns `navCents` and `pendingClawbackCents`), a one-season enrollment tool and a cancel tool were added, and stale imagery no longer rejects a verification - it silently downgrades the credit by a 5% measurement advisory, which the UI does not explain. The habitat-place, certification-overlap and teaching gaps remain.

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
| Find the biodiversity program with name, unit, rate, term and fee | partial | partial | partial | Ecosystem records appear as `ecosystemMarket` entities with their scalar fields (`src/_elysia/app/src/sessions/records.ts:245-306`, capped at 14 fields `:167`, `:216-232`); the details panel prints what survives the cap (`programs-desk.tsx:701-703`), which includes `creditUnit` and `contractYears` but can drop `registryFeeCents` and `creditsIssued`; the program name and credit rate are never published (`advanced-systems.ts:317-347` returns records only; the catalog holds them at `src/farmbench/catalog/data/ecosystem-markets/programs.json:41-57`) |
| Check habitat acres and eligibility | no | no | partial | The wizard lists every field with `entry.acres ?? 0` and no habitat/eligibility column (`program-application-wizard.tsx:186-206`); the engine checks practice, field and logged actions (`ecosystem-markets.ts:279-312`) |
| See the habitat strip on the map | no | no | no | No habitat reference in the farm board (`farm-board.tsx:1-585`) or the field desk (`field-desk.tsx:1-1707`); no overlay component exists |
| Imagery freshness chip with capture date | no | no | partial | Freshness is a current-year, unexpired order (`ecosystem-markets.ts:381-393`); `get_imagery_status` publishes `fresh`, `daysToExpiry` and alerts (`src/farmbench/tools/registry/imagery.ts:82-107`) but no chip renders them |
| Refresh imagery action | no | no | partial | `order_imagery` is a real tool (`imagery.ts:26-52`) and a specialist action; nothing links it from a biodiversity record |
| Enroll with acres, fee, term and stacking preview | partial | partial | partial | Wizard preview is generic plan lines (`program-application-wizard.tsx:107-137`, `program-plan.ts:115-201`); confirm opens the tool (`:82-87`); no term selector in the wizard (`:140-234`); two term tools exist server-side (`advanced-systems.ts:2043-2193`, `programs.ts:1515-1710`) |
| Verify credits with a readiness line | no | no | partial | `verify_ecosystem_credits` exists (`advanced-systems.ts:2195-2292`); the state path rejects with raw reasons (`ecosystem-markets.ts:633-744`); no readiness line or capture date in the UI |
| Payment receipt with units and NAV | partial | partial | partial | The receipt stage is shared and detail-driven (`action-dialog.tsx:1043-1133`, `settlement-preview.ts:37-49`); NAV delta card (`programs-desk.tsx:371-421`); no `habitat-acre-year` or rate line |
| Five-year timeline and exit clawback preview | no | no | partial | Pending clawback is projected per record (`advanced-systems.ts:327-331`, `ecosystem-markets.ts:1007-1019`); the generic timeline only shows dated keys (`program-plan.ts:366-397`); cancel posts the clawback (`programs.ts:1715-1837`) |
| Pollinator-certification overlap decision | no | no | no | Certifications are shown in the Certification desk (`certification-desk.tsx:17-19`); the engine rewards pollinator-friendly certification for the same habitat enrollment (`certifications.ts:399-433`, `:490-515`) but no collision check exists |
| Stacking conflict with carbon or water quality explained | partial | partial | partial | The plan warns on shared field ids (`program-plan.ts:168-185`); the engine blocks a second active record on a field-year (`ecosystem-markets.ts:324-335`, enforced at `programs.ts:1606-1622`) and CRP conflicts (`programs.ts:1544-1560`); no panel shows the other contract |
| AI trace of imagery read and verify | no | no | partial | `decision-trace.ts:5-103` has no ecosystem domain; `settle_ecosystem_credits` groups under market through the `settle_` prefix (`:79`), while enroll, verify, cancel, season and imagery all fall to `other` (`:94-103`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No habitat place on the map.** The strip exists only as contract state; no overlay, legend, hover acres or text-equivalent strip list (`farm-board.tsx:1-585`).
- **No biodiversity card.** Only the generic Programs record list (`programs-desk.tsx:490-495`, `:617-664`) and a market sales slice (`market-desk.tsx:1359-1363`, `observe-views.ts:1803-1821`).
- **No imagery chip.** The evidence check is `ecosystem-markets.ts:381-393`; the data exists in `get_imagery_status` (`imagery.ts:82-107`) but is never shown beside the record.
- **No refresh action in context.** (fixed at the tool layer) `order_imagery` now exists (`imagery.ts:26-52`); it is a generic specialist action and is not wired to a biodiversity evidence drawer.
- **No certification collision.** The prompt's central decision has no surface; `language.ts` has no code for it (only the disaster prerequisite at `:546-547` and the ecosystem settled/expired notices at `:571-573`). The engine actually counts a habitat enrollment as pollinator-friendly certification evidence (`certifications.ts:403-418`), so the two are coupled without any warning.
- **Five-year term: partial.** The engine supports the catalog term and a one-season variant (`ecosystem-markets.ts:72`, `:104-111`, `:199-226`), but the wizard has no term selector and the timeline is the generic dated-key list (`program-plan.ts:366-397`).
- **No receipt with `habitat-acre-year`.** Credits convert to cash at `ecosystem-markets.ts:416-427` and the receipt is now a shared detail-driven stage (`action-dialog.tsx:1043-1133`), but the settle result publishes only `paymentCents` and the record, so no unit or rate line appears (`advanced-systems.ts:2391-2393`).
- **Raw ids on player surfaces.** Application ids in mono (`programs-desk.tsx:577`, `:637`, `:683`) and the wizard's program/field ids (`program-application-wizard.tsx:159`, `:199`).
- **No teaching.** No biodiversity objective in `tutorial.ts:99-175`, no habitat/biodiversity glossary entry in `glossary.ts` (1-1124), and no hint in `hints.ts:4-54`.
- **AI trace is blind.** Ecosystem tools have no domain mapping (`decision-trace.ts:5-103`); only `settle_ecosystem_credits` lands in market by prefix.
- **(new) Imagery advisory is silent.** When no fresh imagery exists, verification does not reject - it raises uncertainty by 5 points and flags `measurementAdvisory` (`ecosystem-markets.ts:595-625`). Nothing in the UI explains the downgrade.
- **(new) Missing acres read as zero in the wizard.** The field row prints `entry.acres ?? 0 ac` (`program-application-wizard.tsx:201`), so an unmeasured field claims 0 acres.
- **(new) Rate and program name never reach the client.** `get_ecosystem_markets` projects records with NAV and clawback but not the program's name, rate, term or fee rules (`advanced-systems.ts:317-347`).

## Proposed UX

- **Ecosystem income card (biodiversity focus):** habitat practice badge, eligible crops, `Remote sensing` measurement badge, `habitat-acre-year` unit, rate, term note with both contract options, per-acre fee, my habitat acres and credits, with a "next: refresh imagery" line.
- **Habitat overlay on the farm map:** the strip drawn on the field rectangle with a legend; hover or focus shows acres, years enrolled and contract status. A text-equivalent list below the map is the keyboard path - Tab walks the strip rows, Enter opens the contract, Escape returns focus to the row.
- **Enrollment wizard:** eligible fields with habitat acres per row (never `0` for missing), a term selector fed by the catalog and one-season tools, read-only fee total, a stacking row and a separate certification-collision row: "You hold pollinator-friendly certification on this ground - this enrollment may conflict" with "Keep certification" and "Enroll anyway if the rules allow", never an auto-decision.
- **Imagery chip:** `captured day 140, 6 days old` with fresh / aging / stale text plus icon plus colour, a "Refresh imagery" button, and an advisory line when a verification would take the 5% uncertainty hit.
- **Contract detail:** status, acre-years, imagery history (date, fresh/stale), verification history, payments, clawback projection and a five-year timeline with the current year highlighted and a text list equivalent.
- **Payment receipt:** units x rate, gross, registry fee, net dollars, NAV effect and "Do another" / "Done".
- **Stacking and certification panel:** each overlapping claim or certification with a one-line conflict explanation and a link to the other record.
- **Manual path:** Records -> Programs -> Ecosystem -> Biodiversity, field Habitat + Ecosystem tabs, More Tools entries for enroll (both terms), imagery and verify, and the ledger receipt.
- **AI cockpit:** a trace card grouping the habitat read, imagery date and advisory, evidence filing and verify result, with a stale-imagery note naming the refresh step.

## Data and server needs

- (done) `get_ecosystem_markets` now projects `navCents` and `pendingClawbackCents` per record (`advanced-systems.ts:317-348`).
- (done) Imagery order data with capture day, age and fresh flag is available from `get_imagery_status` (`imagery.ts:82-107`); it still needs a biodiversity surface.
- (done) An imagery purchase action exists (`imagery.ts:26-52`).
- Publish the program name, credit rate, term rules and registry fee to the record view, not just the record's own fields (`programs.json:41-57`; `advanced-systems.ts:317-347` does not join the program).
- Expose the measurement advisory and uncertainty reason in the verify result in plain words (`ecosystem-markets.ts:595-625`).
- Add a certification-overlap read from certification records into the wizard and contract (`certifications.ts:399-433`, `:490-515`).
- Curate ecosystem enroll, verify, settle, season and cancel actions (`action-fields.ts:933-936` covers only settle; `action-catalog.ts:1286-1291`).
- Map ecosystem tools into `decision-trace.ts` (`:5-103`).
- Raise the 14-field record cap or order fields so fee and issued credits survive (`records.ts:167`, `:216-232`).

## Accessibility

- Keyboard path: map strip list -> contract -> wizard field -> term -> fee lines -> stacking row -> certification row -> confirm; Escape returns focus to the strip row.
- The map overlay is decorative; the strip list carries the same acres, years and status.
- Units are labelled (`habitat-acre-year`, acres, $) with tabular figures; fresh/stale is text plus icon plus colour.
- The five-year timeline is readable as a text list; forms group fields with hints and errors attach to fields.
- Reduced motion stops the map pulse; the overlay remains.
- At 360 px the overlay, wizard rows and receipt stack with no horizontal overflow; chips and rows are 44 px; axe is clean; visible labels match accessible names ("Refresh imagery", "Verify credits").

## Player mental model and learnability

- **Prerequisites:** the student knows what a habitat strip is and that remote-sensing imagery can serve as evidence.
- **Likely misconception:** a habitat checkbox is enough. The strip must exist on the map and imagery freshness affects the credit, so the freshness chip always shows its capture date and any advisory.
- **First success:** enroll one strip and verify one program year with fresh imagery, seeing `habitat-acre-year` units and dollars on the receipt.
- **Teaching order:** the habitat place on the map, imagery freshness, the term choice, certification overlap, then payment.
- **Safe practice:** the overlay can be inspected before enrolling and the wizard states the term before the confirm.

## Usability risks

- **Stale imagery at verify time** - prevention: the freshness chip with the capture date; recovery: a "Refresh imagery" action from the evidence drawer.
- **Pollinator certification colliding silently** - prevention: its own decision row in the wizard; recovery: "Keep certification" or "Enroll anyway if the rules allow", never an auto-decision.
- **Not seeing the multi-year commitment** - prevention: the term note and timeline for both contract options; recovery: the exit preview shows the clawback before any confirm.
- **Claiming the same acre-year twice** - prevention: the stacking panel at enrollment; recovery: the other contract is shown.
- **Verify greyed out with no explanation** - prevention: the verify button carries the missing reason (imagery advisory, evidence, practice); recovery: the enabling step.
- **Missing habitat acres read as zero credits** - prevention: the card says "habitat acres not recorded" and "not yet measurable", and the wizard never prints `0 ac` for an unmeasured field (`program-application-wizard.tsx:201`); recovery: a link to record the strip.
- **A 5% advisory taken as the full credit** - prevention: a line naming the uncertainty and why it was applied (`ecosystem-markets.ts:595-625`); recovery: refresh imagery and re-verify next year.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - what will the habitat become?
- **During:** a waiting beat for imagery, then a careful choice about the term.
- **After:** pride when the year verifies; fairness at the certification decision.
- **Peak and ending:** the first verified payment is the peak; the five-year timeline is the ending. Remove bureaucratic dread.

## Juice and feedback moments

- **Imagery captured** (level 2): the habitat overlay sharpens on the map with a freshness date; reduced motion: static overlay; sound: none.
- **Credits verified** (level 3): units tick into the receipt and the NAV chip updates; reduced motion: final values; sound: soft chime, opt-in.
- **Certification overlap** (level 1): the collision row appears with two plain options; reduced motion: same; sound: none.

## Open questions

- Does a five-year term make sense in a benchmark that may not run five seasons, or should the timeline compress? The one-season tool suggests compression is already the practice.
- How do we make imagery feel real without pretending to have a satellite?
- Should a pollinator-friendly certification be a blocker or a trade-off the player weighs, given that the same habitat work currently earns the certification?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enroll habitat acres and see the unit, rate, term and fee without JSON.
- [ ] Habitat practice and fresh remote-sensing evidence are required and shown as real records.
- [ ] The term and early-exit clawback are explained before enrollment, for both contract options.
- [ ] A stacking conflict with carbon or water quality is blocked and explained.
- [ ] A pollinator-certification overlap is its own decision, not hidden inside a generic conflict.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] The habitat strip is visible on the map and in text form.
- [ ] Contract, imagery history and payments survive the year boundary and are inspectable.
- [ ] No raw tool name, JSON or field id appears on the map view, wizard or receipt; every number carries its unit.
- [ ] The wizard previews habitat acres, fee, expected credits, term, stacking and certification results before confirm.
- [ ] Enrolling and verifying each end in a receipt stage with a next step, and the NAV delta is announced.
- [ ] Verify is never disabled or downgraded without the reason and the capture date beside it; missing habitat reads "not recorded", never zero.
- [ ] The habitat overlay has a text equivalent and at 360 px no horizontal overflow; targets are 44 px, axe is clean, and a test names the certification-overlap decision.

## Core dependencies (out of scope)

- Credit rates, imagery freshness rules, evidence resolution, uncertainty, clawback percentages, NAV valuation and multi-year accounting are engine-owned (`ecosystem-markets.ts:76-83`, `:381-393`, `:953-1019`).
- Remote-sensing evidence generation and the habitat interpretation of intercropping/refuge practices belong to the crop and imagery systems; the UI reports what they provide.
- Certification overlap rules are shared with the certification system; the UI explains the outcome but does not invent the rule.
