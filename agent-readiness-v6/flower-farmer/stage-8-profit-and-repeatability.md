# Stage 8 — Profit and repeatability (flower farmer)

**Stage verdict:** Not verifiable. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified** for mechanics; **committed-artifact** for the baseline.

**Scope:** reconcile seed/plugs, hand labor, cooling, spoilage, and bunch revenue into cash, inventory, and NAV; repeat a second planting-to-sale cycle and cross a year boundary, keeping technical support separate from economic viability.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | full tool surface via `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower tool in registry. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–7 handlers | source-verified | No flower loop reached. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/postharvest.ts:480-489` | source-verified | Costs post cash generically. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Invariants on every tick/persisted read. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | Dual-basis NAV; no flower asset/liability bucket. |
| Reference | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Seed 1 −2,103,118; seed 2 −2,968,792; seed 3 +431,722 cents (whole-farm driver, not flower). |

## Positive path

The settlement and repeatability machinery is real for supported enterprises: `postLedgerEntry:141` posts balanced entries, `detailedNavSync:78` and `scoreFarmRun:968` carry dual-basis NAV with structures inventoried, `runNightDomainPasses:678` advances night domains including owner-only farms, and invariants re-run on each tick and persisted read (`assertStateInvariants:102`). A second cycle works for a catalog crop.

## Negative / guard path

No flower cycle exists to repeat, so a flower-specific cash/NAV reconciliation and a flower year-boundary crossing are impossible in current source. There is no flower asset or liability bucket in `computeDetailedNav:1484`, no flower crop id in `CROP_IDS:43`, no florist channel in `markets.json:3-115`, and no fixed-seed flower run was executed. The committed baseline (committed-artifact) is a scripted whole-farm driver and is unprofitable on seed 1; it cannot prove persona profitability. Per the prompt, source-derived impossibility does not establish runtime success, and neither generic reference profitability nor one seed establishes flower profitability.

## Findings

- **FF-01…FF-06:** core-loop blockers, see [findings-and-fixes.md](findings-and-fixes.md). No stage-specific economic finding beyond FF-09 (no flower-pure profitable reference).
