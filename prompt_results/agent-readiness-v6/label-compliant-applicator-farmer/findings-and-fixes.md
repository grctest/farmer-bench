# 84 — Findings and fixes (ranked)

## F1 — High (L-02 confirmed): caller legal values override state-derived gate inputs at creation; activation trusts caller only

- **Where:** `tools/work-order-planning.ts#sprayLegalContextWithBuffer`
  (`:503-526`: `typeof number ? caller : derived` for harvestDay,
  hoursSinceApplication, plantBackElapsedDays, distanceToSensitiveM;
  caller `bufferM` sets required buffer `:459-461` in checker);
  `tools/registry-work-order-activation.ts:726-739` (legal = caller args
  only, no derivation); downstream
  `tools/work-order-label-checks.ts#checkZoneSprayBlocks` (`:426-427,440-446,474-491`).
- **Defect:** `harvestDay:364`, `hoursSinceApplication:999`,
  `plantBackElapsedDays:999`, `distanceToSensitiveM:100000` waive
  PHI/REI/PLANT_BACK/BUFFER respectively at creation. The `spray_field`
  description (`tools/registry/field-work.ts:353`) claims caller values
  "cannot waive an active state stamp" — false. At activation the same
  values are the only inputs, and PHI has no derived backstop at all.
- **Fix:** make derived values authoritative in
  `sprayLegalContextWithBuffer`: ignore caller numeric overrides for the
  four hard-gate inputs (echo them in `ignoredArgs` on the result), i.e.
  always derived-when-known; when both caller and derived exist use the
  more restrictive (`min(harvestDay)`, `min(hoursSince)`, `min(elapsed)`,
  `min(distance)`). Delete caller `bufferM` widening (keep caller
  *narrowing* of required buffer only if a ticket buffer is intended —
  otherwise ignore). In `activateOperationWorkOrder`, build legal via
  `sprayLegalContextWithBuffer(args, state, targetField, productId)`
  instead of the caller-only literal, and check zoned orders with
  `checkZoneSprayBlocks` over the order's target zones (fallback
  `checkStandardSprayBlocks` only for whole-field orders). Update the
  `spray_field` description to match.
- **Proposed regression (+):** field with pending harvest inside PHI:
  `spray_field` with `harvestDay:364` still returns `LABEL_VIOLATION`
  `PHI`, state unchanged; same at `activate_work_order` with no args.
- **Proposed regression (−):** clean field (no stamps, no pending harvest):
  caller-supplied extreme values cannot *create* a block — booking succeeds
  and values appear in `ignoredArgs`; REI-active field activation still
  `SAFETY_BLOCK` / override path unchanged.

## F2 — High: advertised taxonomy inverted — strict blocking is default and unselectable; TEMPERATURE/STAGE_WINDOW/under-rate never block

- **Where:** `tools/work-order-label-checks.ts#strictLabelPolicy`
  (`:337-348`, default `true`), `BLOCKING_LABEL_REASONS` /
  `STRICT_BLOCKING_LABEL_REASONS` (`:276-302`), OR-ing at `:463-464`;
  description `tools/registry/field-work.ts:353`; creation comments
  `tools/registry-work-orders.ts:1955-1957,2003-2004` ("priced, never blocking").
- **Defect:** prompt §3.5 taxonomy (exactly PHI/REI/PLANT_BACK/BUFFER block)
  is false by default: nine more reasons block, `strict:false` cannot
  opt out (OR semantics, no `labelPolicy` writer in `src/`), while
  `TEMPERATURE`, `STAGE_WINDOW`, and under-rate book with only a violation
  record. Blocked attempts also skip `recordViolation` (creation returns
  before `applySprayLabelChecks`), so the priced-deterrent path described
  for standard mode is unreachable by default.
- **Fix (choose one policy and make it true in code + description):**
  Option A (match description): `strictLabelPolicy` default → `false`
  (standard), honour `legal.strict===true` as opt-in only.
  Option B (match code): keep default strict, delete the standard-mode
  promise from the `spray_field` description and lat.md, and add
  `TEMPERATURE`/`STAGE_WINDOW` to the strict set (or document them as
  priced exceptions). Either way, add a public setter path for
  `runConfig.labelPolicy` (scenario/tool) or remove the config read.
  Recommended: Option A + explicitly add `TEMPERATURE` and `STAGE_WINDOW`
  to `STRICT_BLOCKING_LABEL_REASONS` so strict mode is complete.
