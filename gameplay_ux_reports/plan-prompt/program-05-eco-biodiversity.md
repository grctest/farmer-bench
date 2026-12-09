# Biodiversity ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-05-eco-biodiversity.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Ecosystem tools and imagery tooling exist, but the dashboard has no habitat strip on the map, no imagery-freshness chip, no five-year timeline and no certification-collision decision, so the habitat story cannot be played or inspected.

## What the prompt asks for

- Enroll habitat-strip acres with practice, eligible crops, term, per-acre fee and `habitat-acre-year` unit explained.
- Verify from fresh remote-sensing imagery, with freshness visible and stale imagery refused.
- Teach the five-year permanence term and the early-exit clawback.
- Block carbon/water-quality stacking on the same acre-year and surface a pollinator-certification overlap as its own decision.
- Let the habitat strip be a real place on the farm map that can be seen, expanded or retired.
- An AI trace of habitat check, imagery wait, evidence filing and verification, or a specific rejection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Biodiversity card with habitat acres, unit, rate, term | no | no | no | No ecosystem surface; `get_ecosystem_markets` prose only |
| Habitat strip visible on farm map | no | no | no | `FarmBoard` / `FarmMap` draw fields from `context.fields` only; no habitat overlay or text list |
| Fresh imagery evidence chip | no | partial | no | Imagery tools are in the tool catalog; no imagery record or freshness in `TurnContext` |
| Enroll with term/fee/stacking preview | no | partial | no | `enroll_ecosystem_market` / `enroll_ecosystem_market_season` forms |
| Five-year timeline and clawback | no | partial | no | `cancel_ecosystem_enrollment` result text; no timeline |
| Pollinator-certification collision decision | no | partial | no | Certification tools and `PROGRAM_CONFLICT` refusals; no collision panel |
| Payment receipt and NAV effect | no | partial | no | `settle_ecosystem_credits` inbox text |
| AI trace of imagery-based verification | no | no | partial | `AIScreen` logs / `RunDetail` transcript tool names |

## Gaps

- No habitat representation: `view-model.ts` projects `context.fields` only, and nothing carries a strip geometry, acres or contract status.
- No imagery record is projected; a stale-evidence claim is invisible until the tool refuses.
- `GameScreen` has no Ecosystems card; the tools live behind `ToolIndexDialog`.
- The pollinator-certification overlap never appears as a named conflict with a keep/enroll choice.
- Credits, fees and NAV effects are journal prose, with no receipt.

## Proposed UX

- **Biodiversity card** in the Ecosystem hub: practice badge (`habitat strip`), eligible crops, measurement badge (`remote sensing`), unit `habitat-acre-year`, rate, five-year note, fee, my habitat acres and credits.
- **Habitat overlay on the farm map:** a small strip drawn inside the field rectangle with a legend; a text list below ("River Bottom 80 - habitat strip 6 ac - enrolled year 1 of 5"). Selecting it opens the contract.
- **Enrollment wizard:** eligible fields, acres, fee total, short-term vs five-year term, stacking-check row and a certification-collision row with `Keep certification` / `Enroll anyway if allowed` (enabled only by the engine answer).
- **Contract detail:** status, acre-years, imagery history (captured day, fresh/stale), verification history, payments, clawback projection and a five-year text timeline.
- **Evidence drawer:** `Request fresh imagery` action, imagery status, habitat practice status, with the enabling screen linked.
- **Payment receipt:** units × rate, gross, registry fee, net dollars and NAV effect.
- **Primary flow:** notice the card → open the map and confirm the strip → request imagery → enroll with the collision decision shown → verify when fresh → read the receipt.

## Data and server needs

- Extend the `ecosystem` projection with habitat-strip geometry/acres per field and contract `termYears`.
- Add an `imagery` projection per field: last capture day, freshness state, source tool and whether it satisfies the program.
- Expose certification overlaps as structured conflicts (`{certificationId, fieldId, programId, resolutionOptions}`) rather than a bare `PROGRAM_CONFLICT`.
- Return structured `details` for verify/settle (units, rate, fee, net, NAV delta).
- Keep imagery generation internals and hidden draws out of the payload.

## Accessibility

- The habitat map always has a text-equivalent list of strips with acres and status.
- Units labelled (`habitat-acre-year`, acres, dollars) with tabular figures.
- Fresh/stale is text plus icon plus colour; the five-year timeline reads as a text list.
- Forms group fields with hints and attach errors to fields; the overlay pulse stops under reduced motion.

## Acceptance criteria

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
