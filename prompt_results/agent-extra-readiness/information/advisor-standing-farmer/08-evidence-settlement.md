# 08 — Evidence and settlement

## Question

Does the standing band change cash or state through advice, or is it display-only?

## Result: display-only.

## Source chain

- Free `get_advice` (`src/farmbench/tools/registry/info-advice.ts:405-462`) returns `state` unchanged — no ledger entry, no clock advance, no work order.
- Paid `get_advice` charges `visitCostCents` derived from the source's `costCents` and active subscription (`info-advice.ts:720-740`, `:757-780`); the standing band is not part of the cost computation (`standing` is read at line 411 only to pass into `advisorAdvice`).
- `standingEffect: 'none'` is hard-coded on both the free and paid payloads (`info-advice.ts:434`, `:799`) and on delivered signals (`market-advice.ts:453`, etc.).
- No settlement path imports `advisories.ts`; the weighted value never reaches a ledger entry, a buyer price, or a work order.

## Runtime probe (seed 1)

`probes/probe-weighting-effect.seed1.ts`:
- paid `crop_consultant` read: `costCents: 15000` and `cashAfterCents: 9985000` in both good and poor bands (identical);
- `standingEffect: "none"` in both;
- free `get_advice`: cash unchanged (`cashAfterCents` equal in all three bands in `probe-standing-advice.seed1.out`);
- no work-order, ledger, or state divergence other than the echoed band/weight.

## Year-scale evidence

The committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`) records a 365-day scripted year outcome (`outcome: completed`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `harvestedCropLots: 0`). That scripted driver does not consult `standingRating` or `STANDING_WEIGHT` (source-verified: no reference in `src/farmbench/runner/`), so the artifact cannot show a standing-band effect — it only corroborates that the annual season runs while the band is unused.

## Verdict

The standing band is a read-only, display-only overlay on advice. Changing it moves no cash and no state through advice or settlement.

## Fix

If the benchmark intends a live trust signal, route the weighted band into the settlement-impacting decision chain (e.g. price-signal sale cap/error band in `market-advice.ts` → `adviceSaleDecision`), and change `standingEffect: 'none'` to the actual effect. Otherwise document it explicitly as advisory-only display. See `findings-and-fixes.md` F1/F5.
