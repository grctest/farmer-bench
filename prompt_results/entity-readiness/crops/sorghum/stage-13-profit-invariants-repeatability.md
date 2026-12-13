# Stage 13 - Profit, invariants and repeatability (`sorghum`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified + source arithmetic; runtime **not re-probed**.
- **Prompt contract:** reconcile a fixed-seed 365-day sorghum year through 70,000 seeds/ac, 100 lb/ac N, P/K, lime, protection, 35 L/ha planting, fuel, drying, freight, insurance, custom work, then the 450c/bu sale, receivables, inventory, NAV; test the central thesis (hot dry site: sorghum beats corn; good site: corn wins); second season rotation memory; guard paths fail safely; do not infer profitability.

## Claimed behaviour

One sorghum season should close the books, the drought hedge should show in the economics, and a second season should remember the first.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Fixed-seed run | Not performed (forbidden) | Context in README |
| Revenue arithmetic | Source-verified | 110 bu/ac x 450c = 49,500c/ac = $495/ac; 40 ac = $19,800 ceiling gross |
| Seed arithmetic | Source-verified | `seed-sorghum` 1c/seed x 70,000 = 70,000c/ac = $700/ac; variety flat cost 7,000c/ac; provisional seed share 10% of gross |
| Drought-hedge economics | Source-supported | Ky 0.65 vs corn 1.3 means a given ET deficit costs sorghum about half the yield share; the 38 C upper cut keeps GDD accruing above corn's 30 C cut |
| Corn comparison on a good site | Source-supported | corn ceiling 220 bu/ac (zone table) and 460c spot vs sorghum 110 bu/ac and 450c |
| Ledger/NAV | Pass (source) | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts` |
| Invariants | Pass (source) | `assertStateInvariants` |
| Second-season memory | Pass (source) | rotation quality/pathogen pressure; 4-season field history |
| Guard paths | Pass (source) | late planting void; untrafficable; combine downtime; wet bin; severe moisture rejection |
| Economic viability | Not established | No run; the seed SKU is above the ceiling |

## Trace

Season: `createRun` -> plant -> agronomy ticks -> harvest -> store/dry -> sale -> `postLedgerEntry` -> `scoreFarmRun`. Rotation: field history read by `refinedRotationQualityFactor` and `rotationPathogenPressure`.

## Findings

- SG-02 (Medium) caps the seed-buy plan; SG-03 (Medium) means the ceiling is not strict.
- The drought hedge is real at the Ky/upper-temperature level, but whether it makes sorghum beat corn economically on a hot dry seed is a run question that was not run.

## Notes

Technical support is partial; economic viability is not established. No runtime probe.
