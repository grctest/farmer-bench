# Safe-integer quantity farmer — audit deliverables

**Lens:** every inventory quantity and money field stays a non-negative safe integer.

**Overall verdict:** **IMPROVED** — fractional/unsafe values are rejected at tool commit, but the hub re-implements the guard and cwt/t conversions still feed fractional kg into `processedKg`.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Orientation](01-orientation.md) |
| 2 | [Unit conversion](02-unit-conversion.md) |
| 3 | [Rate application](03-rate-application.md) |
| 4 | [Money postings](04-money-postings.md) |
| 5 | [Guard invocation](05-guard-invocation.md) |
| 6 | [Hub assertion](06-hub-assertion.md) |
| 7 | [Long-season accumulation](07-long-season-accumulation.md) |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| Q1 | Medium | `assertSafeInteger` is not the hub guard |
| Q2 | Medium | cwt/t conversions leave fractional kg in `processedKg` |
| Q3 | Low | `workOrders.acres` intentionally exempt (scope note) |

## Now-fixed (were open in the prior audit)

- **Stale F3 (tool commits bypass safe-integer hub) — fixed:** `dispatcher.ts:1511-1527` validates `nextState`; runtime-probed hub rejects a fractional inventory lot.
- **Partial fix — processedKg rounding:** `postharvest.ts:438,455` now rounds capacity/kept mass, but `Math.min(lotKg, Math.round(remaining))` can still keep a fractional `lotKg`.

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
