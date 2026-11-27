# The processing custom slaughter farmer — agentic readiness audit (v2)

Re-audit under one narrow lens: dressing yields, welfare multipliers, slots and fourteen-day receivables, with the advertised acceptance helper suspected unwired. Auction and dairy are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs ([[lat.md/marketing-channels#Marketing channels]], [[lat.md/livestock#Livestock and apiary]], [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]], [[lat.md/finance-night#Night finance internals#Lending and covenants]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]]) plus root `README.md`; plans/deferred/tests/cache docs excluded.
- Symbols opened in current source: `send_to_processing`/`get_processor_queue` (`src/farmbench/tools/registry/markets.ts:1057,1506`), `processorDeliveryAcceptance`/`processorDeliverySlots` (`src/farmbench/engine/livestock-processing.ts:738,601`), `settleDueProcessing` (`src/farmbench/engine/market-system.ts:862`), `manageLivestockDepth`/`manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:163,79`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Mostly ready.** The suspected dead seam is not dead: `processorDeliveryAcceptance` has live callers, slots bind, welfare changes the receivable and the Night sweep converts it to cash. Gaps are observability of the booked queue, hard-coded dressing shares, a dead near-namesake helper, and no reference-year scenario.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Slots/capacity visible; booked receivables not. |
| 2. Send tool | [stage-2-send-tool.md](stage-2-send-tool.md) | Herd and receivable really mutate. |
| 3. Acceptance helper | [stage-3-acceptance-helper.md](stage-3-acceptance-helper.md) | Cited helper is live; duplicate is dead. |
| 4. Slots | [stage-4-slots.md](stage-4-slots.md) | Real daily cap with NO_DELIVERY_SLOT. |
| 5. Queue | [stage-5-queue.md](stage-5-queue.md) | Capacity usage observable, queue depth not. |
| 6. Yield and welfare | [stage-6-yield-and-welfare.md](stage-6-yield-and-welfare.md) | Dressed value real; yields hard-coded. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | Fourteen-day receivable becomes cash. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No reference-year processing scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-05. |

## Cross-cutting facts

- Receivable chain: `send_to_processing` (`markets.ts:1364-1398`) → `settleDueProcessing` (`market-system.ts:862`, called at `:324`) → `cash`/`receivables` ledger legs.
- Acceptance chain: `processorDeliverySlots` (`livestock-processing.ts:601`) + `processorDeliveryAcceptance` (`:738`) + `processorTransportSettlement` (`:834`) → `welfareAdjustedPayoutCents` (`markets.ts:1339-1346`).

