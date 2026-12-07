# Findings and fixes — unsellable output disposal and liability

Ranked Critical / High / Medium / Low. No Critical, High or Medium finding was established from
source.

## Resolved since prior audit

No prior `prompt_results/consequences/cross-system/08-unsellable-output-disposal-and-liability/`
report exists in this workspace, so there is nothing to mark resolved or still-open.
Per-entity audits under `prompt_results/consequences/{animals,crops}/` are historical only.

## F-01 — Refused-lot disposal cost is a flat fee independent of lot size

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/food-safety.ts#LOT_DISPOSAL_COST_CENTS` (2500 cents,
  line 590), posted in `#disposeRefusedLot` (lines 691-696) and reused by
  `src/farmbench/engine/postharvest.ts:779-793` and
  `src/farmbench/engine/value-added-processing.ts:1026-1040`.
- **Why it matters:** a 1-bu condemned lot and a 100,000-bu condemned lot both post exactly
  $25 of disposal cost. The liability of a large condemned lot is therefore understated (and
  a tiny one over-charged), so the economic consequence of condemnation does not scale with
  the quantity at risk. The write-off of the lot's book value is separate and does scale; only
  the disposal cost is flat.
- **Exact fix:** make the posted disposal cost a bounded function of the lot's quantity and
  hazard class (for example a per-unit handling rate with a floor and a cap), keeping whole
  cents and the existing once-key `refused-lot-disposal:${lot.id}`. If a flat fee is intended,
  document it as provisional and expose it in the disposal result so the understatement is
  disclosed rather than silent.
- **Positive regression:** two condemned lots of the same product at 10 bu and 10,000 bu → the
  posted disposal cost is monotonically non-decreasing in quantity and the large lot's cost is
  materially greater than the small lot's; the once-key still prevents a second post.
- **Negative regression:** dispose the same lot twice → exactly one ledger entry and one
  removal; a sound lot is still refused with `LOT_NOT_REFUSED`.
