# Fixed-seed delta probe — seed 1 (runtime-probed)

Evidence label: **runtime-probed → committed-artifact**. Command (run from repo root, current checkout):

```
FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-seed1 \
  /workspace/.bun/bin/bun -e '... createRun({seed:"1"}) -> createSession -> invokeTool ...'
```

## Observed results

| Call | Result |
|---|---|
| `get_observation {}` | `OK`; `finance={cashCents:10000000, debtCents:0, operatingLineCents:5000000, navCents:35181000}`; `noticeCount=0`, `workOrderCount=0` |
| `borrow_operating_line {amountCents:100000}` | `OK`; cash +100000, debt +100000 |
| `get_observation {mode:"delta"}` (same day) | `OK`; keys `yearIndex, day, phase, date, fromTick, toTick, financeDelta, changes`; `financeDelta={cashCents:100000, debtCents:100000}` |
| `get_observation {}` after full mutation | cash 10100000, debt 100000, NAV unchanged |
| `get_observation {mode:"delta"}` with no intervening mutation | only framing keys; no `financeDelta`, no count fields, no `changes` |

Reconciliation: every emitted `financeDelta` field equals the difference of the before/after `buildObservation` finance fields (cash 100000, debt 100000, NAV 0). No fabricated currency movement on the live path.

Hand-built observation probe: `observationDelta({finance.navCents:500}, {finance without navCents})` → `financeDelta.navCents = -500` (latent defect OD-01).

## Scope

No live model provider, no source/test/config/lat.md changes. Bun v1.4.5 (project pins 1.3.14) was used only as a deterministic runtime harness.
