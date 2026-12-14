# Biodiversity ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-05-eco-biodiversity.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine enrolls habitat acres, verifies against fresh remote-sensing imagery, settles and cancels biodiversity contracts, but the dashboard has no habitat overlay, imagery freshness chip, five-year timeline, certification-collision decision or payment receipt - the strip is neither a place on the map nor a contract the player can read.

## What the prompt asks for

- A Biodiversity card with the habitat-strip practice, eligible crops, `habitat-acre-year` unit, rate, five-year term note, per-acre fee, my habitat acres and my credits.
- A habitat map overlay where the strip is a real place on the field, with a text equivalent, hover acres, years enrolled and contract status.
- An imagery-freshness chip with the capture date, and verification that requires fresh remote-sensing evidence.
- An enrollment wizard with eligible fields, acres, fee total, term selector, stacking check and a separate certification-collision row for an existing pollinator-friendly certification.
- A contract detail with status, acre-years, imagery history, verification history, payments, clawback projection and a five-year timeline with the current year highlighted.
- A payment receipt with units × rate, gross, registry fee, net dollars and the NAV effect.
- A stacking and certification panel that explains each overlapping claim or certification in one line, and never auto-decides a certification trade-off.
- Failure and recovery for no habitat practice, stale imagery, duplicate enrollment, ecosystem stacking, pollinator overlap, clawback and contract expiry.
- An AI trace that shows the habitat check, the imagery wait, evidence filing and verification, or the rejection with its enabling step.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Biodiversity card with unit, rate, term, fee, credits | no | partial | no | No ecosystem component exists in `src/_astro/src`; the catalog row is `programs.json:40-57`; the market desk shows `sales.ecosystem` as flat facts only (`market-desk.tsx:731`) |
| Habitat strip on the farm map plus text equivalent | no | no | no | `FarmBoard` draws fields, herds and buildings only (`farm-board.tsx:118-129`); the field tile carries crop, stage and acres (`farm-board.tsx:132-140`) |
| Imagery-freshness chip with capture date | no | partial | no | `order_imagery` (`imagery.ts:26-55`) and `get_imagery_status` (`imagery.ts:75-107`) compute `fresh` and `daysToExpiry`; no component displays them, and stale imagery appears only as a generic alert (`observe-alerts.ts:4404`) |
| Enrollment wizard with term and collision checks | no | partial | no | `ProgramApplicationWizard` covers program, acres and review only (`program-application-wizard.tsx:51-103`); `programPlan` has no term or certification row (`program-plan.ts:112-198`) |
| Fresh imagery required for verification | no | partial | partial | `ecosystemImageryEvidence` requires a current-year unexpired order (`ecosystem-markets.ts:346-357`); without it verification is advisory with +5% uncertainty (`ecosystem-markets.ts:463-488`) - this is never surfaced |
| Contract detail with five-year timeline | no | partial | no | `termYears` and end day are stored (`ecosystem-markets.ts:152-191`); `programTimeline` renders dated fields generically (`program-plan.ts:363-394`); the contract-end deadline is at `observe-alerts.ts:947-964` |
| Payment receipt with NAV effect | no | partial | partial | `settle_ecosystem_credits` returns `paymentCents` (`advanced-systems.ts:2207-2209`); verified credits feed NAV (`scoring.ts:227-234`); the ecosystem slice hardcodes `settlementQuoteCents: 0` (`observe-views.ts:1365-1367`) |
| Stacking and pollinator-certification panel | no | partial | no | `ecosystemStackingConflict` (`ecosystem-markets.ts:288-299`) returns `PROGRAM_CONFLICT`; pollinator-friendly certification exists (`certifications.json:112`) and requires habitat work (`certifications.ts:430-453`) but no overlap check or explanation exists in engine or client |
| AI trace of the cycle | no | no | partial | `DecisionTracePanel` aggregates tool counts and errors by domain (`decision-trace.ts:166-241`); the transcript lists calls, codes and summaries (`RunDetail.tsx:607-620`) |

Legend: yes = the mode has a working, feature-specific path; partial = reachable only through a generic desk, form or trace; no = no mode-specific support.

## Gaps

