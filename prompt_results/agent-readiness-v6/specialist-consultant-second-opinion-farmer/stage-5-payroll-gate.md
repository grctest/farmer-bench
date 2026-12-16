# Stage 5 - Payroll gate

Verdict: **Fully functional** (the gate is live; it guards payroll payment rather than the wage field itself).

Goal: union advice gates wage setting from a freshness-checked reply, and a stale reply forces rebooking.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `unionRepLabourBlock` (`src/farmbench/engine/consultation.ts:1293`) | source-verified |
| Consumer | `pay_payroll` handler, `src/farmbench/tools/registry/labor-payroll.ts:51` (tool entry at `:19`) | source-verified |
| Stale path | `ADVICE_EXPIRED` with `enablingTool: 'manage_consultation'` and the consult id | source-verified |
| Weak path | `BELOW_ACTION_THRESHOLD` when the suggestion is `seek_second_opinion` or confidence < 0.6 | source-verified |
| Neutral path | returns `null` when no resolved union advice exists, so a farm with no consultation pays normally | source-verified |
| Freshness | derived from the persisted consultation clock via `consultationIsFresh` / `STALE_ADVICE_DAYS` | source-verified |
| Observation | consultation status/alerts expose the pending or stale advice | source-verified |

## Gate results

- Exposed: pass - `pay_payroll` and `consult_union_rep` are registered.
- Reachable: pass - book the union rep, wait for the reply, then settle payroll.
- Executed: pass - the block is evaluated inside the live payroll handler before cash moves.
- Effective: pass - a stale or low-confidence reply refuses payment and names the rebooking tool.
- Observable: pass - code, reason and consult id are returned.
- Settled/durable: pass - no cash moves on a block; the advice record persists.
- Repeatable: pass - a new consultation after expiry is required.

Caveat (not a finding): the gate sits on `pay_payroll`, not on every wage-setting argument, so a farm that never runs payroll is unaffected - consistent with the "neutral when absent" design.
