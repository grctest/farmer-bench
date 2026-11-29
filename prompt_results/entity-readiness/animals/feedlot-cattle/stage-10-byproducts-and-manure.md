# Stage 10 — Byproducts and manure

**Verdict: fully functional (source-verified).** 20 kg/head/day accumulates and is handled by confinement/open-lot facilities with setbacks.

| Claim | Evidence | Source |
|---|---|---|
| Manure 20 kg/head/day | source-verified | `calibrated-livestock.ts`, `animals.json` |
| Facility-specific handling | source-verified | is_cfo/manure profile paths |
| Setback/capacity at land application | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Cross-boundary persistence | source-verified (source only) | tick writes inventory; no runtime probe |

No runtime probe.
