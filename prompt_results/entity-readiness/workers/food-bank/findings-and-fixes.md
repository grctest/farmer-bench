# Findings and fixes - food bank

Counts: Critical 0, High 0, Medium 0, Low 2 (unchanged by the enhancement pass).

The donation outlet itself is correct: no cash mint, safety gate, replay guard, cap and NAV
neutralization all hold in current source.

## FB-L1 - `trade_with_neighbour` is not a food-bank outlet

- Severity: Low
- Evidence: source-verified
- Symbol: `engine/community.ts:99-102` (`TRADE_COUNTERPARTY_KINDS`); `registry/community.ts:873-884`
- Re-verified: `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`engine/community.ts:99-102`); the trade handler returns `INVALID_COUNTERPARTY` with `validKinds` and `enablingTool: get_community` (`tools/registry/community.ts:873-884`); the food bank is accepted by the donation allow-list instead (`engine/community.ts:94-97`, `tools/registry/community.ts:268-278`) (source-verified).
- Why it matters: the audit prompt describes the food bank as exposed through `donate` **and**
  `trade_with_neighbour`, but the trade handler accepts only `farm`/`beekeeper` and returns
  `INVALID_COUNTERPARTY` for `food_bank`. This is a prompt/doc premise mismatch rather than a
  simulation defect, because `donate` covers the outlet; but a reader following the docs would try a
  path that cannot work.
- Fix: either document `donate` as the sole food-bank outlet in `lat.md/community-welfare.md`, or
  explicitly route a `food_bank` trade to the donation branch (not a sale branch) if the product is
  intended to be accepted there.
- Positive regression: `donate{neighbourId:'neighbour-foodbank', product, quantity}` returns OK and
  no cash. Negative: `trade_with_neighbour` against the food bank returns `INVALID_COUNTERPARTY`
  with `enablingTool: get_community` and mints nothing.

## FB-L2 (Low -> Low, mechanism corrected) - Donation gate's ignored-argument echo is never surfaced

- Severity: Low
- Evidence: source-verified
- Symbol: `community.ts:282-304` (`donationOutletDecision.ignoredArgs`); `registry/community.ts:1379-1395`
- Correction: the product `donate` handler never passes caller input as `overrides` to `donationOutletDecision` - `resolveDonationLot` calls it with no overrides (`engine/community.ts:306-326`), and the handler then uses `donationPreconditions` (`tools/registry/community.ts:1401`). So `ignoredArgs` is never even computed on this path, rather than computed and dropped. The underlying defect stands: grade/price/buyer arguments are silently ignored and the OK response (`tools/registry/community.ts:1463-1480`) echoes none of them, unlike co-op/elevator handlers.
- Re-verified: `donationOutletDecision` derives `ignoredArgs` only from an `overrides` argument (`engine/community.ts:293`); the donate response has no `ignoredArgs` field (`tools/registry/community.ts:1463-1480`) (source-verified).
- Why it matters: `donationOutletDecision` computes the caller-supplied grade/price/buyer keys it
  ignored, but the `donate` handler only uses `resolveDonationLot` and never returns that
  `ignoredArgs`, unlike the co-op/elevator handlers. An agent passing a grade or price gets no
  feedback that it was ignored.
- Fix: return `ignoredArgs` from the product donation response (from the same decision object), and
  include it in the tool's output schema.
- Positive regression: a donation with `grade`/`price` echoes them in `ignoredArgs` and settles on
  persisted lot truth. Negative: no ignored key can change the standing gain or inventory moved.

## New findings (enhancement pass)

None. The donation path was re-read end to end (identity, preconditions, cap, safety, standing,
receipt) and no additional material defect was established.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| FB-L1 | Confirmed (source-verified) |
| FB-L2 | Corrected (mechanism: `ignoredArgs` is never computed on the donate path, not computed-and-dropped; severity unchanged) |

Counts: confirmed 1 · corrected 1 · invalidated 0 · new 0. No severity changed. Runtime not
re-probed.
