# Input bulk-buyer farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/65-input-bulk-buyer-farmer.md`. Re-derived source-first from the current `src/farmbench` tree on 2026-12-29. No earlier `agent-readiness*/`, `code-quality*/` or sales/environmental report was used to establish current status; prior reports were used only for finding-ID leads and probe suggestions. Remediation and regression verification were completed on 2026-12-31.

## Recorded run parameters (for any future replay)

| Parameter | Value |
|---|---|
| Seed (chosen, **not executed**) | `--seed 1` |
| Ruleset | `standard` (resolved by `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | Default starting farm from `src/farmbench/engine/scenario.ts#buildStartingState` (one starting lease, 10,000,000 cents cash, difficulty `standard`, observability `full`) |
| Horizon | 365 days / 1,460 ticks, 4 phases per day (`M/A/E/N`) |
| Evidence classes | `source-verified` for current claims; `committed-artifact` where an existing dated artifact is cited. **No `runtime-probed` claim** — no fixed-seed dispatcher probe was authorized or run. |

## Verdict

**Fully functional (technical support); economic viability not runtime-probed.**

- **Technical support:** all exposure, reachability, execution, settlement, observation, recovery and durability gates for the bulk procurement surface are implemented and regression-verified. The twelve open audit findings (IB-F01–IB-F12) are resolved, with tests in `tests/unit/agent-readiness-v6-input-bulk-buyer-farmer.test.ts`.
- **Economic viability:** **not established by a live 365-day run**. No fixed-seed full-season dispatcher probe was executed. The committed reference artifact remains dated evidence only; the corrected engine permits a genuine fuel buy-low path, removes the neutral-standing shortfill, and exposes prepaid in-transit exposure, but source and regression tests do not prove season profitability.
- **Repeatability:** unique `PO-…`/`L-…` ids, one-time delivery, prepaid clearing, persisted category stock depletion/recharge and the yard-tank invariant now make repeated purchase and delivery cycles consistent.

## Current stage verdicts (post-remediation)

| Section-3 stage | Verdict | Current finding status |
|---|---|---|
| 1. Orientation | **Fully functional** | IB-F06 implemented; quotes, stock, shifts and pending inputs are visible |
| 2. Macro pricing | **Fully functional** | IB-F04 (energy promise removed) and IB-F11 (diesel delivered/pump readout) implemented |
| 3. Bulk fuel | **Fully functional** | IB-F01, IB-F02, IB-F03, IB-F08, IB-F09 implemented and verified |
| 4. Bulk inputs | **Fully functional** | IB-F07, IB-F12, IB-F01, IB-F03 implemented and verified |
| 5. Shocks | **Fully functional (source-verified)** | Transport/bridge ETA delay now reaches input and fuel deliveries; carry remains shock-gated by design |
| 6. Cash interplay | **Fully functional** | IB-F05 implemented; prepaid in-transit is separate from payable totals |
| 7. Profit | **Not runtime-probed** | No 365-day run; technical paths are covered by regression tests |

## Pre-remediation snapshot (2026-12-29 audit)

The following is the original audit state, preserved for evidence; it does not describe the current tree.

**Original verdict: Partially functional.**

- **Technical support:** the bulk-purchase surface is exposed, reachable, validated, and wired to real engine mutations, ledger, NAV, and invariant paths for the normal fertilizer/chemical loop. Three High defects break parts of the fuel path and the "buy low" edge: delivered diesel from `order_input` is ungraded and cannot be burned (IB-F01), `fuelDeliveryCostCents` floors the delivered quote at 120 c/L so a macro dip can never lower yard diesel (IB-F02), and `order_input` accepts diesel while bypassing the 2,000 L yard cap and 15 c/L delivery fee (IB-F03).
- **Economic viability:** **not established**. No runtime probe was run. Source-derived arithmetic shows a buy-low edge exists only on the commodity leg of fertilizer/chemical quotes (energy leg is dead, IB-F04); the fuel leg is clipped at its base price. The committed 365-day reference artifact (`docs/reference/scripted-year-baseline.json`, seeds 1–3) records no harvested crop lots and negative profit for all three seeds, so it does not demonstrate a profitable bulk-buying season.
- **Repeatability:** the second purchase/delivery cycle is structurally sound (unique `PO-…`/`L-…` ids, one-time delivery, prepaid clearing); however the neutral-standing 10% shortfill (IB-F07) and the absence of a yard-tank invariant (IB-F08) make repeated cycles harder to reason about.

**Original stage verdicts**

| Section-3 stage | Verdict | Blocking findings |
|---|---|---|
| 1. Orientation | **Partially functional** | IB-F06 (`pendingInputs` never counts `input_delivery`) |
| 2. Macro pricing | **Partially functional** | IB-F04 (energy beta dead), IB-F11 (diesel quote omits delivery fee) |
| 3. Bulk fuel | **Partially functional** | IB-F01, IB-F02, IB-F03, IB-F08, IB-F09 |
| 4. Bulk inputs | **Partially functional** | IB-F07, IB-F12, resulting ungraded diesel lot (IB-F01) |
| 5. Shocks | **Partially functional** | no ETA shift for input deliveries on transport/bridge shocks; inventory carry is shock-gated only |
| 6. Cash interplay | **Partially functional** | IB-F05 (prepaid in-transit absent from payable wall) |
| 7. Profit | **Not verifiable** | no runtime probe; committed artifact is loss-making |

## Report contents

| File | Contents |
|---|---|
| [01-orientation.md](01-orientation.md) | `get_input_market`, `get_observation`, fuel/machinery reads |
| [02-macro-pricing.md](02-macro-pricing.md) | Catalog base, index coupling, supplier tiers, shocks, one honest quote |
| [03-bulk-fuel.md](03-bulk-fuel.md) | `refuel`, yard tank, bulk tiers, reserve floor, delivery |
| [04-bulk-inputs.md](04-bulk-inputs.md) | `order_input`, quantity aliases, discounts, caps, partial fills, prepaid settlement |
| [05-shocks.md](05-shocks.md) | Price shock, strike, rationing, revised ETA, bridging, duplicate delivery |
| [06-cash-interplay.md](06-cash-interplay.md) | Prepaid inputs, payable wall, operating-line interest, inventory carry |
| [07-profit.md](07-profit.md) | Bulk vs JIT vs shocked vs overbought pathways |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact symbol fixes and paired regression scenarios |
| [verification.md](verification.md) | Anchor checks, evidence classes, what was and was not verified |

## Resolved items confirmed (not re-reported)

| Prior ID | Resolution confirmed in current source |
|---|---|
| IB-01 | `src/farmbench/engine/systems.ts#catalogSystemOptions` sets `shocksEnabled = true` and wires `createSupplyShockSystem` into every standard run. |
| IB-02 | `src/farmbench/engine/finance-system.ts#inventoryCarryChargeNight` is called inside `createFinanceSystem`, posting a bounded nightly `storage` debit under an active supply shock. |
| IB-03 | `catalog/data/products/manifest.json` publishes bulk-discount tiers for both `chemical_dealer` and `fuel_terminal`. |

## Method

1. Read every non-test Markdown directly under `lat.md/` (excluding `tests/`, `.cache/`), plus root `README.md` and `CHANGELOG.md`; used `tool-catalog.md`, `tool-plumbing.md`, and `tools.md` as the current implementation map.
2. Walked `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys` / `validateToolArgs` → `invokeTool` / `invokeToolCore` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants for every stage.
3. Evaluated published constants arithmetically (e.g. bulk tiers, 90% neutral fill, 120 c/L fuel floor) as `source-verified` arithmetic only.
4. No `bun test`, no full check chain, no live model provider, no dispatcher probe. No source, test, catalog, config, or `lat.md/` file was modified.
