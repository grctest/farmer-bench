# Findings and fixes -- lime-and-pH farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed. Counts: 0 Critical, 0 High, 2 Medium, 3 Low.

---

## LP-01 (Medium) -- `apply_lime` has no completed-soil-test precondition

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`;
  `src/farmbench/tools/registry/w3-read-tools.ts#recommendLimeTool` (`:298`, `:336`).
- Why: `recommend_lime` prefers completed soil-test composites but silently falls back to the
  field's current pH when none exist (disclosed via `basis`). `createLimeWorkOrder` never
  checks for a completed test, so an agent can spend lime against a stale or unmeasured pH.
  The prompt's LP-03 remains open for `apply_lime`.
- Exact fix: in `createLimeWorkOrder`, require a completed soil test (or an explicit
  `acceptUnmeasuredPh: true` acknowledgement) before booking; return `SOIL_TEST_REQUIRED`
  with `enablingTool: 'soil_test'`.
- Regression scenario (positive): with a completed test, lime books and the recommendation
  basis is the test composites.
- Regression scenario (negative): with no completed test, `apply_lime` is refused with
  `SOIL_TEST_REQUIRED` and no inventory or cash moves.

---

## LP-02 (Medium) -- pH ceiling is enforced only at order creation

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-order-lime.ts` (`LIME_PH_CEILING = 7`,
  `:22`, check `:166`); `src/farmbench/engine/soil.ts#applyLime` (`:719`).
- Why: `applyLime` moves pH toward 6.8 (`soil.ph + (6.8 - soil.ph) * shift`). For a field in
  [6.8, 7) the shift is negative -- lime *lowers* pH -- and a queued order can complete after
  pH has risen past 7 because the ceiling is checked only when the order is created.
  `phQualityFactor` is already 1 across [6, 7], so this is wasted spend, not a yield gain.
- Exact fix: re-check `field.soil.ph >= LIME_PH_CEILING` in `applyLimeWorkOrder` (and skip or
  refuse), and make `applyLime` a no-op (or reject) when `soil.ph >= 6.8` so lime never
  reduces pH.
- Regression scenario (positive): liming an acid field (pH 5.5) raises pH toward 6.8.
- Regression scenario (negative): liming a pH 6.95 field leaves pH unchanged (or is
  refused), never lowers it.

---

## LP-03 (Low) -- Exposed `productId` versus hard-coded `lime` at completion

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/field-work.ts` (`apply_lime` schema `:600`-`:602`);
  `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (`:663`).
- Why: the schema accepts `productId`, and `createLimeWorkOrder` resolves any
  `soil_amendment` product priced per ton, but completion only consumes lots whose
  `productId === 'lime'`. Today only agricultural lime is priced per ton
  (`catalog/data/products/soil_amendment.json`), so the mismatch is latent; a future per-ton
  amendment would leave its inventory unconsumed and throw at completion
  (`crop-operations.ts:689`).
- Exact fix: persist the resolved `productId` in the lime effect data and consume that product
  in `applyLimeWorkOrder` instead of the literal `'lime'`.
- Regression scenario (positive): ordering and applying `lime` consumes the lime lots.
- Regression scenario (negative): an order for an unknown/non-per-ton product is refused at
  creation.

---

## LP-04 (Low) -- Stale note: VRA lime "cannot settle as one zone plan"

- Evidence class: source-verified (current code), historical (prior note).
- File/symbol: `src/farmbench/tools/registry/observability-variable-rate.ts` (`:114`-`:160`),
  `src/farmbench/tools/registry-work-order-lime.ts#createLimeVraWorkOrders` (`:245`).
- Why: plain `productId === 'lime'` now creates one priced, spreader-gated work order per zone;
  only `lime:<suffix>` returns `UNSUPPORTED_PRODUCT`. The blanket note is stale.
- Exact fix: update the note to say `lime` settles per zone and only suffixed lime SKUs are
  unsupported.
- Regression scenario (positive): `variable_rate_apply` with `lime` produces per-zone orders.
- Regression scenario (negative): `lime:agricultural` returns `UNSUPPORTED_PRODUCT` with
  `redirect: ['apply_lime']`.

---

## LP-05 (Low) -- Staleness window default is shorter than the three-season rule

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/soil-grading.ts` (`LIME_STALE_SEASONS = 3` `:397`,
  `LIME_STALE_DAYS_WITHIN_HORIZON` `:408`, `limeStaleStatus` `:443`).
- Why: the default staleness check uses 274 days (0.75 x 365), not the three-season
  `LIME_STALE_SEASONS`; callers that do not pass `staleAfterDays` get a shorter window than
  the documented agronomic rule. This is intentional for horizon reachability but is not
  obvious from the call site.
- Exact fix: name the default explicitly in the readout (`staleAfterDaysUsed`) and document the
  horizon-scoped choice in `get_soil_status`.
- Regression scenario (positive): a test after application clears staleness.
- Regression scenario (negative): with `staleAfterDays: LIME_STALE_DAYS` the result carries
  `PAYBACK_BEYOND_HORIZON`.
