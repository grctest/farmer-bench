# Stage 1 - Orientation (genetics, herd status, advanced reproduction status)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_genetics` and `get_advanced_reproduction_status` via `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` / `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus`; `get_herd_status` in the livestock registry. |
| Reachable | pass | Livestock-gated reads, phase `*`. |
| Executed | pass | Handlers read persisted `state.genetics.records`, herd breeding state and advanced-reproduction records with cursor paging. |
| Effective | pass | EPDs, pedigree depth, inbreeding, replacement pressure and protocol/transfer rows are published from state, not constants. |
| Observable / recoverable | pass | Pending AI and transfers are listed; empty pages return a stable cursor result. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic paged reads. |

## Trace

- Tools: `get_genetics {cursor?, limit?}`, `get_herd_status`, `get_advanced_reproduction_status`.
- Registration: `advancedSystemsToolEntries`, `getGeneticsStatus`, livestock registry.
- Handler: read-only projections.
- Engine reads: `state.genetics`, `state.livestock`, `herd.advancedReproduction`.
- Night caller: n/a.
- Persisted state: genetics records (cap 400), herd breeding fields.
- Observation/alert: `advancedReproductionAlerts`.
- Ledger/NAV: none.
- Exact symbols: `getGeneticsStatus`, `advancedReproductionAlerts`, `GENETICS_LEDGER_CAP`.

## Notes

No defect found.
