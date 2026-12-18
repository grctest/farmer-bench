# Method, fixed parameters and stage gates

This audit covers one narrow entity: the `market_analyst` information provider in
`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, reached through
`get_advice` (`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`)
and consumed by the sale/contract rails described in section 3 of the prompt.

## Fixed evidence parameters

| Parameter | Value | Basis |
|---|---|---|
| Seed | `market-analyst-reaudit-2026-12` | Chosen and recorded for this audit. No runtime probe was authorized, so the seed only labels the reasoning/arithmetic; it was not executed. |
| Ruleset | `realism_v1` | source-verified: `src/farmbench/engine/run-config.ts#resolveRunConfig` returns `rulesetId: 'realism_v1'` (run-config.ts:232-233). |
| Opening scenario | Default home-place farm from `buildStartingState`: 40-acre field `F-001`, `STARTING_CASH_CENTS` 10,000,000c, `OPERATING_LINE_CENTS` 5,000,000c, opening fleet/inventory/neighbours. | source-verified: `src/farmbench/engine/scenario.ts` lines 82-83, 708-710, 772-815. |
| Horizon | 365 days / 1,460 ticks (4 phases per day), reasoned across the year boundary. | source-verified: root `README.md` line 13 ("365 days, 4 phases a day, 1,460 ticks"); `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/info-state.ts#addInfoDays`. |
| Market price used for arithmetic | Published base fallback corn 500c/bu (`lat.md/events-markets.md`, `BASE_PRICES_CENTS`). | source-verified constant in `src/farmbench/engine/markets.ts`; used only as an explicit illustrative anchor. |

## Evidence classes used

- **source-verified** - current source code read in this audit. Arithmetic derived
  from current source constants is labeled source-derived arithmetic inside the
  claim and still carries this class.
- **committed-artifact** - tests, manifests or reference artifacts committed in
  the repository.
- **runtime-probed** - none in this audit.
- **historical** - an earlier pass's report, used only as a hint.

## What was not run (operator constraints)

No `bun test`, no `bun run check`/check chain, no live model provider, no
dispatcher probe. Every runtime claim is therefore **not re-probed**. A
source-only audit can prove a defect or an impossibility; it cannot prove that a
dispatcher path succeeds.

The repository's git metadata was unreadable (`fatal: detected dubious ownership
in repository`), and changing global git configuration is outside the allowed
write set, so no commit hash is recorded. The audit is against the working tree
as found.

## The seven stage gates

A stage is **fully functional** only when all applicable gates pass. Each stage
document records which gates apply and the verdict per gate.

| Gate | What it requires here |
|---|---|
| Exposed | Exactly one `get_advice` registry entry in the `observe` domain, phase `*`; the exported schema admits every handler argument and alias; no placeholder or shadow registration. |
| Reachable | `availableToolsForState` admits it with no prerequisite domain; opening cash can pay the 50,000c fee; owner hours, inventory and phase do not hide it. |
| Executed | `validateToolArgs` -> `normalizeToolArgKeys` -> `invokeTool` reach the real handler; the fee posts; a pending request is staged; Night resolves it into a delivered signal. |
| Effective | The delivered signal changes the intended economic variable: `sell_spot` price, basis contract term, HTA locked price; dependent settlement consumes persisted state, not caller labels. |
| Observable and recoverable | The free read and the compact observation disclose fee, lag, freshness, accuracy, bias, conflict and cap; rejections are specific and non-destructive; stale/unknown references fail safely. |
| Settled and durable | The fee posts once through `postLedgerEntry`; cash and NAV move together; invariants hold after the call, after `runTick` and across the year boundary; the signal survives in bounded state until expiry. |
| Repeatable and economical | A second cycle on a later day works with fresh advice and a new lag; guard paths fail safely; the 50,000c fee can be reconciled against the bounded value of a sale. |

## Cross-references

- [README.md](README.md) - index and summary verdict.
- [01-identity-discovery.md](01-identity-discovery.md) ... [13-invariants-durability.md](13-invariants-durability.md) - one document per section-3 stage.
- [findings-and-fixes.md](findings-and-fixes.md) - every finding with severity, exact fix and regression scenarios.
- [verification.md](verification.md) - claim-by-claim verification ledger and the probes an operator could authorize to upgrade source claims to runtime evidence.
