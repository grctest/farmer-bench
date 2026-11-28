# breeding and genetics farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Genetics reads, state-derived mating recommendations, breeding windows, sync/timed-AI/embryo transfer, culling gates and a bounded genetics ledger are source-supported. Gaps are a missing NAV/counterfactual lane and timed-AI alerts without a named enabling tool.

Economic viability: Not verifiable from source alone. A partial cull/auction value adjustment exists, but `scoreFarmRun` reads no EPD/inbreeding field and no fixed-seed genetics lane is committed. Multi-year gain cannot be asserted inside 365 days.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Selection-index matings under an inbreeding ceiling, timed breeding windows, assisted reproduction and value-based culling. Out of scope: ration formulation, grazing, housing and price strategy (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Mate selection | Fully functional by source | [stage-2-mate-selection.md](stage-2-mate-selection.md) |
| 3 | Breeding windows | Fully functional by source | [stage-3-breeding-windows.md](stage-3-breeding-windows.md) |
| 4 | Assisted reproduction | Partially functional | [stage-4-assisted-reproduction.md](stage-4-assisted-reproduction.md) |
| 5 | Culling | Fully functional by source | [stage-5-culling.md](stage-5-culling.md) |
| 6 | Ledger bounds | Fully functional by source | [stage-6-ledger-bounds.md](stage-6-ledger-bounds.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **BG-14 (High, design):** no dedicated genetics NAV bucket or counterfactual lane; `scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) reads no EPD/inbreeding field, though a partial sale-value path exists via `geneticsBookValueAdjustment`.
2. **BG-16 (Low):** `advancedReproductionAlerts` (`src/farmbench/engine/advanced-reproduction.ts:431-466`) emits timed-AI due/overdue events without an `enablingTool`.

## Now-fixed / re-verified items

- **BG-17 — RESOLVED (re-verified, source-verified).** `sellLivestock` is present at `src/farmbench/tools/livestock/registry-livestock.ts:2151` and mapped as `sell` at `:2502`; the stale 'absent symbol' claim is false. It is a private handler, not a separate exported public registration, so the correct public surface remains `manageLivestock`/`sellLivestockProduct` (`registry-livestock-sales.ts:356`).
- **BG-07 — FIXED (re-verified, source-verified).** `donorGeneticsStamp` (`advanced-reproduction.ts:289`) stamps donor EPDs/inbreeding on embryo-transfer pregnancies and is called at `:358`.
- **BG-15 — FIXED (re-verified, source-verified).** `ledgerBreedingCandidates` (`livestock-genetics.ts:553`) is hypothetical-only; caller candidate overrides never mutate breeding state.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
