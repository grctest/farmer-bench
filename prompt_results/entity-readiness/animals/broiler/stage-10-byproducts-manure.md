# Stage 10 — Byproducts and manure

**Verdict: fully functional (source-verified).** Manure accumulates at 0.03 kg/head/day from persisted baseline and is distinct from bedding.

| Claim | Evidence | Source |
|---|---|---|
| Manure quantity persisted | source-verified | `animals.json:33` (0.03), `calibrated-livestock.ts`, `livestock-tick.ts` |
| Land application / sale | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Setback/capacity rules | source-verified | `manureSetbackCheck`, storage capacities |
| Cross-boundary persistence | source-verified (source only) | tick writes inventory; no runtime probe |

No runtime probe.
