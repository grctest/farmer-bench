# Method, gates and scope

## Prompt and entity

- Prompt: `prompts/plan-prompt/contractors-23-market-analyst.md`.
- Entity: the single `market_analyst` advice source. Everything about the
  analyst an agent must reason about is in scope; marketing channels, other
  specialists and farm operations are in scope only where this provider
  depends on them.
- Fixed context recorded for arithmetic: seed `contractors-market-analyst`,
  default `standard` opening state, horizon 365 days, crop-year clock
  (4 phases/day, 365-day calendar). No command that exercises the dispatcher
  was run in this pass.

## Evidence classes

- `source-verified` — read directly in current `src/` and `lat.md/`.
- `committed-artifact` — read from a committed test or committed JSON; not
  executed here.
- `runtime-probed` — none in this pass.
- `historical` — prior report content; not used to establish current status.

## Gate definitions applied to each stage

- **Exposed** — one registry entry, correct domain/phase, provider-visible,
  exported schema admits the handler's arguments/aliases, no shadow name.
- **Reachable** — no hidden state or caller-forged value is needed to call it;
  state gates are satisfiable from the opening state or by a named enabling
  tool.
- **Executed** — dispatcher validation → handler → engine mutation; the
  Night caller actually runs.
- **Effective** — the decision the agent is told the read unlocks really
  changes the settlement path.
- **Observable and recoverable** — state, deadlines, freshness, prerequisites
  and the next enabling tool are published; rejection codes are specific and
  non-destructive.
- **Settled and durable** — cash/NAV post once; invariants hold; the state
  survives `runTick` and the year boundary.
- **Repeatable and economical** — a second cycle works; cost is reconciled
  against a correctly timed sale in fixed-seed arithmetic.

## Tool surface this audit walks

- `get_advice` (`domain: 'observe'`, `action: 'get_advice'`, `phase: '*'`,
  `readOnly: false`) in
  `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`.
- Consumers: `sell_spot`
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`),
  `sign_marketing_contract` / `price_hta`
  (`src/farmbench/tools/registry/markets.ts`,
  `src/farmbench/engine/marketing-contracts.ts`), plus read-side
  `get_observation` / `get_info_network` / `get_advice(signalRef|adviceReadId)`.

## Out of scope / not executed

- `bun test`, the full check chain and any live model provider were not run
  (prompt §2).
- No fixed-seed dispatcher probe was authorized, so no stage claims runtime
  success; runtime behaviour stays "not re-probed".

## Verdict rationale

- **Overall: Partially functional.**
- **Technical support:** exposed, reachable and executed for the price/basis/HTA
  decision bridges; several advertised advisory topics have no consumer; two
  small state-management defects (pending eviction, `adviceReadId` handling).
- **Economic result:** not re-probed; source-derived bound shows the fee is
  only recoverable above a break-even bushel volume at the 1 % cap.

