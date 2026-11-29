# Stage 10 — Byproducts and pond aftermath (fish pond, rerun3)

Verified current: harvest retains a bounded `residueLb` seam; pond capital persists once; mass balance holds; invariants catch negative stocks/duplicate pond ids. Verdict: mostly functional (FP-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Residue seam | `animal-enterprises.ts` bounded `residueLb` | source-verified | pass (FP-03 note) |
| Pond capital once | `buildFishPond` posts capital once; harvest keeps pond | source-verified | pass |
| Mass balance | fingerlings+feed in; fish+mortality+residue out | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants` | source-verified | pass |

## Full trace

- **Tool/action:** harvest, optional residue/manure application.
- **Handler:** residue retained with setback/once-only credit rules or explicit exclusion.
- **Ledger:** no double credit; no negative stock.

## Findings / now-fixed

- FP-03 (Low): residue is a bounded seam, not a full land-application nutrient credit; document the exclusion or add the credit.