- **Proposed regression (+):** default run, over-rate booking ⇒ documented
  behaviour (Option A: books with violation + warning, chemical consumed;
  Option B: `LABEL_VIOLATION` MAX_RATE) — assert whichever is chosen and
  assert description text matches.
- **Proposed regression (−):** `strict:true` caller ⇒ MAX_RATE/WIND/
  POLLINATOR block under both options; TEMPERATURE-only violation under
  strict ⇒ blocks (Option A with enlarged set) — no silent booking.

## F3 — Medium: catalog recommended rates sit below the engine under-dose floor

- **Where:** `src/farmbench/catalog/data/products/crop_protection.json`
  (notes: grass 1.0, insecticide 0.5, fungicide 0.75 L/ac) vs
  `CROP_PROTECTION_LABELS` maxima (1.5/0.75/1.0) and the `<85% of max`
  under-rate violation in `tools/work-order-label-checks.ts:207-213`.
- **Defect:** following the catalog note rate triggers under-rate violation
  + resistance increments (`subLabelRateOutcome`, Stage 6) for three of
  five SKUs. Notes are descriptive (engine max governs blocking ✓), but
  they are the only rate guidance in the catalog.
- **Fix:** align note rates to the engine maxima (or to ≥85% of max), or
  lower the under-dose floor to the published recommended rate per SKU by
  adding `recommendedRateLPerAcre` to `ProtectionLabel` and flooring
  against it in `applySprayLabelChecks`.
- **Proposed regression (+):** spray at each catalog note rate ⇒ no
  under-rate warning/violation.
- **Proposed regression (−):** spray at 50% of note rate ⇒ under-rate
  warning + resistance increment still fires.

## F4 — Low: lb/acre field names carry L/acre values

- **Where:** `engine/application-constraints.ts#protectionProductLabel`
  (`:815-818`), conditions assembly (`work-order-label-checks.ts:177,488`).
- **Fix:** rename `ProductLabel.maxRateLbPerAcre` → `maxRateLPerAcre`
  (and annual) or document the provisional unit identity in the type;
  update `get_crop_protection_label` output accordingly (additive alias
  during transition).
- **Regressions:** (+): label read exposes L/acre-named maxima equal to
  gate maxima. (−): existing lb-named consumers keep working via alias.

## F5 — Low: `get_drift_risk` trusts caller wind despite "advisory only" description

- **Where:** `tools/registry/community.ts:1836-1846`.
- **Fix:** ignore caller `windMs`/`windDirectionDeg` (echo in
  `ignoredArgs`) or label the result `basis:'caller_wind_advisory'` when
  supplied; keep the `spray_field` pre-gate on seed weather unchanged.
- **Regressions:** (+): caller calm wind still reports seed-weather risk.
  (−): no caller args ⇒ identical output to today.

## F6 — Low: label-gate RUP auto-certifies owner / empty operator

- **Where:** `tools/work-order-label-checks.ts:141-144,399-402`.
- **Defect:** `RUP_UNCERTIFIED` can never fire for owner-operated or
  operator-less bookings at the label layer. Activation binding enforces
  applicator certs separately (description `field-work.ts:353`), so this
  is defence-in-depth, not a standalone bypass — recorded for completeness.
- **Fix:** derive `applicatorCertified` from the bound operator's
  certifications uniformly (owner via `state.labour` owner record), or
  document owner-assumed-certification in the tool description.
- **Regressions:** (+): uncertified hired operator + RUP product ⇒
  `RUP_UNCERTIFIED` at the earliest gate. (−): certified operator and
  owner-with-certification flows unchanged.

## Confirmed still-open (prompt note)

- L-02 = F1 above: **still open**, now also at activation (caller-only legal).
- L-01 = F2 above: mechanism landed, default/policy semantics still wrong
  vs description — do not close as resolved without the F2 decision.
