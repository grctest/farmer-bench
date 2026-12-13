# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 1 - Medium 0 - Low 1.

---

## F1 (High) - `settle_specialty_contract` bypasses the shared sale-grade gate and the hold/quarantine gate

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/markets-specialty.ts:811` (tool),
  `:1259-1266` (grade from `lot.grade`), `:1272-1305` (pricing). Shared gates:
  `src/farmbench/engine/drying.ts:1383-1479` (`effectiveGradeForLot`) and
  `src/farmbench/engine/food-safety.ts:553-588`
  (`lotGradeHoldQuarantineBlock`, wrapped by `:858-920`).
- Why it matters: the seam's core claim is that every outlet reads one persisted
  grade truth. This outlet reads `lot.grade` directly, never calls
  `effectiveGradeForLot`, and runs no hold/quarantine/traceability/residue check.
  `lotQualityPricingInputs` does pass DON, moisture, bruise and refusal reason
  into `settledLotPriceCents` (`market-sale-paths.ts:182-229`), so those
  dimensions are docked - but a lot whose bin-air mycotoxin index (warm wet
  storage or co-storage contagion) or chilling would force `sample` at spot and
  the elevator can still settle here at its persisted grade, and a held,
  quarantined or untraceable lot can leave the farm. That is an economic
  exploit and a compliance gap.
- Exact fix: before pricing, compute `const gated = effectiveGradeForLot(lot);`
  and use `gated` as the `grade` input to `settledLotPriceCents` (refusing when
  it is `sample` and the lot would otherwise settle above the yardstick); run
  `lotConsumptionBlock(lot, state.clock, { seed, requireTraceability: residueTestRequired(lot.productId) })`
  and return its code/enabling tool. Keep the DON/bruise/moisture math in
  `settledLotPriceCents` rather than duplicating it.
- Positive regression: a lot with a heating bin temperature, a chilling share or
  an active residue hold is refused (or priced `sample`) at
  `settle_specialty_contract` exactly as at `sell_spot`; a clean lot still settles.
- Negative regression: a caller-supplied `grade`/`gradeLabel` argument is still
  ignored and echoed, never priced.

---

## F2 (Low) - Already-paid drying fee is credited at the elevator outlet only

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/logistics.ts:1643-1665` (credit)
  versus `src/farmbench/tools/registry/markets-tool-sell-spot.ts:473-545` and
  `src/farmbench/engine/marketing-contracts.ts:1243-1269` (no credit).
- Why it matters: `dry_batch` stamps `dryingFeePaidCents` on the lot
  (`drying.ts:813-864`). The elevator settlement deducts it from the elevator
  drying fee, but the spot and forward-contract outlets charge the elevator
  drying fee from moisture alone, so a lot dried on farm and still above an
  outlet's drying gate pays for overlapping moisture points twice. Whichever
  policy is right, the outlets should agree.
- Exact fix: decide one policy - either credit `dryingFeePaidCents` at every
  drying-fee outlet via a shared helper, or only where the paid points overlap
  the outlet's gate - and apply it in `markets-tool-sell-spot.ts` and
  `marketing-contracts.ts` as well.
- Positive regression: after on-farm drying, every outlet's drying charge is
  reduced by the same recorded amount (or zero).
- Negative regression: an undried wet lot still pays the full outlet fee once.

---

## Summary

| id | severity | disposition |
|---|---|---|
| F1 | High | confirmed: specialty outlet is outside the single gate |
| F2 | Low | new in this run: drying-fee credit applied at one outlet only |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
