# Stage 8 — Products and quality grading

**Verdict: mostly functional (source-verified); SH-05/SH-07.** Wool/lamb grades are state-derived; the annual shear gate is live; price wording drifts.

| Claim | Evidence | Source |
|---|---|---|
| Wool 3.5 kg/head @ 113¢/lb, grade A | source-verified | `animal-enterprises.ts:23,24,34-42,245-267` |
| Annual shear gate | source-verified | `woolLastShearYearIndex` (`state/herd-state.ts:127`), `animal-enterprises.ts:245` |
| `processorDeliveryAcceptance` grade from state | source-verified | `livestock-processing.ts:738` |
| Lamb 180¢ literal / "grade A" wording | **doc drift** | SH-07 (`CULL_PRODUCT_BY_SPECIES.sheep`, caller grade ignored `markets.ts:1284-1287`) |

Higher-grade clip/lamb earns more in source. No runtime probe.
