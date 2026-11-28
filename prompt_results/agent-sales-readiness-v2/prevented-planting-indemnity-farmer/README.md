# Prevented-planting indemnity farmer — agent sales readiness v2

**Overall verdict: Partially functional.** The settlement rail (event/acreage gates, day-independent dedupe, one Night cash posting, caller-priced economics ignored) is live and source-verified. The advertised APH-history authority is dead code, status cannot disclose the coverage basis, and the dedupe marker is polymorphic in the money map. Technical support is partial; persona economics are **not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run against current `src/` and `lat.md/`; prior deliverables dated 2026-11-27 were stale). **Evidence classes:** source-verified = read directly from current source; committed-artifact = dated published artifact; runtime-probed = not performed (no operator authorization for a dispatcher/model run).

## Scope and persona
APH yield history, premium subsidy shares and prevented-planting notice/dedupe rules must settle one honest indemnity after a weather-caused planting failure. Fixed-seed example `--seed 1`; four-phase/365-day clock; no live model provider. Home life and succession are out of scope.

## Stage index

| Stage | Document | Stage verdict | Finding IDs |
|---|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | INS-02 |
| 2. APH authority | [stage-2-aph-authority.md](stage-2-aph-authority.md) | Partially functional | INS-01 |
| 3. Premium split | [stage-3-premium-split.md](stage-3-premium-split.md) | Fully functional | — |
| 4. Dedupe | [stage-4-dedupe.md](stage-4-dedupe.md) | Partially functional | INS-03 |
| 5. Outcome | [stage-5-outcome.md](stage-5-outcome.md) | Not verifiable (runtime) | evidence limit |

## Findings summary (3 active, all source-verified)

| ID | Severity | Finding |
|---|---|---|
| INS-01 | High | `aphYieldFromHistory` has no caller; policy APH is a catalog scalar |
| INS-02 | Medium | `get_insurance_status` exposes no APH source/history or coverage ladder |
| INS-03 | Low | Dedupe marker stored as `funds[claimKey] = 1` in the money map |

Full detail, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Now-fixed / resolved since prior audit
No stale INS finding was resolved. The following previously reported "verified working" claims were **re-confirmed against current source** and remain live: premium subsidy split (`insuranceSubsidyCents` callers in `engine/finance/insurance-night.ts:72` and `engine/finance/obligations-night.ts:154`), day-independent claim key (`engine/insurance-engine.ts:339`), event/acreage/acre-cap gates (`tools/registry/insurance.ts:479–521`), and once-only Night settlement (`engine/insurance-engine.ts:348`, `engine/finance/lending-night.ts:112`).

## Evidence limits
No dispatcher or model run was executed, so no claim of runtime cash posting is made. The published reference (`README.md:3`, `docs/reference/scripted-year-baseline.json`) is unprofitable on seeds 1–3 and is committed-artifact evidence only; it cannot establish indemnity persona economics.
