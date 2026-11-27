# Stage 2 — Tool commit boundary

## Question

Does each mutating tool commit through a path that invokes the hub, with an observable rejection on invalid state?

## Intended contract

`lat.md/invariants.md#Invariant hub:9-16`: a single fail-fast gate every state mutation funnels through.

## Evidence

- **Source-verified:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:915-1034` validates args at `:1218` (`validateToolArgs`) and tool-phase/gates, then commits `result.state` into `session.run` at `:1508` and `:1560` — **no `assertStateInvariants` call anywhere on this path** (grep for `assertStateInvariants` in `dispatcher.ts` returns none). Some tools call `engine/effects.ts#applyEffects:104-115`, which does validate (`:115`), but handlers that construct state directly (e.g. `field-work.ts#soil_test:790-832`) bypass it.
- **Runtime-probed:** I created a run with `finance.cashCents = original + 1` (ledger mismatch). `createSession` → `OK`; `get_machinery_status` → `OK`; mutating `soil_test({fieldId})` → `OK` and committed; `end_phase` → **THREW** `ledger cash must equal the finance cash balance`. The invalid state was therefore live and actionable for a full phase before the hub saw it.

## Verdict

**Broken.** The hub is not the single mutation gate. Finding F1 in [findings-and-fixes.md](findings-and-fixes.md).
