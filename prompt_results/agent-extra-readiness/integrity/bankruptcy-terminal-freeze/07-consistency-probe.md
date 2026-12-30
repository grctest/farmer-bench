# 07 — Consistency probe

## Contract (docs)

- `lat.md/finance.md#Obligations, tax, and bankruptcy`: "The gate has a single
  authority so snapshots, dispatcher, and scoring cannot disagree on why a run
  failed."
- `lat.md/scoring.md#NAV and outcomes`: "Both bases are always carried ...
  so snapshots, drivers, and leaderboards cannot silently disagree."
- `lat.md/runner-internals.md#Failure classification`: only `completed` and
  `bankrupt` outcomes rank; `round_budget` is excluded.
- `lat.md/architecture.md`: a bankrupt terminal state resolves to `bankrupt`
  even when the caller passes `completed`.

## What agrees (fixed-seed `seed: "1"`)

| Surface | Outcome / reason | Basis | Frozen? |
|---|---|---|---|
| Dispatcher (`invokeTool`) | `BANKRUPT`, `reason: "insolvent"` | n/a | cash/posting Δ 0 |
| `get_insolvency_status` | `insolvent: true`, `reason: "insolvent"` | liquidation order present | read-only |
| `get_observation` | `navBasis: "forced"`, `forced_liquidation_window` deadline | forced | read-only |
| `scoreFarmRun` | `outcome: "bankrupt"` even for caller `'completed'` | forced | n/a |
| Persisted `run_score` | `outcome: "bankrupt"` | forced | n/a |
| `snapshot()` | `navBasis: "forced"` | forced | n/a |
| `availableTools` | `get_insolvency_status` present; mutations absent | n/a | n/a |

All of these derive the bankruptcy fact from the same
`src/farmbench/engine/scoring.ts#bankruptcyReason` authority.

## What disagrees

1. **Three different forced-NAV values for the same terminal state**

   | Surface | Forced NAV |
   |---|---|
   | `scoreFarmRun` / `buildObservation.finance.navCents` / persisted score | 17,398,468c |
   | `snapshot().navCents` / `get_insolvency_status.payoutCents` | 17,385,550c |
   | `navFor(state, 'forced').cents` / `get_nav_breakdown.forced.totalCents` | 17,357,733c |

   Root cause: `scoreFarmRun` uses the opening-anchored
   `forcedLiquidationBreakdown(terminal, pricers, opening)` plus the NPC
   occupancy adjustment; `snapshot` and `terminalSettlementPayout` omit both;
   `navFor`/`get_nav_breakdown` omit the opening baseline but add the NPC
   adjustment.

2. **Provider-day classification disagrees with the scored outcome.**
   `probes/probe-provider-day-bankruptcy.seed1.out` shows that
   `runProviderDay` on an `insolvent` seed-1 session returns
   `outcome: "round_budget"` after 2 paid provider invocations, even though
   `bankruptcyReason` is `insolvent` and the state is frozen. The subsequent
   `scoreFarmRun` produces `outcome: "bankrupt"`, but
   `seasonFailureClass('round_budget', 'round_budget')` is `round_budget` and
   `shouldExcludeFromRanking` returns `true`, so a legitimate bankruptcy is
   excluded from ranking.

3. **Credit status contradicts the dispatcher block.**
   `get_credit_status` on the same terminal state returns `approved: true`
   (while `request_credit` is rejected with `BANKRUPT`), and neither
   `get_credit_status` nor `get_lender_status` mentions the terminal freeze.

## Assessment

- **Outcome and basis agree everywhere** except the season provider-day
  classification, where the bankruptcy fact is not read from
  `bankruptcyReason` at all.
- **Values do not agree**: the same terminal state has three forced-NAV totals
  and the termination reason is not present in the default observation.
- **Evidence class:** `docs-cited` + `source-verified` + `runtime-probed`.