- The habitat strip has no spatial representation: the map component accepts only fields, herds and buildings (`farm-board.tsx:118-129`), even though refuge and strip acres exist in field state.
- Imagery freshness is invisible: `get_imagery_status` publishes `fresh`, `daysToExpiry` and advice (`imagery.ts:75-107`) but no desk or card consumes them, and `IMAGERY_EXPIRY_WARNING_DAYS` is 2 days (`imagery.ts:84`), so a stale order is discovered at verify time.
- The advisory path is silent: verifying without imagery still issues credits with `measurementAdvisory` and +5% uncertainty (`ecosystem-markets.ts:463-488`), but the UI never says "this used a default instead of filed imagery".
- The pollinator-friendly certification and the habitat program are never compared; the certification engine requires habitat work (`certifications.ts:430-453`) while the ecosystem engine knows nothing about certifications, so the collision the prompt calls out cannot even be explained.
- `habitat-acre-year` and the `$22` per unit price (`programs.json:52`, `:51`) appear in no frontend file; `EngineSlice` prints only fact keys and row counts (`market-depth.tsx:614-638`).
- Biodiversity records project as kind `record` (`records.ts:218-222`) and are excluded from `ProgramsDesk` by `PROGRAM_KIND` (`programs-desk.tsx:29-32`).
- No five-year timeline exists as a text list, and the clawback preview before `cancel_ecosystem_enrollment` is absent (`tools/registry/programs.ts:1691-1812`).
- The glossary has no habitat, imagery, remote sensing or permanence entry (`glossary.ts` has only cover-crop and easement at `:64-68` and `:366-370`).
- `hints.ts` has no imagery or habitat hint (`hints.ts:3-32`), and `suggestions.ts` never proposes refreshing imagery or verifying a strip (`suggestions.ts:97-341`).
- Renewal and expiry are only a deadline row; there is no "contract expired, renew" state in the UI.

## Proposed UX

- **Biodiversity card** (Ecosystem hub row, plus a Guided card when a habitat record exists): `🌼 habitat strip` badge, eligible crops, `habitat-acre-year`, rate per unit, "5-year term - the longest program", per-acre fee, my acres and credits, and a next-step line.
- **Habitat overlay** on the farm map: the strip drawn inside the field rectangle with a legend and a `🌼` marker; the accessible twin is a list ("Field F-12 - 6 ac habitat - year 2 of 5 - verified"). Selecting the strip opens the field's habitat panel with acres, practice history, years enrolled and contract status.
- **Imagery chip:** fresh / expiring / stale with the capture day and a "Refresh imagery" verb; opening it shows the product, the order day, the expiry and the cost.
- **Enrollment wizard:** eligible strips, acres, fee total, term selector, a stacking-check row and a distinct certification-collision row with two plain choices ("Keep pollinator certification" / "Enroll and keep certification if the rules allow").
- **Contract detail:** status chip, acre-years, imagery history (date, fresh/stale), verification history, payments, clawback projection and a five-year text timeline with the current year emphasised.
- **Payment receipt:** `habitat-acre-years × rate`, gross, registry fee, net dollars and `Added to NAV`.
- **Primary flow:** (1) the card shows the strip acres and the unit; (2) the wizard states the five-year term and the collision row; (3) the contract starts and year one fills; (4) the imagery chip turns stale; (5) Refresh imagery then Verify previews the credit; (6) the receipt posts once; (7) the timeline shows years remaining and the exit consequence.

## Data and server needs

- Add a `biodiversity` projection (or extend the `ecosystem` desk slice) with program terms, record status, credits, quote, fee, term end, years remaining and imagery evidence per year.
- Project imagery orders with `productId`, `orderedDay`, `validUntilDay`, `fresh` and `daysToExpiry` (`imagery.ts:70-108`) plus the stale-alert count.
- Publish the `measurementAdvisory` flag and the effective uncertainty on the record so the receipt can label an advisory verification (`ecosystem-markets.ts:472-488`).
- Fix the hardcoded `settlementQuoteCents: 0` and `evidenceLogged: 0` (`observe-views.ts:1365-1367`).
- Expose habitat/refuge acres from field state in the field projection so the map and text list can draw the strip.
- Include pollinator-friendly certification state (`certifications.json:112`) beside the ecosystem record so the collision row can render; the rule itself stays engine-owned.
- Label ecosystem records with program and field instead of kind `record` (`records.ts:218-222`), and add an imagery-expiry deadline.

## Accessibility

- The habitat map has a text equivalent list of strips with acres and status.
- Units are labelled (`habitat-acre-year`, acres, dollars) and use tabular figures.
- Fresh/stale imagery is text plus icon plus colour.
- The five-year timeline is readable as a text list.
- Forms group fields with hints and errors attach to fields.
- Reduced motion stops the map pulse; the overlay remains.

## Player mental model and learnability

- **Prerequisites:** the student knows what a habitat strip is and that remote-sensing imagery can serve as evidence.
- **Likely misconception:** a habitat checkbox is enough. The strip must exist on the map and fresh imagery is required, so the imagery chip must always show its capture date.
- **First success:** enroll one strip and verify one program year with fresh imagery, seeing `habitat-acre-year` units and the dollars on the receipt.
- **Teaching order:** the habitat place on the map, imagery freshness, the five-year term, certification overlap, then payment.
- **Safe practice:** the habitat overlay is inspectable before enrolling, and the wizard states the five-year term before the confirm.

## Usability risks

