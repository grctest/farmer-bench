# Findings and fixes - lime-and-pH farmer

Ranked, source-verified against current source. No runtime probe.

Counts: **Critical 0, High 0, Medium 4, Low 1**.

Prior ids (LIME-*, LP-*) were historical hints. LP-01 re-derives as **partially resolved**: `LIME_AUDIT_HORIZON_DAYS` and `LIME_STALE_DAYS_WITHIN_HORIZON` exist, but the three-season disclosure remains unreachable from any caller (F-LP-05).

---

## F-LP-01 - Lime can be booked and recommended with no completed soil test (Medium, prior LP-03)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` (`:31-259`; `soilTestResultAvailable` is imported but used only for the pending precision-grid check in `#createLimeVraWorkOrders`, `:363-372`); `src/farmbench/tools/registry/w3-read-tools.ts#recommend_lime` (`:266-345`, field-pH fallback at `:314-340`).
- Why: the persona's edge is pH correction from testing, but `apply_lime` accepts a caller rate with no test at all (or a stale one), spending inventory and machine cost against an unverified pH, and `recommend_lime` silently prices from field pH when no completed test exists. The only test-related refusal is a *pending* grid test.
- Exact fix: in `createLimeWorkOrder`, require an available soil test for the field (optionally within N days) and return `SOIL_TEST_REQUIRED` with `enablingTool: 'soil_test'` and the latest tested pH otherwise; have `recommend_lime` do the same instead of falling back.
- Positive regression: a field with no completed test is refused by both tools; after `soil_test` completes they proceed.
- Negative regression: a field with an available test books unchanged, and a pending grid test still refuses the VRA path.

## F-LP-02 - Multi-zone lime plan is not atomic and still reports `OK` (Medium, prior LP-02)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry-work-order-lime.ts#createLimeVraWorkOrders` (`:322-455`).
- Why: zones are booked sequentially into `nextState`, each order committing work orders and inventory claims, and a later zone's refusal does not undo earlier ones. The function returns `code: 'OK'` with a per-zone summary even when some zones failed, so an agent that asked for one plan can get a partial plan with committed inventory and a success envelope.
- Exact fix: pre-validate every zone (known zone, pH below the ceiling, tons > 0, total inventory, spreader capability), then book all orders or none; or return a non-OK `PARTIAL_PLAN` code that names the failed zone.
- Positive regression: one invalid zone books zero orders and returns the offending zone with its enabling tool.
- Negative regression: an all-valid plan books one order per zone with the same total tonnage.

## F-LP-03 - `expectedPhDelta` ignores the treated share of a zone-scoped order (Medium)

- Evidence class: source-verified.
- Exact location: `registry-work-order-lime.ts:207-212` versus completion `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (`:749-761`).
- Why: the estimate runs `applyLime(field.soil, effectiveRate)` over the whole field, while completion applies `tonsPerAcre * (order.acres / field.acres)`. For a quarter-field zone the advertised pH step is four times the real one, and that number is what the agent uses to size the spend.
- Exact fix: compute the estimate on `effectiveRate * (acres / field.acres)` and disclose `treatedAcres`.
- Positive regression: a 40-acre zone on 160 acres reports a quarter of the whole-field delta, matching the post-completion pH.
- Negative regression: a whole-field order reports exactly the delta it delivers.

## F-LP-04 - Lime inventory is checked at booking but never reserved, so two orders can commit the same tons (Medium)

- Evidence class: source-verified.
- Exact location: `registry-work-order-lime.ts:101-119` (availability read only), completion `crop-operations.ts:713-740` (throws when tons are short).
- Why: two orders each sized against the same inventory both pass the booking check because no reservation is written. The later completion finds the tons gone and fails its settlement (the scheduler records the fault on the order instead of throwing out of the run), leaving a booked, machine-bound order that can never settle.
- Exact fix: reserve the tons on the work order (or a persisted reservation) at booking, release them on cancel, and check the available-minus-reserved total.
- Positive regression: a second order above the unreserved tons is refused at booking with the remaining tonnage.
- Negative regression: one order still books and consumes exactly its tons.

## F-LP-05 - The three-season staleness rule and its horizon disclosure are unreachable from callers (Low, prior LIME-05)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/soil-grading.ts#limeStaleStatus` (`:443-506`).
- Why: `paybackBeyondHorizon`/`disclosure` require `input.staleAfterDays === LIME_STALE_DAYS`, and no caller in `src/` passes `staleAfterDays` (verified by search). Every live read therefore uses the 274-day within-horizon default without saying so, and the published three-season rule is never shown.
- Exact fix: always include `staleWindowDays` and the disclosure in the returned staleness record (or have the field-status read pass the three-season window).
- Positive regression: a field limed 100 days ago reports which window was used.
- Negative regression: the 3% yield drag at day 275 is unchanged.

---

## Not filed (checked and cleared)

- Product crash on a non-lime amendment: booking accepts any per-ton soil amendment while completion consumes literal `lime`, but the shipped catalog has exactly one per-ton soil amendment (`lime`), so the path is unreachable today (latent only).
- pH ceiling, spreader kit gate, rate bounds, zone-acre bounds, treated-share scaling at completion, one-time nitrate credit, and class ceiling separate from pH: source-verified as wired.
