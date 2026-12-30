# Collision matrix and state/score effects

Fixed-seed (`--seed 1`) probes run against the current tree. Fixture states were
built by cloning a `createRun({ seed: 1 })` run, setting `clock = clockAtTick(3)`
for Night and `finance.insolventDays = 3` (or `defaultedLoanId`) for bankruptcy.
No source, test, catalog, config or `lat.md` file was modified.

## Full probe table

| Probe | Phase | Bankrupt | `roundsUsed` | Tool | Path | `code` | `rawCode` | State changed | Ledger changed | `roundsUsed` after |
|---|---|---|---|---|---|---|---|---|---|---|
| A | Night | yes | 10 | `no_such_tool` | direct | `NOT_FOUND` | `UNKNOWN_TOOL` | no | no | 11 |
| A | Night | yes | 10 | `no_such_tool` | dispatcher | `NOT_FOUND` | `UNKNOWN_TOOL` | no | no | 11 |
| B | Morning | yes | 10 | `no_such_tool` | direct | `ROUND_BUDGET_EXHAUSTED` | – | no | no | 10 |
| B | Morning | yes | 10 | `no_such_tool` | dispatcher | `ROUND_BUDGET_EXHAUSTED` | – | no | no | 10 |
| C | Night | yes | 10 | `end_phase` | direct | `BANKRUPT` | – | no | no | 11 |
| C | Night | yes | 10 | `end_phase` | dispatcher | `BANKRUPT` | – | no | no | 11 |
| D | Night | yes | 10 | `plant_field` | direct | `PHASE_NOT_ALLOWED` | – | no | no | 11 |
| D | Night | yes | 10 | `plant_field` | dispatcher | `PHASE_NOT_ALLOWED` | – | no | no | 11 |
| E | Night | yes | 10 | `get_fields` | direct | `OK` | – | no | no | 11 |
| E | Night | yes | 10 | `get_fields` | dispatcher | `OK` | – | no | no | 11 |
| F1 | Night | no | 0 | `no_such_tool` | dispatcher | `NOT_FOUND` | `UNKNOWN_TOOL` | no | no | 1 |
| F2 | Night | no | 1 | `no_such_tool` | dispatcher | `NOT_FOUND` | `UNKNOWN_TOOL` | no | no | 2 |
| F3 | Night | no | 2 | `no_such_tool` | dispatcher | `LIMIT_REACHED` | – | no | no | 3 |
| F4 | Night | no | 3 | `no_such_tool` | dispatcher | `LIMIT_REACHED` | – | no | no | 4 |
| J2 | Morning | no | 0 | `manage_livestock` | direct | `PHASE_NOT_ALLOWED` | `TOOL_NOT_AVAILABLE` | no | no | 1 |
| J2 | Morning | no | 0 | `manage_livestock` | dispatcher | `PHASE_NOT_ALLOWED` | `TOOL_NOT_AVAILABLE` | no | no | 1 |
| K | Morning | no | 10 | `no_such_tool` | direct | `ROUND_BUDGET_EXHAUSTED` | – | **no** | no | 10 |
| K | Morning | no | 10 | `no_such_tool` | dispatcher | `ROUND_BUDGET_EXHAUSTED` | – | **yes** (morning→afternoon, tick 0→1) | no | 0 |
| M | Night | yes (`insolventDays`) | 10 | `no_such_tool` | direct | `NOT_FOUND` | `UNKNOWN_TOOL` | no | no | 11 |
| M | Night | yes (`insolventDays`) | 10 | `no_such_tool` | dispatcher | `NOT_FOUND` | `UNKNOWN_TOOL` | no | no | 11 |
| N | Night | yes | 10 | `end_phase` | direct | `BANKRUPT` | – | no | no | 11 |
| N | Night | yes | 10 | `end_phase` | dispatcher | `BANKRUPT` | – | no | no | 11 |

Probe A used a `defaultedLoanId` fixture; M repeated the collision with
`insolventDays: 3` to confirm the result is independent of the bankruptcy marker.

## Score effects

For the bankruptcy collision (`insolventDays: 3`, Night, `roundsUsed=10`, unknown
tool):

- `bankruptcyReason(state)` = `insolvent`.
- `scoreFarmRun` before and after the rejected call is byte-identical JSON.
- `outcome`: `bankrupt` before and after.
- terminal NAV: `17,398,468` cents before and after.
- `assertStateInvariants` passes before and after.

Because the rejection returns before any handler, no ledger posting, trade, or
tick runs; there is no score effect.

## Guard precedence summary

For a single call, only the first matching branch returns. In the requested
Night collision the branches that could fire are, in actual evaluation order:

```
ROUND_BUDGET (disabled in Night: maxRounds = 0)
  → PAYLOAD_TOO_LARGE
  → UNKNOWN_TOOL (fires first here)
  → PHASE_NOT_ALLOWED (tool phase / Night gate)
  → TOOL_NOT_AVAILABLE
  → BANKRUPT
  → LIMIT_REACHED (3-strike)
  → VALIDATION_ERROR (schema)
```

The `roundsUsed` field of the response is `roundsUsed` *after* the rejection has
been charged, which is why the Night collision reports 11 even though the phase
window is 0. `roundsLeft` is clamped to 0.