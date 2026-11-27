# Stage 2 — Trigger

## Question

Can the farm be driven into a state where `bankruptcyReason` returns a reason, and is that reason surfaced to the agent?

## Intended contract (docs)

`lat.md/finance.md#Obligations, tax, and bankruptcy` names `src/farmbench/engine/scoring.ts#bankruptcyReason` as the authoritative terminal failure check shared by snapshots, dispatcher and scoring. `lat.md/scoring.md#NAV and outcomes` says `isBankrupt` gates bankrupt-state behaviour across snapshots and the dispatcher; `isBankrupt` is literally `bankruptcyReason(state) !== null` (`scoring.ts:330-332`). `lat.md/finance-night.md#Lending and covenants` says covenants can trigger failure finalization; `lat.md/finance-night.md#Tax and obligations` describes the nightly obligations that feed it.

## What works

The seed-1 probe exercised all four branches of `bankruptcyReason` (`scoring.ts:844-862`) with `createRun({seed:'1'})` plus a finance fixture, and each returned exactly one reason:

| Fixture on seed-1 opening state | Observed `bankruptcyReason` |
|---|---|
| `defaultedLoanId = 'P-DEFAULT'` | `loan_default` |
| `mandatoryPaymentFailure = {kind:'lease_rent', …}` | `payment_failure_cascade` |
| `insolventDays = 3` | `insolvent` |
| `cashCents=-300000, debtCents=400000, operatingLineCents=100000, negativeCashDays=5` | `persistent_negative_cash` |

The natural production path is live: `src/farmbench/engine/finance/lending-night.ts#covenantsNight:114-152` computes `negativeCashDays` and `insolventDays` from `computeNav(next).total < 0` and the cash/debt thresholds and writes `mandatoryPaymentFailure` from `ctx.paymentFailureCandidate`; it is composed by `createFinanceSystem` and runs on the Night tick (`lat.md/finance.md#Night settlement`). The seed-1 CLI year advanced all 1460 ticks, so the trigger path is reachable in a real season rather than a stub.

For every reason the probe observed the same terminal reaction: `snapshot.navBasis: 'forced'`, `scoreFarmRun(opening, terminal, 'completed').outcome: 'bankrupt'`, `get_observation` OK with forced `finance.navCents`, and `BANKRUPT` on the settlement/clock tools (`probe3.json`, all four `out.*` blocks).

## What is broken or missing for an AI agent

- The trigger is entirely state-derived; there is no public tool that reports the reason. The agent cannot request "why am I terminated" — it must infer from the `data.reason` attached to a rejected call (`src/farmbench/runner/dispatcher.ts:1087-1091`).
- Only one of the four reasons (`loan_default`) appears in any `get_*` read, via `get_lender_status`'s `defaultedLoanId`; `insolvent`, `payment_failure_cascade` and `persistent_negative_cash` are invisible until a rejected call.
- The prompt never mentions bankruptcy (`probe4.json:36`), so an agent cannot pre-emptively stop settlement attempts after the Night tick that flips `insolventDays` to 3.

## Fix

1. Publish `bankruptcyReason(state)` through the `terminal` observation view proposed in stage 1 and through a read-only `get_terminal_status` tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
2. Add a high-severity notice on the transition into bankruptcy from `covenantsNight` (`lending-night.ts:132-152`) so the next morning's `buildObservation` leads with the reason.
3. Add a regression probe that asserts all four reasons surface identically in observation, envelope and score (the seed-1 fixture table above is the template).

## Evidence citations

`src/farmbench/engine/scoring.ts#bankruptcyReason:844-862`, `#isBankrupt:330-332`; `src/farmbench/engine/finance/lending-night.ts#covenantsNight:114-152`; `src/farmbench/runner/dispatcher.ts:1085-1094`; `src/farmbench/tools/registry/finance.ts:1092`; `lat.md/finance.md#Obligations, tax, and bankruptcy:31-35`; `lat.md/finance-night.md#Lending and covenants:31-35`; probe3.json (four-reason table).
