# Fixed-cost calibration

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | No | No `fixedCost`/`fixed_cost`/`FIXED_COST` symbol exists in `src/farmbench/**/*.ts` (grep: no matches). |
| Reachable | No | No tool exposes a fixed-cost calibration constant. |
| Executed | No | Nothing to execute. |
| Effective | Safe by absence | No invented constant is returned. |
| Observable/recoverable | Partial | Absence is not announced by a specific code on this seam. |
| Settled/durable | N/A | No state. |
| Repeatable/economical | N/A | N/A. |

## Trace

- Tool/schema: none.
- Registration/availability: none.
- Handler: none.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: none.
- Ledger/NAV: operating costs are itemized elsewhere; there is no single fixed-cost calibration constant.
- Source symbol: none (absence verified by grep over `src/farmbench`).
- Evidence class: source-verified (absence).

## Result

Partial. The probe succeeds in the sense that no plausible fixed-cost number was silently invented. It fails the "clean rejection with a specific code" bar because the seam does not exist at all, so a caller asking for it gets no `NOT_IMPLEMENTED` response from a named tool. This is a low-severity documentation/discoverability gap, not a correctness bug. See finding F-52-2.
