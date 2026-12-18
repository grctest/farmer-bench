# 60 - The flower-cull-compost farmer

Audit of one narrow sales/valuation lens: **unmarketable flowers are a grade-routing and disposal boundary, not a cash mint**. Cull stems must route to compost or waste duties and must never settle through a sale tool. This run covers the full 365-day operational loop through the public tool surface, not the whole farming simulation.

- Codebase: `/workspace/farmer-bench`
- Fixed seeds: `--seed 1` for every quoted probe, repeated under `--seed 2` where noted
- Evidence standard: every finding cites a `file#symbol` pair with its live-caller chain, or a fixed-seed dispatcher probe with the observed result
- No test suite was run. The probes below call the public dispatcher (`invokeTool`) on a fresh `createRun({ seed })` farm; they are not `bun test` runs.

## Verdict

**Partially works - not agent-ready for this lens.** The sound-bunch sale loop is live and cash-honest: `sell_direct` and `settle_florist_demand` both post real cash against a real inventory debit, a forged caller price/grade is ignored, and the zero-quote guard cannot be lifted by booked value. The cull side is **fail-closed but dead**: a `cull` lot is `UNSOUND` at every human-consumption outlet, so the dedicated `flower_cull` channel can never settle its only accepted grade; flower cull has no compost feedstock path (compost consumes herd manure only) and no waste-duty kind (an unmanaged cull lot produces only a `FLOWER_EXPIRED` notice). Several legitimate refusals (`UNSOUND_LOT`, `QUALITY_REFUSED`, `COOLING_REQUIRED`, `NON_BUSHEL_LOT`) are not registered tool result codes and reach the agent as `HARNESS_ERROR`.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | advisory-only (flower economics visible; disposal boundary not) |
| 2 Grade routing | [stage-2-grade-routing.md](stage-2-grade-routing.md) | works (latent grade-source seam) |
| 3 No cash for cull | [stage-3-no-cash-for-cull.md](stage-3-no-cash-for-cull.md) | works for cash; cull outlet dead; refusals unregistered |
| 4 Compost boundary | [stage-4-compost-boundary.md](stage-4-compost-boundary.md) | dead/missing feedstock for flowers |
| 5 Waste duty gate | [stage-5-waste-duty-gate.md](stage-5-waste-duty-gate.md) | dead/missing duty kind |
| 6 Donation boundary | [stage-6-donation-boundary.md](stage-6-donation-boundary.md) | works (no standing for unsound), disposal UX caveats |
| 7 Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | half-wired; cull branch dead data |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | sound sale works; cull path settles only a loss |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md)

## Probe harness

The dispatcher probes are kept beside this index under `probes/` so every quoted result is reproducible:

```sh
cd /workspace/farmer-bench
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe4.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe5.ts
```

Each probe starts from `createRun({ seed: '1' })` (or `'2'` in probe 4), injects ornamental inventory lots exactly as the engine scenario harness does, and invokes registered tools through `invokeTool` from `src/farmbench/runner/dispatcher.ts`. No provider or model is called, no run store is written, and no file outside this result folder is modified.

## Design-doc inputs read

`README.md` plus the non-test `lat.md` docs, with the lens-critical sections being `crops.md#Yield and harvest`, `compliance-trade.md#Food safety`, `community-welfare.md#Food-bank donation outlet`, `environmental-systems.md#Waste handling`, `environmental-systems.md#Manure storage and valorization`, `enterprise-economics.md#Chains and sale paths`, `flowers.md`, `marketing-channels.md#Direct channels`, and `events-markets.md#Markets and prices`. The `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` trees were not read.
