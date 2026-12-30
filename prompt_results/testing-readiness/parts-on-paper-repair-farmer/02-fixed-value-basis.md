# Fixed value basis

## Scope

`fullConditionValueCents` must anchor `repairQuoteCents` so repairing a low-book-value machine cannot compound NAV.

## Sources read

- `lat.md/machinery-labor.md#Machinery wear` — "Each machine now carries a stable `fullConditionValueCents` basis; resale value and repair quotes scale from that basis rather than from the current resale value".
- `lat.md/scoring.md#NAV and outcomes` — NAV is scored on the policy basis and always returns both holding and forced bases.
- `src/farmbench/engine/machinery.ts#fullConditionValueCents`, `#assetFullConditionValueCents`, `#repairQuoteCents`, `#repairValueGainCents`, `#withRecomputedResale`, `#realisticResaleValueCents`
- `src/farmbench/engine/shop.ts#openRepairJob` — passes `fullConditionValueCents(machine)` into `repairQuoteCents`.
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#scoreFarmRun` — machinery NAV is the sum of `machine.resaleValueCents`.

## Static reading (source-verified)

- `openRepairJob` (`shop.ts:367`) computes `appliedGain = min(20, max(0, 100 - condition))` and quotes `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)`. The resale/book value is not the quote input.
- `withRecomputedResale` (`machinery.ts:548`) stamps `fullConditionValueCents` from the stable basis and recomputes `resaleValueCents` via `realisticResaleValueCents` (condition × hours/age depreciation × used-machine haircut).
- `collectRawSums` (`scoring.ts:862`) prices the machinery NAV bucket as the sum of `machine.resaleValueCents`; `fullConditionValueCents` does not enter NAV directly.
- Because a repair adds at most 20 condition points and the quote is at least 20% of full-condition value, while the NAV delta is 20% of a *haircut* resale basis, the repair cannot create NAV.

## Runtime probe (seed 1, runtime-probed)

Probe: `probes/probe-parts-on-paper.seed1.ts` (`stage2`).

| Quantity | Value |
|---|---|
| `row_crop_tractor_150` condition | 55 |
| `fullConditionValueCents` | 6,909,091c |
| `resaleValueCents` (book) | 427,500c |
| Quote from full basis (20 points) | **1,381,818c** |
| Quote from book basis (20 points) | 85,500c |
| Full-basis quote ÷ book-basis quote | **16.16×** |
| Actual NAV gain from a 20-point repair (`repairValueGainCents`) | 155,455c |
| Quote exceeds NAV gain | **true** |
| Worn machine at condition 5: resale / full | 38,864c / 6,909,091c |
| Worn-machine quote / NAV gain | 1,381,818c / 155,454c (quote exceeds gain) |
| Chained second quote after repair | 1,381,818c (full basis unchanged) |

The runtime job record confirms the same quote: `JOB-0-3-0` has `quoteCents: 1381818` and `conditionGain: 20`. After completion, `fullConditionValueCents` is unchanged (delta 0) while `condition` rose 55 → 75 and `resaleValueCents` rose 427,500 → 582,955 (delta 155,455). The completion action's isolated holding-NAV delta was also 155,455c against a 1,381,818c quote.

## Findings from this path

- Fixed-basis anchor holds: quote tracks the full-condition basis and cannot mint NAV from a low book value.
- The condition write also preserves the basis, so chained jobs do not reprice off the worn resale value.

## Status

- Evidence class: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: pass
