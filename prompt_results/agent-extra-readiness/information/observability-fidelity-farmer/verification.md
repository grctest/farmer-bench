# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- `applyObservability`/`applyAgentObservability` are pure and state-free; callers are
  `providers/prompt.ts#buildDayPrompt`, `runner/dispatcher-transcript.ts#observationWithSessionContext`
  and `runner/play.ts#playBriefing` (`runner/observability.ts:185`, `342`).
- `buildObservation` has no fidelity input (`engine/observe.ts:2891-2905`) and the engine
  does not import the runner transform.
- Read-only-only projection at the dispatcher (`runner/dispatcher.ts:969-980`,
  `runner/dispatcher-transcript.ts:69-70`), with `get_advice` explicitly non-read-only
  (`tools/registry/info-advice.ts:243`).
- Mutation envelopes keep handler data; no fidelity value reaches state, ledger, scoring
  or NAV (`engine/scoring.ts#scoreFarmRun`, `engine/state/nav.ts#navFor`).
- Divergent level semantics between the two transforms, two dead fidelity knobs
  (`delayHours`, delayed-level `ambiguousAlertPct`) and two hardcoded-only knobs
  (`engine/run-config.ts:299-302` vs `runner/observability.ts:104-158`, `168`).
- `missing` downgrade on the scenario path (`runner/scenario-library.ts:789-792`) and the
  three-level `ResultProvenance` union (`runner/results.ts:216-223`).

## Not verified

- **Runtime behavior: not re-probed.** Per the batch rules, no dispatcher probe, season
  run, provider call, or full test suite was executed. Findings that depend on dynamic
  behavior (e.g. exact alert populations at `delayed`) are derived from the code path, not
  from a live run.
- No fixed-seed 365-day season was played; the settlement equality claim is a structural
  argument (no path from fidelity to state), not an observed run.

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.
