# conservation-lease farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — all four tools, annual cash posting, duties, clawbacks, Night breach detection and status views are live; the published NAV bucket is excluded from NAV total, partial-acre easements do not stop planting, and a cash-poor breacher pays no clawback**. Economic viability is **Not verifiable by source alone**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent enrolling hunting leases and conservation easements, collecting annual payments, honoring restrictions and notices, and accepting clawbacks when obligations break. It does not crop enrolled acres or run energy projects.

## Scope
Annual land enterprises only. Land purchase/sale, crop production on remaining acres, energy conversion and marketing are out of scope except where an enrollment decision changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Fully functional |
| 2 Enrollment | stage-2-enrollment.md | Partially functional |
| 3 Cropping stop | stage-3-cropping-stop.md | Not functional |
| 4 Notices and duties | stage-4-notices-and-duties.md | Partially functional |
| 5 Termination and expiry | stage-5-termination-and-expiry.md | Partially functional |
| 6 Opportunity cost | stage-6-opportunity-cost.md | Partially functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `LAND_ENTERPRISES / publishedLandEnterpriseBands / enrollLandEnterprise / honourLandEnterpriseDuty / terminateLandEnterprise / advanceLandEnterpriseNight` | `src/farmbench/engine/land-enterprises.ts` |
| `sweepExpiredLandEnterprises / landEnterpriseAlerts / landEnterpriseStatusView / landEnterpriseNavBucket` | `src/farmbench/engine/land-enterprises.ts (bucket imported scoring.ts:31)` |
| `croppingAcresForLandEnterprise` | `src/farmbench/engine/land-enterprises.ts:28` |
| `FieldState` | `src/farmbench/engine/state/field-state.ts` |
| `createAgronomySystem` | `src/farmbench/engine/agronomy.ts` |
| `createEventSystem` | `src/farmbench/engine/events.ts` |
| `landEnterpriseToolEntries` | `src/farmbench/tools/registry/land-enterprises.ts:19` |
| `postLedgerEntry / scoreFarmRun / computeDetailedNav` | `src/farmbench/engine/ledger.ts:141 / scoring.ts:968 / :1484` |
| `assertLandEnterpriseState` | `src/farmbench/engine/state/invariants-extra.ts` |

## Re-run summary
Findings carried forward (all re-verified source-verified): 4. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).
