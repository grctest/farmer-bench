# Stage 02 — Build and head-count gate — biogas digester

Gate classification: **Pass (with an observability caveat)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: below 100 head → `SCALE_NOT_MET` + `buy_livestock` hint | `diversified-enterprises.ts#buildDigester:884-896` |
| source-verified: no power → `PRECONDITION_FAILED` + generator hints | `diversified-enterprises.ts:897-907` |
| source-verified: second build → `ALREADY_BUILT` | `diversified-enterprises.ts:908-911` |
| source-verified: cash gate → `INSUFFICIENT_FUNDS` | `diversified-enterprises.ts:912-923` |
| source-verified: one balanced capital posting and structure | `diversified-enterprises.ts:924-967` |
| source-verified: digester is a structure, not `field.energyUse` | `diversified-enterprises.ts:938-960` (no field write) |
| source-verified: guard codes registered | `tool-codes.ts` contains `SCALE_NOT_MET`, `PRECONDITION_FAILED`, `ALREADY_BUILT`, `INSUFFICIENT_FUNDS` |

## Full implementation trace

Public tool/action: `build_digester` (markets, M/A/E, order 133).
Schema/registration: single entry `diversification.ts:245-269`; generated closed schema with no caller amount; TOOL_REGISTRY uniqueness asserted.
Availability: exposed in M/A/E from opening state with no prerequisite; every rejection returns the original state.
Handler → engine mutation: handler passes `state` and `clock` only (no caller head/price), maps success/failure codes directly.
Engine mutation: head = sum of `livestock[*].head`; refuses <100 with required/current head and `enablingTool: 'buy_livestock'`; requires `powerAvailable`; refuses a second digester; requires cash ≥ 2,000,000¢; posts `equipment` debit/`cash` credit; appends structure id `DIGESTER-<year>-1` with `resaleValueCents = 1,200,000`; appends `DigesterState`; recomputes `finance.cashCents` from the ledger.
Scheduler/Night: no work order; the power prerequisite can change on a storm night through `events.ts` → `reportGridOutage` → `powerAvailable`.
Observation/alert: rejection data names `buy_livestock`, `buy_automation`/`refuel_generator`; status does not publish the gate before the attempt (F-09).
Ledger/NAV/settlement: capital cash outflow once; structure enters `scoring.ts#collectRawSums:550`; no decommission payable is created for digesters.
Invariants: hub checks ledger/cash equality; digester count/id unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The build gate is specific, non-destructive and posts nothing on failure. Full 365-day reachability requires buying at least 40 more head from the 60-head opening herd (source arithmetic). The digester is explicitly **not** a field conversion; `applyDigestate` later refuses any field with `energyUse`.
