# Flip-and-liquidation farmer — audit index

Terminal-economics audit: same-window buy/sell flips, last-tick forced
liquidation and the zero-profit margin rule. Fixed setup: seed 42, current
ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime is **not re-probed**.

## Overall verdict

**Fully functional** for the audited properties, with Low notes. Caller sale
prices cannot reach settlement, the forced-liquidation haircut is a single
published table applied once per bucket, both NAV bases are always carried, and
terminal payout is clamped at zero so no negative-NAV leak exists. The
zero-profit margin rule is implemented as a validity exploit-suite assertion,
not as a live runtime block (F49-1).

## Enhancement pass

Verdict: `Fully functional -> Fully functional` (unchanged).

Counts: confirmed 2 · corrected 0 · invalidated 0 · new 0. Both Low notes
reproduce at their cited symbols; F49-1's premise was clarified (the round-trip
helper is non-positive only under the market's ask >= bid ordering, which it does
not enforce). No run was executed: the economic result remains unmeasured.

## Technical vs economic result

- **Technical:** source-verified across `engine/scoring.ts`,
  `engine/market-sale-paths.ts`, `engine/state/nav.ts`,
  `engine/ledger.ts`, `validity/exploits.ts`, `season/attempt.ts`.
- **Economic:** no run was executed. The economic claim that a final-window
  flip cannot profit rests on `transaction-friction.ts#roundTripNetCents`
  being non-positive by construction and on engine-quoted sale prices, not on a
  measured run.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Zero-profit margin rule | [stage-margin.md](stage-margin.md) | Fully functional (probe-level) |
| Forced-liquidation haircut | [stage-liquidation.md](stage-liquidation.md) | Fully functional |
| Basis parity (holding vs forced) | [stage-basis.md](stage-basis.md) | Fully functional |
| Quote authority on final sale | [stage-quote-authority.md](stage-quote-authority.md) | Fully functional |
| Ledger / clawback reconciliation | [stage-ledger.md](stage-ledger.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High,
0 Medium, 2 Low.

## Evidence

See [verification.md](verification.md).
