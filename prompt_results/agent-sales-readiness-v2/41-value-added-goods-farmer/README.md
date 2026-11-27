# The value added goods farmer — agentic readiness audit (v2)

Re-audit under one narrow lens: finished cheese/butter/canned/cured goods have published prices and spoilage rejection. Dairy component pricing and general food-safety upkeep are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs ([[lat.md/marketing-channels#Marketing channels]], [[lat.md/crops#Crops and soil]], [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]], [[lat.md/catalog-domains]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]]) plus root `README.md`; plans/deferred/tests/cache docs excluded.
- Symbols opened in current source: `PROCESSING_LINES`/`finishedGoodPriceCentsPerKg`/`gradedLotSaleGate`/`advanceProcessingNight` (`src/farmbench/engine/value-added-processing.ts:44,195,332,824`), `sellFinishedGoodLot`/`sell_product` (`src/farmbench/tools/registry/markets.ts:111,654`), `EXPIRED_PRODUCT` (`src/farmbench/tools/tool-codes.ts:236`), Night caller (`src/farmbench/engine/labor-system.ts:691`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Partially ready.** Published prices, inventory consumption, caller-price rejection and real spoilage blocking are wired into cash and ledger. Gaps: the prompt-named sale symbol is a private helper (public tool is `sell_product`), a graded spoiled lot is rejected with the wrong code, shelf-life headroom is not observable, and no seed-1 artifact exercises the tree.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots visible; days-to-expiry not surfaced. |
| 2. Lines | [stage-2-lines.md](stage-2-lines.md) | Published register is authoritative but provisional. |
| 3. Price helper | [stage-3-price-helper.md](stage-3-price-helper.md) | Live price sets settled cash. |
| 4. Sale tool | [stage-4-sale-tool.md](stage-4-sale-tool.md) | Reachable via `sell_product`, not by the cited name. |
| 5. Spoilage | [stage-5-spoilage.md](stage-5-spoilage.md) | Finished lots blocked; graded spoilage mislabelled. |
| 6. Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | Caller prices rejected. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Runtime cash comparison blocked. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No reference-year finished-good scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-07. |

## Cross-cutting facts

- Price chain: `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:195`) → `sellFinishedGoodLot` (`markets.ts:125`) → `sellSpotLot` (`:181`) → ledger cash.
- Spoilage chain: `advanceProcessingNight` (`value-added-processing.ts:824`, called at `labor-system.ts:691`) sets `batch.spoiled`; the sale helper rejects before posting (`markets.ts:144-148`).

