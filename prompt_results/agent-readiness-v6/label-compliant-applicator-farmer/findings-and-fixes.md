# Findings and fixes

## LA-1 (High) — Caller `bufferM` replaces the product label setback

- **Where:** `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` (product label override at 395-399); `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (buffer inputs at 456-458).
- **Why:** `productLabel.bufferM` is overwritten by `legal.bufferM` when supplied. `sprayLegalContextWithBuffer` accepts `bufferMRequired`/`zoneBufferM`/`requiredBufferM` from the raw tool args. The label buffer is a statutory minimum; a ticket setback may only raise it.
- **Effect:** A caller can pass `bufferMRequired: 0` and waive the product's buffer whenever `distanceToSensitiveM` is absent or caller-supplied. The buffer gate then always passes. Prior L-02 remains open.
- **Fix:** Use `Math.max(label.bufferM, legal.bufferM ?? 0)` and reject a caller buffer below the label floor with a specific code.
- **Positive regression:** product with 30 m buffer + caller `bufferMRequired: 0` → the 30 m setback still blocks a 10 m distance.
- **Negative regression:** caller `bufferMRequired: 50` with 40 m distance blocks; with 60 m distance passes.

## LA-2 (Medium) — Advertised standard mode is unreachable; strict is the default

- **Where:** `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy` (307-318); `spray_field` description (`field-work.ts:375`).
- **Why:** With no `labelPolicy` configured the function returns `true` (strict). No public argument or tool sets `labelPolicy`; `strict` can only add strictness.
- **Effect:** The description tells the agent a pollinator/max-rate/high-wind pass will book with a violation, but it is hard-blocked by default. An agent planning around priced violations is wrong-footed.
- **Fix:** Default to `standard` (matching the text and `BLOCKING_LABEL_REASONS`) and require an explicit strict policy, or publish the strict default in the tool description and label table.
- **Positive regression:** default run books a pollinator-hazard pass with a priced warning, as described.
- **Negative regression:** `strictLabelMode: true` blocks it with `LABEL_VIOLATION`.

## LA-3 (Medium) — Activation does not re-derive harvest day / hours since application

- **Where:** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (legal context at 700-720).
- **Why:** Creation derives harvest day from a pending harvest order and hours since application from `field.rei.untilTick`; activation only reads caller args. Plant-back and distance are re-derived in the checker, but these two are not.
- **Effect:** A queued spray order can be activated after the farm state changed (a harvest order now due inside PHI, or an active REI) without those cuts being re-evaluated at activation. The REI entry gate is separate and still blocks people, and harvest enforces PHI, so the exposure is bounded.
- **Fix:** Build the activation legal context with the same `sprayLegalContextWithBuffer` derivation used at creation.
- **Positive regression:** create a legal order, then create a harvest order due inside PHI; activation blocks with `LABEL_VIOLATION`.
- **Negative regression:** unchanged state still activates.

## LA-4 (Low) — L/acre flows through lb/acre-named fields

- **Where:** `src/farmbench/engine/application-constraints.ts#protectionProductLabel` (804-812); `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` (`rateLbPerAcre: input.rateLPerAcre`).
- **Why:** `ProtectionLabel.maxRateLPerAcre` (L/ac) is assigned to `maxRateLbPerAcre`, and the public `rate_l_ac` is passed as `rateLbPerAcre`.
- **Effect:** Numerically consistent today because all crop-protection products are priced per L, but a future lb/ac product would be compared against an L/ac ceiling (roughly a 2.2× mass/volume error for water-density products).
- **Fix:** Rename to `maxRatePerAcre`/`ratePerAcre` with an explicit unit field, or convert at the boundary.
- **Positive regression:** an L/ac product and a lb/ac product each compare in their own unit.
- **Negative regression:** existing per-L products keep identical pass/fail.

## LA-5 (Low) — Blocking taxonomy is wider than documented

- **Where:** `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (246), `#STRICT_BLOCKING_LABEL_REASONS` (261).
- **Why:** `CROP_UNLABELED` is in the standard set and nine reasons are in the strict set.
- **Fix:** Document the full sets in the tool description and `get_crop_protection_label` output.
- **Positive regression:** status output lists every reason with its mode.
- **Negative regression:** unknown products still block.

## LA-6 (Low) — `bufferM` means two different things

- **Where:** `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (456-464).
- **Why:** `bufferM`/`buffer_m`/`buffer` are read as distance to sensitive area, while `bufferMRequired`/`zoneBufferM`/`requiredBufferM` are the required setback.
- **Fix:** Drop the ambiguous aliases or give them distinct names.
- **Positive regression:** each argument has one documented meaning.
- **Negative regression:** legacy aliases still normalize to their documented target.

## LA-7 (Low) — `reiEntryOutcome` has no production caller

- **Where:** `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` (457).
- **Why:** the activation handler inlines `reiEntryBlocked` + `reiOverrideConsequence`.
- **Fix:** Route the handler through `reiEntryOutcome` or delete it.
- **Positive regression:** one call site and one tested outcome.
- **Negative regression:** an unacknowledged entry still yields the blocked consequence.
