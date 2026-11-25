# Aquaculture / fish-pond farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: all seven pond tools are registered and the canonical tick advances growth, but the build handler does not enforce the advertised owned-field requirement, the harvest rejection names an unregistered enabling tool, `sell_fish` ignores the requested lot, and harvest work orders are completed synchronously without scheduler capacity binding. Economic viability is not verifiable from source alone; the fish price is an engine constant rather than a catalog-backed provisional price, and no fixed-seed cycle was run.

## Scope

Build a pond, stock fingerlings, care through the growth window, book/complete harvest work, and sell fish at the published price; restock for a second bounded cycle. No other enterprise.

## Method and evidence

- Source-only audit of the current tree, grounded by non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and the full prompt; registry → validation → dispatch → handler → engine → canonical tick → observation → ledger/NAV → invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run.
- Evidence labels: **source-verified** and **committed-artifact** only; no **runtime-probed** claim.
- Parallel A1–A16 remediation may have changed source after this snapshot.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 4 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Build | Partially functional | [stage-2-build.md](stage-2-build.md) |
| 3 | Stocking and care | Fully supported by source | [stage-3-stocking-and-care.md](stage-3-stocking-and-care.md) |
| 4 | Growth window | Fully supported by source | [stage-4-growth-window.md](stage-4-growth-window.md) |
| 5 | Harvest | Partially functional | [stage-5-harvest.md](stage-5-harvest.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. **F14-01 (Medium)** — `src/farmbench/engine/animal-enterprises.ts#buildFishPond` does not check field tenure though the tool advertises an owned field.
2. **F14-02 (Medium)** — `harvestFishPond` returns `enablingTool: 'start_fish_harvest_work_order'`, which is not registered; the actual tool is `harvest_fish_pond`.
3. **F14-03 (Medium)** — harvest work orders are created and completed synchronously in the handler, bypassing scheduler capacity binding.
4. **F14-04 (Medium)** — `sell_fish` ignores the caller's `lotId` for lot consumption.
5. **F14-05 (Low)** — fish price is an engine constant, not catalog-backed.
6. **F14-06 (Low)** — the phase-`N` tool `advance_aquaculture_night` is unreachable in interactive play and duplicates the canonical system if invoked.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
