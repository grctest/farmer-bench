# Stage 5 — Bin entry (worker-safety and PPE farmer)

**Stage verdict: Fully functional (technical).** Both public entry paths share state-derived lot and hazard gates; denied entries record incidents, and state invariants cover the resulting state. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `bin_entry` | lot id, observer/harness/oxygen args | `operationsToolEntries` `src/farmbench/tools/registry/operations.ts:591`; comment at :599 names shared authority | `performBinEntry` (`src/farmbench/engine/bin-entry.ts:160`) / `recordBinEntry` (:270) | lot loss on denied entry; incident record | `assertBinEntryState` (:361) | source-verified |
| `manage_storage action=enter_bin` | `enter_bin` action | `storageToolEntries` `src/farmbench/tools/registry/storage.ts:1288`, :1516 | routes to the same `performBinEntry` authority | identical | parity confirmed | source-verified |

## Complete trace

The two entries are separate registry names but converge on `bin-entry.ts` helpers, so oxygen/crust/harness/observer gates cannot be bypassed by choosing the other verb. Unknown lots are rejected before state mutation, so the dated v3 `bin_entry` state-corruption defect remains closed. `assertBinEntryState` is called at commit boundaries through the canonical invariant hub, so a denied entry cannot leave orphan incidents or partial inventory changes.

## Findings raised in this stage

- None.
