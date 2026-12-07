# Stage 6 — Delegated validators

Are domain validators actually invoked on every tick, tool commit and persisted
read, not only on a subset?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Hub delegates to per-domain modules | Yes | `invariants.ts:52-110` imports, `117-203` call order |
| Same entry point used by tick | Yes | `tick.ts:117` |
| Same entry point used by tool commit | Yes | `dispatcher.ts:1520` |
| Same entry point used by persisted read | Yes | `snapshot-storage.ts:344` |
| Optional seams return early when absent | Yes, documented | `lat.md/invariants.md#Invariant hub`; e.g. `assertCoopState` `invariants.ts:245-247`, `assertComplianceState` `430-432` |
| Published helper with no caller | One family | `toCanonical`/`parseCanonicalEnvelope` (Stage 4) |

## Per-stage trace

- **Tool/schema:** N/A.
- **Registration/availability:** all validators are statically imported by the
  hub; none is conditionally skipped except by documented seam absence.
- **Handler:** `assertStateInvariants` runs cross-cutting rules (clock, unique
  ids, non-negative sweep, finance, ledger) before delegating.
- **Engine mutation:** read-only assertions; never repairs state.
- **Scheduler/Night caller:** the same hub is called from the Night tick.
- **Persisted state/invariants:** the same hub is called from the read path.
- **Observation/alert:** thrown `TypeError` names the failing subsystem.
- **Ledger/NAV:** `assertLedger`, `assertFinance`, `assertCoopState`,
  `assertInsuranceState` are in the chain.
- **Source symbol:** `src/farmbench/engine/state/invariants.ts:117-203`.
- **Evidence class:** source-verified.

## What works

One composition root covers the standard and extended systems. The docs'
claim that "the hub composes every domain assertion and is the only entry point
callers use" matches the imports and the three call sites.

## What is broken or missing

No dead domain validator found. The only published helper family without a
production caller is the typed canonical envelope (Low, Stage 4).

## How to fix

No fix required for validators.
