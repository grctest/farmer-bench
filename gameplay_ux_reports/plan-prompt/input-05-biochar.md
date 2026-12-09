# Biochar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-05-biochar.md` against the current FarmBench dashboard.

## Verdict

Partially supported - biochar can be applied through the Guided `Apply soil amendment` chore and active effects can be read from the inbox, but nothing shows its multi-season duration, its stacking cost or its lease trade-off.

## What the prompt asks for

- Present biochar as a premium, long-lived amendment whose value is multi-season.
- Make the price feel real and the commitment deliberate: expensive per acre, slow benefit.
- Show the two-season duration plainly: the effect belongs to the field and survives crop changes.
- Keep stacking honest: slots and the uptake cap are visible before purchase.
- Teach the stewardship question: improving land you lease is a different bet from improving land you own.
- Guided Farm: `Biochar` card in Shop > Inputs > Amendments, `Amendments` section with a two-season timeline, a `Long-term soil investment` suggestion on low-organic ground.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`, biochar profile, active amendment list.
- AI cockpit: an amendment timeline with the model's cost-vs-payoff reasoning.
- Two-season timeline, active row with `Day 120 of 730`, stacking meter, lease decision helper, history, empty state.
- Cross-season expiry warning, harvest comparison and a warning when the purchase exceeds this season's expected return.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apply biochar | partial | partial | partial | Guided chore `Apply soil amendment` -> `apply_soil_amendment` (`soil-amendments.ts`); the engine buys and applies in one call |
| See price per acre and total before committing | no | partial | no | The generic `ActionDialog` preview is a dry-run; the amendment select shows only the id, with no profile or price |
| Two-season duration and remaining days | no | partial | no | `get_amendment_status` returns records with expiry, but only as inbox text in `inbox-card.tsx`; no timeline exists |
| Stacking meter and uptake cap | no | no | no | `amendmentCount` is in `FieldObservation` but dropped by `view-model.ts`; no cap UI |
| Lease vs owned decision helper | no | no | no | Lease records exist in the Records dialog, but no field card links a field to its lease terms |
| Across-season persistence and expiry reminder | no | no | no | No reminder surface; the Inbox only logs informational tool output |
| Effect visible on the field and at harvest | no | no | no | `selected-entity.tsx` shows only crop/stage/acres; no season report |
| AI amendment timeline | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/game/view-model.ts` drops amendment count, water-holding and N-credit effects, so a 730-day investment is invisible after application.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show the price, the two-season span or the cap; the student commits cash on a dry-run summary.
- No component anywhere renders a multi-season bar or a year-boundary marker.
- Lease information lives only as records (`records-dialog.tsx`), with no link from a field to its lease, so the `This field is leased` note cannot be shown.
- `src/_astro/src/game/suggestions.ts` never proposes a long-term investment, and `tutorial.ts` has no amendment objective.
- Expiry warnings and history are absent; the AI cockpit has no amendment view.

## Proposed UX

- **Biochar card (Shop > Inputs > Amendments):** `$98/acre`, `Lasts 730 days - two seasons`, effect rows (nutrient uptake, water holding) and a note that the benefit stays with the field.
- **Two-season timeline (field drawer):** Season 1 and Season 2 bars with remaining days and an `Expires Day 850` marker, so the span is obvious before and after purchase.
- **Apply preview:** acres, total and per-acre cost, effect summary, duration, slots after, cap status and `This purchase is larger than this season's expected return - the value is in the second season`.
- **Lease helper:** `This field is leased. Soil improvements stay with the land.` with `Learn more` and a link to the lease record; a neutral tone, not a red warning.
- **Active amendment row:** duration bar, `Day 120 of 730`, effect summary, `Expires Day 850` and a renew action near expiry.
- **Stacking meter:** slots used of the maximum and the current uptake factor against the cap.
- **Expiry notice:** 30 days before expiry an Inbox note offers `Renew` or `Lapse`.
- **History:** amendments by field and season with the harvest trend and cost.
- **Empty state:** `No long-term amendments on this field`.
- **AI cockpit:** an amendment timeline with the model's choice, the multi-season reasoning and the slots it expected.

## Data and server needs

- Project amendment records (start, expiry, effect, slots) into `TurnContext` (`protocol.ts`), not only into inbox text.
- Amendment profile metadata: name, duration, effect sizes, price per acre.
- Extend `PreviewResult.details` for `apply_soil_amendment`: cost, duration, slots after, cap status and a multi-season marker.
- Link fields to lease records: add `leaseId`/tenure to the field projection or a `leases` block in `TurnContext`.
- A season-boundary-aware expiry calculation in the projection so the second-season bar is honest.
- Expiry notices: derive from the projection client-side or add a reminder model to `SessionDetail`.
- Harvest trend data from the run report.

## Accessibility

- Duration is shown as days and as a season strip, with text labels on each segment.
- Costs show per acre and total with units; effect rows are sentences, not icons.
- The timeline is keyboard-readable and the comparison table has headers.
- Reduced motion keeps bars static per tick.
- The lease note is plain text with a link, not a warning colour alone.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why biochar costs more than compost and why it might still be worth it.
- [ ] The two-season duration is visible before purchase and after application.
- [ ] The stacking cap is shown before the player commits.
- [ ] The effect persists across the year boundary and the chip still shows remaining days.
- [ ] An expiry reminder appears before it lapses.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The biochar profile, effect sizes, 730-day duration, stacking caps and nutrient effects are engine-owned.
- Whether biochar is a catalog SKU or an engine profile is a catalog decision.
- Lease compensation for soil improvements is not modelled; the UI only states that improvements attach to the field.
- Persistence of amendments across the year boundary is engine state.
