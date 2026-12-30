# 08 — Evidence and settlement

## Contract (docs)

- `lat.md/scoring.md#Season orchestration`: `attempt.ts#terminalSettlementPosting`
  calls `terminalSettlementPayout` only on the forced-liquidation basis and
  `holding` attempts post nothing.
- `lat.md/validity-evidence.md`: `docs/reference/scripted-year-baseline.json`
  records the deterministic 365-day scripted result for seeds 1, 2 and 3.
- `lat.md/finance.md#Obligations, tax, and bankruptcy`: uncovered clawback,
  shortfall and theft amounts are booked once per year.

## Year-scale evidence actually available

The committed fixed-seed reference artifact
`docs/reference/scripted-year-baseline.json` records for seed 1:

| Field | Value |
|---|---|
| `outcome` | `completed` |
| `openingNavCents` | 35,110,638 |
| `terminalNavCents` | 12,064,668 |
| `profitCents` | −23,045,970 |
| `profitable` | false |
| `harvestedCropLots` | 0 |

No committed reference artifact contains `"outcome": "bankrupt"` (search over
`docs/`, `realism/` and `prompt_results/` returned none). The committed seed-1
year therefore provides **no year-scale bankruptcy evidence**; it only
establishes that an unassisted born-solvent seed-1 year does not go bankrupt
and completes normally.

## Fixed-seed settlement evidence

- `probes/probe-bankruptcy-freeze.seed1.out` shows that after bankruptcy no
  call can advance the clock or post to the ledger (`postingDelta: 0`,
  `cashDeltaCents: 0` for all 8 probed calls). The liquidation settlement is
  therefore a read-side projection only.
- `src/farmbench/season/attempt.ts#terminalSettlementPosting` only constructs
  ledger entries when `basis === 'forced'`; `terminalSettlementPayout` reports
  `payoutCents: 17,385,550`, `recoveredCents: 108,000`,
  `remainingDebtCents: 0` for the probed terminal state.
- `probes/probe-provider-day-bankruptcy.seed1.out` shows the season loop's
  day-level outcome is `round_budget`, not `bankrupt`; after scoring, the
  manifest's `outcome` would be `bankrupt` while `failureClass` remains
  `round_budget` and `excludedFromRanking` is `true`.

## Test harness results

| Command | Result |
|---|---|
| `bun test tests/unit/runner/invoke-guards.test.ts` | 2 pass |
| `bun test tests/unit/runner/bankruptcy-gate.test.ts` | 3 pass |
| `bun test tests/unit/scoring/nav-basis.test.ts` | 6 pass / 1 fail (snapshot forced NAV) |
| `bun test tests/unit/runner/invoke-guards.test.ts tests/unit/scoring/nav-basis.test.ts` | 6 pass / 1 fail |

## Assessment

- **What the evidence supports:** the dispatcher freeze, scoring override,
  persistence override and settlement freeze are live and verified on a
  fixed-seed state; the failure is in the season provider-day classifier
  (F1) and in forced-NAV unification (F2).
- **What is missing:** a committed fixed-seed bankruptcy year artifact and any
  unit test that runs `runProviderDay` against a bankrupt session.
- **Limitation:** full 365-day live dispatcher runs were not executed in this
  environment (roughly 7 s per simulated day). Year-scale statements rest on
  the committed artifact + source review; the live probes cover the `seed: "1"`
  terminal state, the dispatcher, the provider-day loop and the persisted score
  path directly.
- **Evidence class:** `artifact-cited` + `runtime-probed` + `test-verified` +
  `source-verified`.