- **Stale imagery at verify time** - prevention: the freshness chip with the capture date; recovery: a "Refresh imagery" action from the evidence drawer.
- **Pollinator certification colliding silently** - prevention: its own decision row in the wizard, separate from a generic stacking conflict; recovery: "Keep certification" or "Enroll anyway if the rules allow", never an auto-decision.
- **Not seeing the five-year commitment** - prevention: the term note and the timeline; recovery: the exit preview shows the clawback before any confirm.
- **Claiming the same acre-year twice** - prevention: the stacking panel at enrollment; recovery: the other contract is shown.
- **An advisory verification looking like a full one** - prevention: the receipt labels "measurement used a default: -5%" when `measurementAdvisory` is set; recovery: an expander explains what imagery would have changed.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - what will the habitat become?
- **During:** a waiting beat for imagery, then a careful choice about the term.
- **After:** pride when the year verifies; fairness at the certification decision.
- **Peak and ending:** the first verified payment is the peak; the five-year timeline is the ending. Remove bureaucratic dread.

## Juice and feedback moments

- **Imagery captured** (Guided Farm level 2, Manual 1, AI cockpit 0): the habitat overlay sharpens on the map with a freshness date; reduced motion: static overlay; sound: none.
- **Credits verified** (Guided Farm level 3 as a rare milestone, Manual 1, evidence 0): units tick into the receipt and the NAV chip updates, ending exactly on the settled values; reduced motion: final values; sound: soft chime, opt-in.
- **Certification overlap** (Guided Farm level 1 as a decision surface): the collision row appears with two plain options and no default selection; reduced motion: same; sound: none.

## Open questions

- Does a five-year term make sense in a benchmark that may not run five seasons, or should the timeline compress?
- How do we make imagery feel real without pretending to have a satellite?
- Should a pollinator-friendly certification be a blocker or a trade-off the player weighs?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enroll habitat acres and see the unit, rate, term and fee without reading JSON or a tool name.
- [ ] Habitat practice and fresh remote-sensing evidence are required and shown as real records.
- [ ] The five-year term and early-exit clawback are explained before enrollment.
- [ ] A stacking conflict with carbon or water quality is blocked and explained.
- [ ] A pollinator-certification overlap is surfaced as its own decision, not hidden inside a generic conflict.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] The habitat strip is visible on the map and in text form.
- [ ] Contract, imagery history and payments survive the year boundary and are inspectable.

## Core dependencies (out of scope)

- Credit rates, imagery freshness rules, evidence resolution, uncertainty, clawback percentages, NAV valuation and multi-year accounting are engine-owned.
- Remote-sensing evidence generation and the habitat interpretation of intercropping/refuge practices belong to the crop and imagery systems; the UI reports what they provide.
- Certification overlap rules are shared with the certification system; the UI explains the outcome but does not invent the rule.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - certification/program matching
- **Still open** (this report's own Gaps):
  - The habitat strip has no spatial representation: the map component accepts only fields, herds and buildings (`farm-board.tsx:118-129`), even though refuge and strip acres exist in field state. - still open
  - Imagery freshness is invisible: `get_imagery_status` publishes `fresh`, `daysToExpiry` and advice (`imagery.ts:75-107`) but no desk or card consumes them, and `IMAGERY_EXPIRY_WARNING_DAYS` is 2 days (`imagery.ts:84`), so a stale order is discovered at verify time. - still open
  - The advisory path is silent: verifying without imagery still issues credits with `measurementAdvisory` and +5% uncertainty (`ecosystem-markets.ts:463-488`), but the UI never says "this used a default instead of filed imagery". - still open
  - The pollinator-friendly certification and the habitat program are never compared; the certification engine requires habitat work (`certifications.ts:430-453`) while the ecosystem engine knows nothing about certifications, so the collision the prompt calls out cannot even be explained. - _likely addressed - verify_ (wave: "certification/program matching")
  - `habitat-acre-year` and the `$22` per unit price (`programs.json:52`, `:51`) appear in no frontend file; `EngineSlice` prints only fact keys and row counts (`market-depth.tsx:614-638`). - still open
  - Biodiversity records project as kind `record` (`records.ts:218-222`) and are excluded from `ProgramsDesk` by `PROGRAM_KIND` (`programs-desk.tsx:29-32`). - still open
  - No five-year timeline exists as a text list, and the clawback preview before `cancel_ecosystem_enrollment` is absent (`tools/registry/programs.ts:1691-1812`). - still open
  - The glossary has no habitat, imagery, remote sensing or permanence entry (`glossary.ts` has only cover-crop and easement at `:64-68` and `:366-370`). - still open
  - `hints.ts` has no imagery or habitat hint (`hints.ts:3-32`), and `suggestions.ts` never proposes refreshing imagery or verifying a strip (`suggestions.ts:97-341`). - still open
  - Renewal and expiry are only a deadline row; there is no "contract expired, renew" state in the UI. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
