# 02 — Trigger

## Contract (docs)

`lat.md/finance.md#Obligations, tax, and bankruptcy`: `bankruptcyReason` returns
the first applicable reason in fixed order: `loan_default`,
`payment_failure_cascade`, `insolvent` after three negative-NAV days, or
`persistent_negative_cash` after five days below −200,000 cents with debt at the
operating line; `null` means solvent.

`lat.md/scoring.md#NAV and outcomes`: "bankruptcy forcing the liquidation
basis".

## Implementation trace

- `src/farmbench/engine/scoring.ts#bankruptcyReason` (line 1911) implements the
  four checks in that exact order and returns the reason string or `null`.
- `src/farmbench/engine/scoring.ts#isBankrupt` (line 1150) is a one-line wrapper
  on `bankruptcyReason`.
- Live callers confirmed in `src/`: `dispatcher.ts` (BANKRUPT envelope),
  `scoring.ts#scoreFarmRun`, `observe.ts` (via `isBankrupt` and
  `forcedWindowDeadline`), `facade.ts#endPhase`, `phase-advance.ts`,
  `runner/scripted*.ts`, `tools/registry/finance.ts#get_insolvency_status`,
  `persistence/run-store.ts`, and `season/attempt.ts`.
- Night producer: `src/farmbench/engine/finance/lending-night.ts#covenantsNight`
  increments `insolventDays` / `negativeCashDays` and sets
  `mandatoryPaymentFailure` from the composer's failure candidate.

## Fixed-seed `seed: "1"` probe

Opening seed-1 state (from `createRun({ seed: "1" })`):

- day 1, phase `morning`, cash 10,000,000c, debt 0c, `bankruptcyReason: null`.

Triggering the four documented branches on that seed-1 state:

| Constructed state | `bankruptcyReason` |
|---|---|
| `finance.defaultedLoanId` set | `loan_default` |
| `finance.mandatoryPaymentFailure` set | `payment_failure_cascade` |
| `finance.insolventDays = 3` | `insolvent` |
| `cashCents < -200000`, `debtCents >= operatingLineCents`, `negativeCashDays = 5` | `persistent_negative_cash` |

The probe uses the invariant-valid `insolventDays = 3` state for the live
dispatcher session (the `loan_default` branch requires a matching persisted
term loan under `assertStateInvariants`).

Bankruptcy observability when triggered:

- `get_observation` publishes `navBasis: "forced"` and a
  `forced_liquidation_window` deadline (`forced_window:0:1`).
- `get_insolvency_status` publishes `insolvent: true`, `reason: "insolvent"`.
- The first blocked call returns the reason in the rejection data
  (`{ code: "BANKRUPT", data: { reason: "insolvent" } }`).
- The normal `get_observation` payload does not include the reason string
  (see F4 in [findings-and-fixes.md](findings-and-fixes.md)).

## Assessment

- **Works:** trigger resolution is correct and deterministic for all four
  documented branches; bankruptcy is surfaced to the agent through the
  observation basis, the forced-window deadline, the `get_insolvency_status`
  tool and the `BANKRUPT` rejection envelope.
- **Broken elsewhere:** the season provider loop does not consult
  `bankruptcyReason` at all; it infers bankruptcy from an emptied tool list and
  therefore classifies a bankrupt day as `round_budget` (F1 in
  [findings-and-fixes.md](findings-and-fixes.md)).
- **Evidence class:** `docs-cited` + `source-verified` + `runtime-probed`.

