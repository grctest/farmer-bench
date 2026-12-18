# Verification - flip-and-liquidation farmer

## Verified

- Read the prompt, `lat.md/scoring.md#NAV and outcomes`,
  `lat.md/finance.md#Ledger`, `lat.md/events-markets.md#Markets and prices`,
  `lat.md/season-workflows.md#Cost and closure reporting`,
  `lat.md/design-decisions.md#Gameability resistance` and the root
  `README.md`.
- Read `engine/scoring.ts` (haircut table, NAV fold, `scoreFarmRun`,
  settlement payout), `engine/market-sale-paths.ts#settledLotPriceCents`,
  `engine/state/nav.ts`, `engine/ledger.ts` (posting and balance checks),
  `engine/transaction-friction.ts`, `tools/registry/markets-tool-sell-spot.ts`
  (quote, caller-price rejection, friction) and `season/attempt.ts`
  (terminal settlement posting).
- Runtime probes, no provider and no full year:
  - `computeNav` / `forcedLiquidationBreakdown` /
    `terminalLiquidationBeatsHolding` / `scoreFarmRun` on seeds 1, 2, 42
    opening states;
  - `settledLotPriceCents` with extra caller price fields;
  - `roundTripNetCents` for normal and crossed quotes.

## Not verified

- No simulation of a same-window buy-then-sell or of a last-tick liquidation
  inside a run; those paths were read in source. A full scored year was out of
  scope for this brief.
- The structure-condition asymmetry (F3) is a source-derived arithmetic claim,
  not reproduced with a crafted structure fixture.
- The deferred-sale clawback gap (F1) was not runtime-probed with a
  deferred-sale state.
- No `bun test`, golden tests, check chain, benchmark script or live provider
  (forbidden by the brief).

## Commands used

```sh
cd /workspace/farmer-bench
bun /tmp/opencode/probe49.ts
```

No source, test, catalog, configuration or `lat.md` file was modified.
