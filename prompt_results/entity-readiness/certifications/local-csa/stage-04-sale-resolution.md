# Stage 4 — Sale or payment resolution (`local_csa` re-run)

**Stage verdict:** Unreachable in-year for multi-year entities; for reachable entities premium is record-gated at every outlet with proration drift.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | `resolveCertificationSale` is called by six sale paths: markets.ts:629, market-channels.ts:916, markets-tool-sell-spot.ts:336, markets-specialty.ts:1710, logistics.ts:1708, livestock sales:717. | source-verified |
| Reachable | Active certified applications covering the crop are selected (`certifications.ts:905-921`); local_csa additionally requires outlet match. | source-verified |
| Executed | Two premium computations: eligible (945-959) and record-required (960-975); seeded fraud audit (979-1005). | source-verified |
| Effective | `paidPct = fraudCaught ? 0 : premiumPct` (1006); withheld notice and fine where applicable (1007-1036). | source-verified |
| Observable | Sale results publish certificationPremiumPct; only markets.ts:665 publishes prorationBasis. | source-verified |
| Settled | Price multiplied by `(1 + premiumPct/100)`; suspended claims cannot switch outlet to get paid. | source-verified |
| Repeatable | A caller-supplied premium argument never reaches the resolver; all rates are definition-derived. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Premium applies at eligible outlets | `resolveCertificationSale callers listed above` | source-verified | Source-verified; runtime not re-probed |
| Records gate before payment | `certifications.ts:252-257,960-975` | source-verified | Reproduces |
| Caller cannot forge premium | `certifications.ts:945-975` | source-verified | Reproduces |
| Flat rate vs proration | `certifications.ts:258-263` | source-verified | Prorated — CER-02 |
| Outlet id match | `certifications.ts:433-440; market-channels.ts:923` | source-verified | Boolean flag — CER-12 |

## Analysis

For this entity the 12% premium fires only with complete records and, for local_csa, only at a certification-requiring outlet.

## Findings carried by this stage

CER-02, CER-12
