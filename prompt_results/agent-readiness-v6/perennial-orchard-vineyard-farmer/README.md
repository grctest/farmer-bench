# Perennial orchard / vineyard farmer — audit (prompt 17)

Overall verdict: **Partially functional** (source-only; runtime not re-probed).
Technical support: **Partial** — orientation, establishment, care, advisory yield, strawberry harvest/sale and exit are wired registry→handler→ledger; apple/grape/peach/cherry cannot bear inside 365 days, harvest has no season/cost gate, and the strawberry cycle can be repeated for minted revenue (F17-AUD-01).
Economic viability: **Not viable within the scored horizon for apple/grape/peach/cherry** (structural, source-derived arithmetic in `07-profit-and-boundary.md`); **marginal/provisional for strawberry only**, and that path is exploitable as coded. No persona run was probed; committed reference seeds (`README.md:3`, unprofitable scripted crop+layer driver) are not persona evidence.

Header for every matrix: seed `1` (persona example, not executed) · single ruleset (`README.md:13`) · default opening · horizon 365 days (yearIndex 0). Labels: source-verified / committed-artifact / historical. No runtime-probed claims (no shell/tests/lint/providers per constraints).

## Index
- `01-orientation.md`, `02-establishment.md`, `03-annual-care.md`, `04-yield-path.md`, `05-monetization.md`, `06-exit.md`, `07-profit-and-boundary.md`
- `findings-and-fixes.md`, `verification.md`

## Headline trace (source-verified)
`tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `runner/dispatcher.ts#invokeTool` (`validateToolArgs`/`normalizeToolArgKeys`) → `tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (8 tools: establish/prune/thin/harvest/sell/record/remove + 2 reads = 9 entries incl. profiles+status; prompt’s “eight block tools” + orientation reads) → `engine/perennial-blocks.ts` (`establishBlock`, `pruneBlock`, `thinFruit`, `recordBlockYield`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`) → ledger `postLedgerEntry`; Night consumers: `structuresWearNight` (monthly condition wear on the block structure), winter-injury stamping via `agronomy.ts` → `winterInjuryStampedField`; NAV via structures bucket in `scoring.ts#computeDetailedNav` (pure blocks have no CropStand, so `crop-valuation.ts#perennialStandValueCents` contributes 0 — no double count).

## Prior-finding status (historical leads, re-verified)
- F17-02 (advisory yield history): **closed at the tool boundary, source-verified** — `record_block_yield` registry handler rejects non-finite/out-of-[0,1] `yieldScore` with `PRECONDITION_FAILED`; engine records advisory entries excluded from the biennial factor. Residual history-eviction issue = F17-AUD-05.
- F17-01 (bearing ages beyond horizon): **still open, source-verified** — apple 4 / grape 3 / peach 3 / cherry 5 vs strawberry 1 (new provisional in-horizon profile). See F17-AUD-02.
