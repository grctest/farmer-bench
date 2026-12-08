# Findings and fixes -- lime-and-pH farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed. Counts: 0 Critical, 0 High, 2 Medium, 3 Low (original audit); after the enhancement pass: 0 Critical, 0 High, 3 Medium, 3 Low (NEW-01 added).

---

## LP-01 (Medium) -- `apply_lime` has no completed-soil-test precondition

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`;
  `src/farmbench/tools/registry/w3-read-tools.ts#recommendLimeTool` (`:298`, `:336`).
- Re-verified: `createLimeWorkOrder` (`:27-226`) never reads `field.soilTests`; `recommend_lime` filters available tests (`w3-read-tools.ts:298-300`) and discloses the field-pH fallback via `basis` (`:336-339`) (source-verified). Note the VRA path already refuses while a precision-grid test is pending (`registry-work-order-lime.ts:317-345`), so the proposed precondition is consistent with existing behaviour; the acknowledgement escape keeps unmeasured use possible.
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
- Re-verified: `LIME_PH_CEILING = 7` (`registry-work-order-lime.ts:22`) is checked only at creation (`:166-172`; VRA at `:347`), while `applyLime` (`soil.ts:719-731`) moves pH toward 6.8 with a positive shift, so pH in (6.8, 7) is lowered (source-verified). Improved fix: clamp the helper so it never decreases pH (`if (soil.ph >= 6.8) return soil;` or `Math.max(soil.ph, ...)`) because `applyLime` is shared by work-order completion (`crop-operations.ts:706`) and VRA zone application (`spatial-nutrients-spray-health.ts:1142`); also re-check the ceiling at completion so a queued order cannot spend lime after pH rose past 7.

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
- Re-verified: `apply_lime` schema exposes `productId`/`product_id`/`product` (`field-work.ts:600-602`), `createLimeWorkOrder` accepts any per-ton `soil_amendment` (`registry-work-order-lime.ts:38-56`), and completion consumes only `lot.productId === 'lime'` then throws when tonnage remains (`crop-operations.ts:663-693`) (source-verified).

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
- Re-verified: plain `lime` routes to `createLimeVraWorkOrders` (`observability-variable-rate.ts:114-151`) while any `lime:<suffix>` returns `UNSUPPORTED_PRODUCT` with `redirect: ['apply_lime']` (`:152-163`) (source-verified).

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
- Re-verified: `LIME_STALE_SEASONS = 3` (`soil-grading.ts:397`), `LIME_STALE_DAYS_WITHIN_HORIZON = round(365 * 0.75) = 274` (`:408-410`) and `limeStaleStatus` defaults `staleAfterDays` to it (`:454`), disclosing `PAYBACK_BEYOND_HORIZON` only when the three-season rule is explicitly requested (`:458-464`) (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium) -- Lime inventory is checked but never reserved, so two queued lime orders can over-book the same tons and the later completion fails settlement

- Severity: Medium (partial mechanic/hidden state: the availability check does not match the consumption check; a queued order can fail after machine and operator time is spent).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` (`:95-109` sums on-hand tons only); `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (`:657-693` consumes at completion and throws on shortfall); `src/farmbench/engine/state/invariants.ts` (`:929-955` reserves inventory for `fertilize_soil` orders only, not `lime_soil`); `src/farmbench/engine/scheduler/index.ts` (`:2494-2510` catches the throw and fails the settlement).
- Why: `createLimeWorkOrder` validates `requestedTons <= availableTons`, but nothing holds those tons: inventory is debited only when the work order completes. Two lime orders created in the same phase (or one lime plus a VRA batch) can each pass against the same lot. The first completion consumes it; the second throws `lime work order ... exceeded reserved inventory`, which the scheduler converts into a failed settlement after the pass was worked. The fertilizer path already prevents this with a reservation invariant, but lime was never added to it, so the asymmetry is easy to miss.
- Exact fix: include open `lime_soil` work orders in the availability check (reserved tons = sum over non-terminal orders of `tonsPerAcre * acres`) and add the same invariant for lime as for fertilizer; alternatively debit/reserve lime at order creation and reconcile at completion. Return a domain code such as `INSUFFICIENT_INVENTORY` with the reserved amount rather than throwing at completion.
- Positive regression: with 10 t on hand and two 6 t lime orders, the second is refused at creation with `INSUFFICIENT_INVENTORY` and the first completes, consuming 6 t.
- Negative regression: cancelling or failing an order releases its reserved tons; a single order that fits still books and consumes exactly its tonnage; fertilizer reservation behaviour is unchanged.

## Enhancement pass summary

Re-derived against current source (no runtime; seed 42 / current ruleset / "standard diversified farm" / 365 days not executed).

| Finding | Disposition | Evidence |
|---|---|---|
| LP-01 | Confirmed (Medium) | `registry-work-order-lime.ts:27-226`, `w3-read-tools.ts:298-300`, `:336-339`, `:317-345` |
| LP-02 | Confirmed (Medium; fix improved to cover the shared helper) | `soil.ts:719-731`, `registry-work-order-lime.ts:22`, `:166-172`, `crop-operations.ts:706`, `spatial-nutrients-spray-health.ts:1142` |
| LP-03 | Confirmed (Low) | `field-work.ts:600-602`, `registry-work-order-lime.ts:38-56`, `crop-operations.ts:663-693` |
| LP-04 | Confirmed (Low) | `observability-variable-rate.ts:114-163` |
| LP-05 | Confirmed (Low) | `soil-grading.ts:397-410`, `:443-464` |
| NEW-01 | New (Medium) | `registry-work-order-lime.ts:95-109`, `crop-operations.ts:657-693`, `invariants.ts:929-955`, `scheduler/index.ts:2494-2510` |

Counts: 5 confirmed, 0 corrected, 0 invalidated, 1 new. No proposed fix was found to regress another consumer without mitigation: LP-02's helper change is shared by VRA zone application and must be tested there, and NEW-01's reservation should mirror the existing fertilizer invariant rather than invent a second mechanism.
