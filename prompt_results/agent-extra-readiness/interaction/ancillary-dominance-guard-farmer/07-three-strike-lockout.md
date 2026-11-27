# Stage 7 — Three-strike lockout

Repeated capped calls must not lock the agent out of ancillary tools.

## Intent (docs)

`lat.md/error-model.md` — three identical failing calls lock for the phase with `LIMIT_REACHED`.

## Source-verified

- `src/farmbench/runner/dispatcher.ts#invokeToolInternal:1562-1572`: `ok = status === 'ok' || 'queued' || 'partial'`; only `!ok` increments `failureCounts` keyed by `${name}:${argsText}` (`:970`), and `count >= 3` adds the key to `lockedCalls` (`:1567-1569`). A successful call clears the counter (`:1571`).
- `availableTools` / guard checks consult `lockedCalls` for `LIMIT_REACHED` (`dispatcher.ts:1186-1191`, `:1261`); counters are cleared on phase rollover (`:724-725, 1329-1330, 1388-1389, 1527-1528, 1553-1555`).
- Because `record_ancillary_income` returns `OK` for capped calls (Stage 6), identical capped calls never enter the failure branch. The three-strike lock can only be reached by genuinely failed calls such as repeated `NO_OFFER` or `CAPACITY_EXCEEDED`.

## Verdict

**Functional.** No wrongful lockout from legitimate capped work; the lockout mechanics themselves are live and correctly scoped to identical call signatures and phases.
