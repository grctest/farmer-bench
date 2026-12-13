# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day year through prep cost and owner hours, fill/draw labour, shrink, mixing and spoilage losses, heating damage, inspection and repair, storm/flood mitigation, grade haircuts and structure resale. Repeat a second storage year to prove prep freshness, condition, failure and grain-quality memory are durable; prove guard paths fail safely. Confirm structures, lots and receivables survive the next tick and year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87); prep stamps are year-indexed (GB-06), infrastructure due days recur | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (3336) with `StorageObservation` 1569-1630 | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry` (147); prep, repair, sale post once in their handlers | source-verified |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1320); structure NAV 454-490/826; inventory 805-812 | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) | source-verified |
| Guard paths | overfill, unsafe entry, failed store, heating, storm/flood - stage 11 | source-verified |
| Second year | Structural: condition, prep stamp, assets, lot grades persist | source-verified |
| Profitability | No run executed (seed `gb-audit-2026`, ruleset `standard`, 365 days recorded only) | not verified |

## Economics (source-derived)

- Prep costs 2,500c + 2 owner hours and cuts Night shrink by 40% (0.6) or 55% (0.45 baited) for a fresh period.
- The opening bin holds 1,000 bu; at a representative grain price of ~500c/bu a full bin is ~500,000c of grain, so a 1% nightly shrink difference is ~5,000c - prep pays back in the first stored night if the loss baseline is meaningful.
- Structure resale 800,000c vs net sale 761,000c (GB-03), and a replacement 1,000 bu bin build costs `infrastructureRegistrationCostCents('grain_bin')` which is far below the resale anchor - the purchase/resale spread is not reconciled here.
- **Not established** without a played season.

## Notes

- Technical and economic results are reported separately; no reference or seed-1 profitability is assumed.
