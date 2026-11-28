# Cow farmer (dairy / beef cattle only) — agent-readiness v6

**Overall verdict: Partially functional.** The cattle loop has strong engine authority (calibrated lactation curves with live callers, state-derived gestation/ration/reserve helpers, four manure paths with invariants, one sale gate and one head/value write-down). Gaps remain in manure-liability observability and in a deliberately disabled synthetic NMP threshold. **Economic viability is not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run against current source; prior folder stale). **Evidence settings recorded:** seed 1, `standard` ruleset with `--livestock-detail cohort` available under `realism_v1`, livestock-enabled opening scenario, 365-day horizon. No dispatcher/model run (no operator authorization).

**Evidence classes:** source-verified, committed-artifact, runtime-probed (none), historical (prior audit only).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Orientation](stage-1-orientation.md) | Fully functional | — |
| 2 | [Acquisition](stage-2-acquisition.md) | Fully functional | — |
| 3 | [Reproduction](stage-3-reproduction.md) | Fully functional | — |
| 4 | [Feeding and health](stage-4-feeding-and-health.md) | Fully functional | — |
| 5 | [Milk and growth](stage-5-milk-and-growth.md) | Partially functional | COW-02 (resolved) |
| 6 | [Manure and compliance](stage-6-manure-and-compliance.md) | Partially functional | COW-03, COW-04 |
| 7 | [Sale](stage-7-sale.md) | Fully functional | — |
| 8 | [Profit](stage-8-profit.md) | Not verifiable (runtime) | COW-01 |

## Findings summary (3 active)

| ID | Severity | Finding |
|---|---|---|
| COW-01 | High | No fixed-seed cattle-only margin; reference unprofitable (committed-artifact) |
| COW-03 | Medium | MMP status, field application and storage readouts not merged |
| COW-04 | Medium | Synthetic NMP threshold enforcement remains `disabled` (now disclosed) |

## Now-fixed / resolved since prior audit
**COW-02 (resolved):** the stale finding that `get_dairy_status`/`cool_tank`/`service_cooler` were undiscoverable actions has been mitigated by the current `get_profit_levers` surface, which explicitly names them as canonical live reads (`src/farmbench/tools/livestock/livestock.ts:69,73,118`) and by `manage_dairy` description (`tools/registry/animal-care.ts:1676`). They remain actions, not standalone tools, but the advertised discovery path now exists. Also re-confirmed: wave-1 cattle age defaults/starter reserves and the unified sale gate.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
