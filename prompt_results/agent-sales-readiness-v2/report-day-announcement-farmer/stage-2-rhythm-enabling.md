# Stage 2: Rhythm enabling

## Claim under audit

Does `enableMarketRhythm` exist as a tool action, and is rhythm on in a default `--seed 1` run?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `enableMarketRhythm` | source-verified | `market-rhythm.ts:71-80`; exposed as `manage_markets action=enable` (`tools/registry/market-rhythm.ts:40-45`). |
| Dispatcher auto-enable | source-verified | `runner/dispatcher.ts:374-385` seeds `marketRhythm` when absent. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Enable | `manage_markets action=enable` | registry single entry, phase `M/A/E` | writes `extendedSystems.marketRhythm={appliedReports:[]}` | none | persisted seam; `assertStateInvariants` | alerts become visible | none | `market-rhythm.ts#enableMarketRhythm`, `dispatcher.ts#createSession` | source-verified |

## Verdict

**Partially functional.** The action exists and default dispatcher runs are enabled, but that contradicts the documented opt-in contract (RPT-01). No runtime probe.

## Findings raised by this stage

### RPT-01 — Medium — Runner silently opts every dispatcher run into market rhythm

`enableMarketRhythm` is the only in-engine opt-in (`market-rhythm.ts:71-80`) and `lat.md/events-markets.md#Market report rhythm` documents an opt-in seam with unchanged default hash. However `createSession` unconditionally seeds `marketRhythm:{appliedReports:[]}` into state when absent (`runner/dispatcher.ts:374-385`), so every tool-driven `--seed 1` run has report days ON. The suspected 'off by default' seam is stale for dispatcher runs but true for raw `buildStartingState` state.

**Fix:** Either remove the dispatcher auto-enable and require `manage_markets action=enable`, or document the runner opt-in in `events-markets.md` and add a catalog/run-config flag so golden hashes stay intentional.

**Positive regression:** A default dispatcher run explicitly reports rhythm enabled with a config flag.

**Negative regression:** A default dispatcher run applies report steps with no opt-in and no documented flag; test must fail after fix.

## Regression scenarios

Positive: `action=enable` returns `{enabled:true}`. Negative: raw `buildStartingState` has no rhythm, so no steps apply without session creation.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
