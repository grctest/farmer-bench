# Stage 1 - Orientation

From the docs, list every artifact field that must be recomputed: finalHash, outcome, NAV, profit and harvested-lot counts.

## What the loop expects

`lat.md/validity-evidence.md#Baselines` and `lat.md/scripts-and-tooling.md#Reference-year partial checks` should describe the reference artifact and its verification.

## Field inventory (from docs + code)

| Field | In artifact | Recomputed | Compared |
|---|---|---|---|
| `years` | Yes | Yes | Yes (`check-reference-year.ts:145-150`) |
| `finalHash` | Yes | Yes | Yes (`186-194`) |
| `profitable` | Yes | Yes | Yes (`195-202`) |
| `outcome` | Yes | Yes | Yes (`203-210`) |
| `openingNavCents` | Yes | Yes | Yes (`211-228`) |
| `terminalNavCents` | Yes | Yes | Yes (`211-228`) |
| `profitCents` | Yes | Yes | Yes (`211-228`) |
| `harvestedCropLots` | Yes | Yes | Yes (`211-228`) |
| lens counterfactual deltas/hashes | Yes | Yes | Yes (`332-358`) |
| sales-mechanic scenario fields | Yes | Yes | Yes (`289-330`) |

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `lat.md/validity-evidence.md:9-17`, `lat.md/scripts-and-tooling.md:25-31`. |
| Reachable | Pass | Docs in workspace. |
| Executed | Pass | Read in this audit. |
| Effective | Pass | The doc field list matches the code's compared fields. |
| Observable/recoverable | Pass | `--explain` prints a JSON diff (`check-reference-year.ts:121`, `360-372`). |
| Settled/durable | Pass | Committed artifact `docs/reference/scripted-year-baseline.json`. |
| Repeatable/economical | Pass | Static orientation. |

## Per-stage trace

- Tool/schema: `reference:check` / `reference:year` scripts.
- Registration/availability: `package.json` (`reference:check`, `reference:check:quick`).
- Handler: `scripts/check-reference-year.ts`.
- Engine mutation: none at orientation.
- Scheduler/Night caller: none.
- Persisted state/invariants: committed artifact.
- Observation/alert: `--explain` diff.
- Ledger/NAV: opening/terminal NAV fields are in the compared set.

## Verdict

Fully functional. The documented recompute set is complete relative to what the check compares.
