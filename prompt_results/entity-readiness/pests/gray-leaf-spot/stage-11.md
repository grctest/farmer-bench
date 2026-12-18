# Stage 11 — Profit, invariants and repeatability

**Result: not verifiable (source-only).** Evidence class: **source-verified** for
mechanics; **committed-artifact** only where the published reference artifact is
quoted; no **runtime-probed** evidence.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `scoreFarmRun`, `computeNav`, `assertStateInvariants`, `runTick`, `upsertHarvestSummary` all exported. | source-verified | yes |
| Reachable | 365-day season with corn/corn_early stand and GLS pressure is a canonical scenario; no hidden gate. | source-verified | yes |
| Executed | `runTick` runs 16 systems in canonical order and validates invariants each tick (`tick.ts:83-119`); harvest summary committed at completion. | source-verified | yes |
| Effective | 3,000¢/acre charge (`agronomy.ts:809-839`), 0.65 efficacy and 0.18 max loss (`crop-completion-harvest.ts:1209-1212`), resistance persistence (`fieldMoaResistance`) are state-derivable. | source-verified | yes |
| Observable/recoverable | NAV breakdown, harvest summaries and resistance history are published (`scoring.md`, `observe-alerts.ts:2555,4010`). | source-verified | yes |
| Settled/durable | `assertStateInvariants` on Night close; `assertHarvestSummaryState` reconciles net; year-boundary streak reset in `fieldMoaResistance`. | source-verified | yes |
| Repeatable/economical | Deterministic seed/hash draws; replay-stable. **No fixed-seed 365-day GLS run executed** and no GLS careful-vs-control lens in the committed artifact. | source-verified mechanics / committed-artifact gap | **not verifiable** |

## Complete trace

- **Public tool / action / schema:** full season loop via `plant_field`,
  `scout_field`, `spray_field`, `harvest_field` work orders, sale tools and
  clock tools; all in the provider-visible registry with generated schemas.
- **Registration / availability predicate:** central `TOOL_REGISTRY` /
  `availableToolsForState`; phase lock, capacity, inventory, cash and certification
  gates as documented in `tools.md`/`tool-domains.md`.
- **Handler / engine mutation:** charge 3,000¢/acre from the profile at spray
  completion; loss applied to lot value/grade at harvest; resistance rebuilt from
  persisted work orders; no caller-supplied economics enters these postings.
- **Scheduler / Night caller:** `createAgronomySystem` → scheduler work-order
  completion → `applyHarvestCompletion` → `upsertHarvestSummary`;
  `runTick` → `assertSummaryInvariants` + `assertStateInvariants`.
- **Persisted state / invariants:** `stand.infectionPressure`,
  `stand.cumulativeQuality`, `workOrder.effectData`, lot `valueCents`/`grade`,
  `harvestSummaries`, field resistance from work orders; all bounded.
- **Observation / alert:** NAV breakdown, harvest summary readout
  (`harvest-logistics.ts#manage_harvest status`), pest/resistance panels.
- **Ledger / NAV settlement:** `scoreFarmRun` computes both holding and forced
  liquidation marks; `terminalSettlementPosting` only on the forced basis
  (`season/attempt.ts`); GLS loss reaches NAV through the graded lot's
  `valueCents` and the standing crop mark, never through a separate phantom bucket.
- **Exact source symbols:** `src/farmbench/engine/tick.ts#runTick`,
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
  `src/farmbench/engine/scoring.ts#scoreFarmRun`,
  `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`,
  `src/farmbench/engine/agronomy.ts#fieldMoaResistance`.
- **Evidence class:** source-verified mechanics; no runtime probe.

## Economics reconciliation (source-derived, not measured)

For one acre of corn at full susceptible-stage pressure: untreated loss share
= 0.18 × pressure → lot value factor down to 0.82 and grade `US No. 2` when the
factor < 0.92. A timely fungicide reduces persisted `infectionPressure` to 0.3×
and costs 3,000¢/acre; the preventable band is priced by
`pestSettlementEconomics`. Resistance from repeated same-mode passes drags
post-spray quality toward the untreated floor. This is a **mechanism ledger**,
not a profitability result: no fixed-seed season was run, and the committed
lens counterfactual artifact (`docs/reference/scripted-year-baseline.json`,
committed-artifact) contains no gray-leaf-spot fungicide-treated vs untreated
lane. Source-derived arithmetic can prove the 3,000¢ charge and 18 % cap are
wired; it cannot prove a positive net benefit on seed 1. GLS-07 (Low) records
the missing lane in [findings-and-fixes.md](findings-and-fixes.md).
