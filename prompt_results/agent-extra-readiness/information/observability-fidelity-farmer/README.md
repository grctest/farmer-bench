# Observability-fidelity farmer — audit report

Entity: fidelity levels change only what the agent sees, never canonical state or settlement.

- Prompt: `prompts/extra-prompts/information/10-observability-fidelity-farmer.md`
- Lens: fidelity is view-only, observable and correct.
- Source root audited: `/workspace/farmer-bench/src/farmbench` (current tree, read-only audit).
- Fixed setup: `--seed 1` as pinned by the prompt's cross-level comparison; canonical
  `standard` opening; 365-day season. **Runtime not re-probed** (source-only audit per
  `prompt_results/_rerun/RULES.md`); every claim below is source-verified, never a runtime claim.

## Overall verdict

**ready-with-findings.** The hard guarantee holds: the fidelity transforms are pure
functions over agent-facing data, they are only applied at the prompt/read boundary
(`providers/prompt.ts#buildDayPrompt`, `runner/dispatcher-transcript.ts#observationWithSessionContext`),
and canonical `FarmState` is never passed through them. No fidelity-derived value is
written into a tool mutation envelope, a settled field, or the ledger.

The defects are in fidelity *semantics* and *evidence*, not in state leakage:

1. `delayed` hides live, actionable alerts while retaining expired ones, and the two
   fidelity implementations disagree about what `delayed`/`missing` mean.
2. The run-config fidelity knobs (`noisePct`, `delayHours`, `missingRecordPct`,
   `ambiguousAlertPct`) are persisted and invariant-checked but never read by either
   transform; all magnitudes are hardcoded.
3. There is no cross-fidelity equivalence evidence: no test or artifact compares canonical
   state after identical calls at each level, `missing` is downgraded to `full` on the
   scenario path, and `ResultProvenance` cannot even represent `missing`.
4. `get_advice` (the only `readOnly: false` `get_*` tool) bypasses fidelity projection
   entirely, so a paid read returns identical exact truth at every level.

## What works

- `applyObservability` is deterministic, seed-addressed and pure: `full` returns the input
  unchanged; every other level returns new arrays/objects (`runner/observability.ts:185`).
- `applyAgentObservability` is applied only to read-only results at the dispatcher
  boundary, and `isReadOnlyTool` honours an explicit `readOnly: false`
  (`tools/registry-types.ts:128`, `runner/dispatcher-transcript.ts:70`).
- `buildObservation` is canonical-state derived with no fidelity parameter at all
  (`engine/observe.ts:2256`, `ObservationOptions`); the engine layer cannot import the
  runner transform (`engine/observe.ts` has no runner import).
- Mutation tool results are not projected, and `session.run.state` is never projected.
- Scoring and settlement never read `observability`; the level is provenance only
  (`runner/results.ts:216`, `persistence/run-manifest.ts:25`).

## Documents

| File | Stage |
|---|---|
| [01-canonical-baseline.md](01-canonical-baseline.md) | Canonical state before any fidelity transform |
| [02-prompt-view.md](02-prompt-view.md) | `applyObservability` is a view transform |
| [03-observation-build.md](03-observation-build.md) | `buildObservation` then fidelity |
| [04-tool-payloads.md](04-tool-payloads.md) | Which tool payloads may differ |
| [05-alerts.md](05-alerts.md) | Alert behavior under each level |
| [06-round-trip.md](06-round-trip.md) | Identical call, identical canonical mutation |
| [07-settlement.md](07-settlement.md) | Cash/NAV match across levels |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fixed-seed evidence of view-only fidelity |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
