# Verification — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Overall verdict
- Technical support: **Partially functional** (orientation pass; enrollment, duties, termination, opportunity cost partial; cropping stop fails for partial acres).
- Economic viability: **Not verifiable** — no fixed-seed run, no payment-vs-foregone-crop quantification from runtime.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | 4 tools at `tools/registry/land-enterprises.ts:19-140`, single spread at `registry.ts:154`, no placeholders |
| Reachable | pass | `operations` domain tools; no hidden certification; field existence checked `land-enterprises.ts:142` |
| Executed | pass | handlers → engine → ledger traced; Night caller `events.ts:655` (night-only `events.ts:654`) |
| Effective | partial | cash payment live; partial-acre restriction unenforced (F2) |
| Observable/recoverable | pass | full status view + alerts + clawback previews; specific rejection codes |
| Settled/durable | partial | cash/ledger once; NAV bucket excluded from total (F1); breach shortfall unposted (F4) |
| Repeatable/economical | not verifiable | expiry sweep and re-enrollment verified in source; no run |

## Symbol-location audit
All prompt-cited symbols resolved in current source: `LAND_ENTERPRISES:33`, `publishedLandEnterpriseBands:53`, `enrollLandEnterprise:132`, `honourLandEnterpriseDuty:357`, `terminateLandEnterprise:289`, `advanceLandEnterpriseNight:422`, `sweepExpiredLandEnterprises:250`, `landEnterpriseAlerts:513`, `landEnterpriseStatusView:600`, `landEnterpriseNavBucket:640` (all `engine/land-enterprises.ts`); `createEventSystem` `events.ts:290` with night call `:655`; `landEnterpriseToolEntries` `tools/registry/land-enterprises.ts:19`; `computeDetailedNav` `scoring.ts:1484`; `assertLandEnterpriseState` `invariants-extra.ts:1599`; `FieldState` `state/field-state.ts:241`. No stale-path findings.

## Probe limitations
No runtime/test/provider probe; seed/ruleset/opening/horizon not re-probed (365-day horizon is design context). Line numbers from 2026-11-27 reads; parallel edits may shift them.
