# Lens artifact reconciliation

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `docs/reference/scripted-year-baseline.json` is committed. |
| Reachable | Yes | Read by the reference checker and docs. |
| Executed | Not re-probed | Terminal hashes and deltas were not recomputed. |
| Effective | Yes for recorded fields | Every `lensCounterfactuals` entry records `seed`, `metric`, `deltaCents`, both hashes and `pass`. |
| Observable/recoverable | Yes | `finalHash` per attempt; per-lens `carefulHash`/`controlHash`. |
| Settled/durable | Yes | Committed artifact. |
| Repeatable/economical | Partial | Replay requires the full lens harness. |

## Trace

- Tool/schema: JSON artifact, `schemaVersion: 2`, `driver: scripted_farm_year`, `days: 365` (`scripted-year-baseline.json:1-13`).
- Registration/availability: committed under `docs/reference/`.
- Handler: `runAllLensCounterfactuals` -> `runLensCounterfactual` -> `publishLensCounterfactual`.
- Engine mutation: paired `environmental_steward` vs `environmental_neglect` drivers.
- Scheduler/Night caller: reference-year script.
- Persisted state/invariants: `pass` is `deltaCents > 0` (`scenario-library.ts:929`).
- Observation/alert: none.
- Ledger/NAV: `metric` is `nav` or `cash`; `deltaCents` is careful minus control.
- Source symbol: `docs/reference/scripted-year-baseline.json#lensCounterfactuals`, `src/farmbench/runner/scenario-library.ts#runLensCounterfactual`.
- Evidence class: committed-artifact.

## Observed artifact facts

- Attempts: seed 1 profit -23,045,970; seed 2 profit -27,508,202; seed 3 profit -16,597,981; all `profitable: false` (`:14-41`).
- Lens entries begin at `:411` and end at `:1498`.
- Every lens entry checked records `"seed": "3"` (first entry `:412-420`, last entry `:1489-1498`).
- No lens entry has `"pass": false` and none has a zero or negative `deltaCents` (grep returned no matches).
- Example: `heavy-rain-crusting-farmer`, seed 3, nav delta 54,392, `pass: true` (`:412-420`).
- Example: `65-oilseed-sunflower-buyer-farmer`, seed 3, cash delta 13,948, `pass: true`, `proxy: true` (`:1489-1498`).

## Reconciliation

| Claim | Source | Verdict |
| --- | --- | --- |
| "only profitable seeds are graded" | prompt characterization / old prose | **Wrong**: no seed is profitable; seed 3 is graded as a fallback. |
| "conflicting claim about seed 3 and losing seeds" | `lat.md/environmental-sales-remediation.md` (cited) | **Unresolvable**: that file does not exist in the current tree. |
| "cited seed-3 NAV figure" | `lat.md/agent-readiness.md#V4 scenario sweep` (cited) | **Unresolvable**: that file does not exist in the current tree. |
| "all three seeds unprofitable; seed 3 fallback" | `lat.md/validity-evidence.md:17`, `lat.md/scoring.md:83` | **Correct** and settled by the artifact attempts at `:14-41`. |

The artifact entry that settles the profitability question is the attempts array (`scripted-year-baseline.json:14-41`), where every seed has `"profitable": false`.
