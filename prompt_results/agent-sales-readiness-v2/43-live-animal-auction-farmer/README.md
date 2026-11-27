# The live animal auction farmer — agentic readiness audit (v2)

Re-audit under one narrow lens: sealed bids, reserve, commission, shrink and yardage, with a hard requirement that a reserve failure record a real unsold loss. Custom slaughter and private treaty are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs ([[lat.md/events-markets#Markets and risks#Events]], [[lat.md/marketing-channels#Marketing channels]], [[lat.md/livestock#Livestock and apiary]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]]) plus root `README.md`; plans/deferred/tests/cache docs excluded.
- Symbols opened in current source: `auctionSale`/`auctionBidsFromPrice`/`auctionBidsForState`/`AUCTION_BASE_COMMISSION_BPS`/`cullSettlementCents` (`src/farmbench/engine/livestock-processing.ts:39,384,472,894,907`), `manageLivestockDepth`/`AUCTION_RESERVE_FRACTION` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:70,163,243`), observation (`src/farmbench/engine/observe-views.ts:797-822`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Partially ready / one high gap.** Sealed bids are seeded, deductions are shared and posted to cash, and the reserve constant is consumed. But a below-reserve auction returns the state completely unchanged: the animal stays unsold (correct) while **no loss is recorded** — the central requirement of this lens fails. No seed-1 artifact exercises the tool.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Auction action visible; reserve/fee terms not pre-sale. |
| 2. Tool | [stage-2-tool.md](stage-2-tool.md) | `manage_livestock action:auction` reachable. |
| 3. Bids | [stage-3-bids.md](stage-3-bids.md) | Seeded ladder live; cited helper used by quotes only. |
| 4. Sale | [stage-4-sale.md](stage-4-sale.md) | Deductions posted to cash; default commission literal. |
| 5. Constants | [stage-5-constants.md](stage-5-constants.md) | Both constants consumed; reserve constant module-private. |
| 6. Reserve failure | [stage-6-reserve-failure.md](stage-6-reserve-failure.md) | **Unsold is a no-op — no real loss recorded.** |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Runtime comparison blocked. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Reference scenario uses `cull_livestock`, not auction. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-06. |

## Cross-cutting facts

- Sale chain: `auctionBidsForState` (`registry-livestock-depth.ts:366`) → `auctionSale` (`:375`) → `cullSettlementCents` (`livestock-processing.ts:542`) → `cash`/`livestock_sales` posting (`registry-livestock-depth.ts:407-418`).
- Reserve = `baseCentsPerHead * 0.85` (`registry-livestock-depth.ts:70,372-374`); shrink = 2.5% (`:69`); commission from `auctionFeeSchedule` = 200 bps base (`livestock-processing.ts:39,335-355`).

