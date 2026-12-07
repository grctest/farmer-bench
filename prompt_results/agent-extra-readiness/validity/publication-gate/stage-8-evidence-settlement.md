# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that publication is gated, or is the gate cosmetic?

## What the loop expects

A seed-42, standard diversified farm, 365-day run should yield archives/outcomes that feed V2/V3 and a reference policy for V5, then a publication decision.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `runScriptedFarmYears` / dispatcher run paths and `collectArchiveEvidence` exist (`src/farmbench/validity/evidence.ts:473-514`). |
| Reachable | Pass | In principle via `--archive` and `--base`. |
| Executed | Not verified | No runtime probe was authorized; fixed setup not re-probed. |
| Effective | Not verified | Depends on runtime artifacts. |
| Observable/recoverable | Partial | Committed reference artifact records outcome/NAV/profit/hash per seed (`docs/reference/scripted-year-baseline.json`). |
| Settled/durable | Not verified | Depends on archive persistence at runtime. |
| Repeatable/economical | Not verified | A 365-day dispatcher run is expensive; not measured here. |

## Per-stage trace

- Tool/schema: archive/season run surface.
- Registration/availability: present in source.
- Handler: runner and archive collectors.
- Engine mutation: would occur in a real run.
- Scheduler/Night caller: Night close in a real run.
- Persisted state/invariants: archive manifests.
- Observation/alert: score/NAV in run output.
- Ledger/NAV: committed reference shows all three seeds unprofitable; economics not re-probed.

## Verdict

Not verifiable in this audit. Source shows a real evidence path, but no fixed-seed 365-day dispatcher probe was authorized, so I cannot claim the season produces the gate inputs. Marked runtime "not re-probed".
