# Stage 13 - Profit, invariants and repeatability

**Verdict: Partially functional.** Rotation memory and the strict contract gate are durable, but economic viability is **not established** and several shared defects (zoned quality bypass, unpriced stand, hive reachability) weaken a second season. No finding is new in this stage beyond the cross-referenced ones.

## Claim under test

Reconcile a fixed-seed 365-day pumpkin year through seed (1.5 lb/ac), 100 lb/ac N, lime, protection, pollination contract, hand harvest, freight and insurance, then through the graded sale, receivables and NAV. The $1,000/ac full-yield illustration is not realised revenue. Repeat a second pumpkin season and prove the guard paths fail safely. Report technical support and economic viability separately.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Fixed-seed 365-day reconciliation | **Not performed** | Source-only audit; no runtime probe, provider or test suite | source-verified |
| Opening economics | Committed artifact | `docs/reference/scripted-year-baseline.json` - scripted driver unprofitable on seeds 1-3 (-23,045,970 / -27,508,202 / -16,597,981 c) | source-verified |
| Gross ceiling illustration | Source arithmetic | 25,000 lb/ac x 4 c = $1,000/ac; contract estimate ~$600/ac (prompt); hand harvest $120/ac; seed 1.5 x 4,200 c = $63/ac; 20 hives = $5,000 ($125/ac) at catalog hive value; pollination gain at strong sensitivity is up to +15% of value = at most ~$92/ac at the $600/ac contract estimate, below the hive cost on one field | source-verified |
| Rotation interval durable | Live | `ROTATION_INTERVAL_YEARS.pumpkin = 2`; four-season field history; consecutive-crop penalty | source-verified |
| Second-season inventory safety | Live | Zoned lot ids include `-Y${yearIndex}`; whole-field `L-<order>`; `assertStateInvariants` uniqueness | source-verified |
| Guard: late planting | Safe | Priced slope + `void_uninsured` 0.7 after day 160; no hard crash | source-verified |
| Guard: frost | Safe | Frost kill gate + harvest frost gate with explicit override and persisted quality risk | source-verified |
| Guard: missing pollination | Safe | Pollination factor is bounded 0.85-1.15, never zero; the deficit is published at flowering | source-verified |
| Guard: wet/chilled holding | Safe | Produce holding loss writes value/grade down; no negative quantities or phantom lots | source-verified |
| Produce lot NAV | Live | `crop-valuation.ts` / inventory NAV; `environmentalQualityBreakdown` buckets neutral when absent | source-verified |

## Notes

- Technical support: the pumpkin entity is playable end to end on the whole-field path; the default zoned path loses its quality and pollination pricing (PUM-01/PUM-02).
- Economic result: with seed, N, hand labour, hive cost and holding losses against a $600/ac contract reference, pumpkin is not demonstrated profitable. No claim is made. The scripted reference year is unprofitable (committed artifact) and says nothing about pumpkin specifically.
