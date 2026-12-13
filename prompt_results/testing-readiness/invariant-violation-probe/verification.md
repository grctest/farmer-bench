# Verification

## Fixed setup

Seed 1 (as instructed), current `realism_v1` ruleset, 365-day horizon, source-only audit. Runtime **not re-probed**: no dispatcher probe, no test suite, no full check chain, no live model provider, no lat CLI. Every claim is a static reading of the current tree.

## Evidence classes

- **source-verified** - a guard, caller or state shape was read at the cited file:line, and the outcome follows from those conditions by inspection.
- **committed-artifact** - none used.
- **runtime-probed** - none; no runtime probe was authorized.

All findings in [findings-and-fixes.md](findings-and-fixes.md) are source-verified. "Accepted today" means the source condition cannot reject the value; it was not demonstrated by executing the validator.

## What was verified

- Hub composition and order: `src/farmbench/engine/state/invariants.ts:121-211`.
- Hub wiring: `src/farmbench/engine/tick.ts:87-120`, `src/farmbench/engine/facade.ts:218,278,301-351`, `src/farmbench/runner/dispatcher.ts:1538-1554`, `src/farmbench/persistence/snapshot-storage.ts:328-376`.
- Full reads of `invariants-foundation.ts`, `invariants-livestock.ts`, `invariants-waste.ts`, `invariants-community.ts`, `invariants-insurance.ts`, `invariants-advanced-systems.ts`, `invariants-sensing-marketing-water.ts`, `manure-invariants.ts`, `invariants-extra.ts` and the hub.
- `delegation.ts#assertOrgHierarchy`, `scheduler/work-orders.ts#assertCoverageInvariants` and its RLE fallback path, `ledger.ts`, `active-domains.ts`, `core/money.ts`, `core/units.ts`, `core/fallback-warnings.ts`, `tools/tool-codes.ts`, `engine/state/types.ts`, `runner/dispatcher.ts` (guard order, commit, batch rollback), `runner/session-snapshot.ts`, `runner/phase-advance.ts` and `runner/session-commit.ts`.
- Design docs: `README.md`, `lat.md/invariants.md`, `simulation.md`, `state-seams.md`, `state-model.md`, `error-model.md`, `scheduler.md`, `finance.md`, `testing.md`, `core-primitives.md`, plus targeted sections of `machinery-labor.md`, `environmental-systems.md`, `compliance-trade.md` and `livestock-systems.md` around the cited invariants.

## What was not verified

- No runtime behaviour of any gate (no probe authorized).
- Not every one of the ~60 non-test `lat.md` files was read end to end; the family-specific documents were prioritized and others were sampled by targeted grep around invariant/lat references.
- Not every one of the ~1,700 hub lines and ~7,000 per-domain validator lines is cited; families were audited at their public entry points and the cited guards.
- Catalog schemas, tool handler interiors and the test suites were not audited for this probe.

## Search queries used

```
grep -n "assertStateInvariants|assertOrgHierarchy|assertCoverageInvariants|assertLedgerBalanced|assertDomainCapabilities|assertInsuranceState" src/farmbench
grep -n "WORK_ORDER_MASK_RUN_CAP|recordFallbackWarning|fallback" src/farmbench/engine/scheduler
grep -n "rollback|structuredClone|invokeToolCore|BATCH_TOO_LARGE|PHASE_ADVANCEMENT_NOT_FINAL|assertStateInvariants|assertNoCatalogReferences" src/farmbench/runner/dispatcher.ts
grep -rn "assertDomainCapabilities" src/farmbench
grep -rn "managerId" src/farmbench/engine/state/*.ts
grep -n "isFinite|NaN|non-finite" src/farmbench/core/canonical.ts
grep -n "assertHousingInvariants" -A 120 src/farmbench/engine/housing.ts
grep -n "invariant|assert" lat.md/<family>.md
```

## Evidence summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | F-01 |
| Medium | 4 | F-02, F-03, F-04, F-05 |
| Low | 4 | F-06, F-07, F-08, F-09 |

Verdict: **partially functional** - the single-gate design, rollback and most domain validators hold; the hierarchy validator, ledger reconciliation, work-order structure and non-finite numeric checks need the exact fixes above.
