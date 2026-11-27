# Breeding and genetics farmer — agent readiness v6

## Overall verdict

**Partially functional.** Genetics orientation, ledger-derived mate selection, breeding windows, assisted reproduction, culling and bounded ledger paging are live through the public surface. Dated findings about donor-genotype loss and caller-fabricated candidate EPDs are closed in current source. Genetic value reaches auction/cull book value, but there is no dedicated genetics NAV bucket or persona counterfactual, so within-horizon genetic gain is not measured as such. Economic viability is **not verifiable**.

- Technical support: Partial — mating and reproduction loops are wired; discovery and score attribution are incomplete.
- Economic result: Not verifiable — no runtime probe and no genetics counterfactual lane.

## Scope

Herd geneticist selecting matings under an inbreeding ceiling, booking sync/timed AI and embryo transfer, and culling on value over 365 days. Out of scope: ration formulation, grazing, housing, price strategy (prompt section 5).

## Method and evidence

Read the prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Dated reports preserved finding IDs only. **No tests, check chain, CLI run, dispatcher probe or live provider was executed**; runtime behavior is **not re-probed**.

Recorded context (not probed): seed example `1`; ruleset `standard` (herd detail per run config); default opening scenario; horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none in this audit).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Mate selection | Fully functional (technical) | [stage-2-mate-selection.md](stage-2-mate-selection.md) |
| 3 Breeding windows | Fully functional (technical) | [stage-3-breeding-windows.md](stage-3-breeding-windows.md) |
| 4 Assisted reproduction | Partially functional | [stage-4-assisted-reproduction.md](stage-4-assisted-reproduction.md) |
| 5 Culling | Fully functional (technical) | [stage-5-culling.md](stage-5-culling.md) |
| 6 Ledger bounds | Fully functional (technical) | [stage-6-ledger-bounds.md](stage-6-ledger-bounds.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **BG-14 (High, design):** no dedicated genetics NAV bucket or counterfactual; `scoreFarmRun` reads no EPD/inbreeding field. Genetic premium does reach auction/cull book value through `geneticsBookValueAdjustment`, so this is a measurement/attribution gap, not a wholly dead seam.
- **BG-16 (Low):** `advancedReproductionAlerts` emits timed-AI due/overdue events with no `enablingTool`, so the next action is not named in the alert.
- **BG-17 (Low, stale citation):** prompt cites `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`; that symbol is absent — sales route through `manageLivestock` and `registry-livestock-sales.ts#sellLivestockProduct`.

## Closed since the dated prior report (source-verified)

- BG-07: `donorGeneticsStamp` resolves donor ledger genetics and stamps `donorGenetics`/`embryoDonorGenetics` on the transfer record (`src/farmbench/engine/advanced-reproduction.ts:288-366`).
- BG-15: `ledgerBreedingCandidates` separates caller overrides into `hypotheticalSires`/`hypotheticalDams`; only ledger records enter the recommendation set (`src/farmbench/engine/livestock-genetics.ts:553-607`).

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
