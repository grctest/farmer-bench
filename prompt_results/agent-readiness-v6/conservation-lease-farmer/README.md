# conservation-lease farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — all four public land-enterprise tools, immediate annual cash, duty notices, Night breach detection and status views are live; partial-acre easements now stop planting, but the published NAV bucket is excluded from NAV total, enrollment ids reuse array length, and a cash-poor breacher pays no clawback**. Economic viability is **Not verifiable by source alone**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
An agent enrolling hunting leases and conservation easements, collecting yearly payments, honouring safety and stewardship notices, and accepting clawbacks when obligations break. Land-enterprise income is the whole edge; it shrinks the cropped footprint on purpose.

## Scope
Annual land enterprises only. Land purchase/sale, crop production on remaining acres, energy conversion and marketing are out of scope except where an enrollment decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Fully functional |
| Enrollment | stage-2-enrollment.md | Partially functional |
| Cropping stop | stage-3-cropping-stop.md | Fully functional |
| Notices and duties | stage-4-notices-and-duties.md | Fully functional |
| Termination and expiry | stage-5-termination-and-expiry.md | Partially functional |
| Opportunity cost | stage-6-opportunity-cost.md | Partially functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `LAND_ENTERPRISES / publishedLandEnterpriseBands` | `src/farmbench/engine/land-enterprises.ts` |
| `enrollLandEnterprise` | `src/farmbench/engine/land-enterprises.ts (:160-234)` |
| `honourLandEnterpriseDuty / terminateLandEnterprise` | `src/farmbench/engine/land-enterprises.ts` |
| `advanceLandEnterpriseNight / sweepExpiredLandEnterprises` | `src/farmbench/engine/land-enterprises.ts (:425-501)` |
| `landEnterpriseAlerts / landEnterpriseStatusView / landEnterpriseNavBucket` | `src/farmbench/engine/land-enterprises.ts` |
| `FieldState / createAgronomySystem` | `src/farmbench/engine/state/field-state.ts, src/farmbench/engine/agronomy.ts` |
| `createEventSystem` | `src/farmbench/engine/events.ts` |
| `landEnterpriseToolEntries` | `src/farmbench/tools/registry/land-enterprises.ts` |
| `assembleNav / computeDetailedNav` | `src/farmbench/engine/scoring.ts (:654-738, :1484)` |
| `assertLandEnterpriseState` | `src/farmbench/engine/state/invariants-extra.ts` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts (:115)` |

## Re-run summary
Open findings carried forward (source-verified): **3**. Now-fixed/resolved since `b22a8a34`: **1** (F2 (High)). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Medium 2. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
