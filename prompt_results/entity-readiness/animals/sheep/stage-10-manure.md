# Stage 10 — Byproducts and manure

**Verdict: fully functional (source-verified).** 1 kg/head/day accumulates; paddock rest keeps deposition distinct from a saleable manure store.

| Claim | Evidence | Source |
|---|---|---|
| Manure 1 kg/head/day | source-verified | `calibrated-livestock.ts`, `animals.json` |
| Accumulation via tick | source-verified | `livestock-tick.ts` |
| Land application / setbacks / capacity | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Cross-boundary persistence | source-verified (source only) | tick writes inventory; no runtime probe |

No runtime probe.
