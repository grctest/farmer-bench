# Used-equipment-sale farmer — agentic readiness audit (v2)

**Lens.** Resale value scaled by condition with gain/loss posting and work-order binding. Excludes auction mechanics and repair-physics depth except where they change resale.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Ready (source-verified).** The suspected advisory seam is closed: condition helpers feed a canonical sale quote, `machine.resaleValueCents` is a live state field recomputed on condition writes and summed into NAV, `MACHINE_IN_USE` blocks bound machines, and the sale posts cash, equipment removal and an explicit gain/loss. No caller price is accepted.

## Grounding

Non-test docs: root `README.md`, `lat.md/machinery-labor.md#Machinery wear`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity-evidence.md`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/tool-plumbing.md#Machinery and operations tools`, `lat.md/simulation.md#Phase clock`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Quote and book value observable with `sell_machine`. |
| 2. Condition scaling | [stage-2-condition-scaling.md](stage-2-condition-scaling.md) | Condition helpers feed settlement quote. |
| 3. Book value | [stage-3-book-value.md](stage-3-book-value.md) | Live state field, debited in NAV bucket. |
| 4. Work-order binding | [stage-4-work-order-binding.md](stage-4-work-order-binding.md) | `MACHINE_IN_USE` is a real block. |
| 5. Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) | `sell_machine` routed; `sellMachine` is helper, not tool. |
| 6. Gain/loss posting | [stage-6-gain-loss-posting.md](stage-6-gain-loss-posting.md) | Gain and loss posted explicitly. |
| 7. NAV reflection | [stage-7-nav-reflection.md](stage-7-nav-reflection.md) | Machine removed, remaining resale re-summed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Source-verified; no probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01..F-03 (low/info). |

## Cross-cutting source facts

- `sell_machine` tool: `src/farmbench/tools/registry/machinery.ts:1493`, spread via `machineryToolEntries` (`:690,1627`) into `src/farmbench/tools/registry.ts:181`.
- `sellMachine` is an engine helper at `src/farmbench/engine/equipment-acquisition.ts:83`, called by the tool at `registry/machinery.ts:1601` with `cashAlreadyPosted:true`.
- `resaleValueAtCondition`/`fullConditionValueCents` at `src/farmbench/engine/machinery.ts:400,395`; `machineSaleQuoteCents` at `:1511`; `auctionSettlement` at `:1711`.
- `MACHINE_IN_USE` at `registry/machinery.ts:1534-1539`, `:1365-1370`, `machinery-auction.ts:50-52,157-163`; code listed in `src/farmbench/tools/tool-codes.ts:329`.
