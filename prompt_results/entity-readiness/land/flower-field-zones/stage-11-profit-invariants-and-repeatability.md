# Stage 11 — Profit, invariants and repeatability

**Stage verdict:** Technical support partial; economics not established (**source-verified** structure, **not re-probed** runtime).

| Claim | Source | Evidence |
| --- | --- | --- |
| Four graded bunch cuts per zone priced | `crop-zones.ts` + `flower-quality.ts` + `crop-zone-commit.ts:398-405` | source-verified |
| Per-zone labour/cutter, cooler and grading costs | `scheduler/capacity.ts`, `flower-contract.ts` | source-verified |
| Field-level flower margin and NAV | `scoring.ts:1103` → `zone-nav.ts#zoneCropValues` | source-verified |
| Second-season cut-counter/lot/grade/rotation persistence | inferred from `FieldState`; not probed | not re-probed |
| Fixed-seed 365-day zone economics | no authorized probe | **Not verifiable** |

**Trace:** cut → bunch lot → sale → ledger → NAV → year boundary. Technical support exists for the bunch-unit loop; cut provenance (F-07), crew binding (F-08) and GDD targets (F-11) are residual gaps. No profitability number is inferred from a scripted reference or one seed.

**Findings:** [F-07](../findings-and-fixes.md), [F-08](../findings-and-fixes.md), [F-11](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-03 no parcel-attributable margin**. Current authority/authorities: `scoring.ts#computeNav`, `no parcel-attributable margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
