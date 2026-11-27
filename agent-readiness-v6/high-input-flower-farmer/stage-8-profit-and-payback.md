# Stage 8 — Profit and payback (high-input premium flower farmer)

**Stage verdict:** Not verifiable. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; **committed-artifact** note.

**Scope:** reconcile transplants, structure capital, nightly energy, irrigation, pollination, labor, cooling, and spoilage against premium bunch revenue; repeat a second protected cycle and year boundary; do not claim payback without evidence.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower tool registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–7 | source-verified | No flower loop reached. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight:289`; `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight:313` | source-verified | Capital/energy post cash generically. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78`; `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState:1006` | source-verified | Protected state survives ticks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | No flower/pollination NAV bucket. |
| Reference | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Whole-farm driver; seed 3 +431,722, seeds 1–2 negative; not protected-flower payback. |

## Positive path

Cost/NAV machinery is real: `postLedgerEntry:141` posts balanced capital/energy entries, `detailedNavSync:78` and `computeDetailedNav:1484` carry structures in both NAV bases, `advanceProtectedNight:289`/`advanceGreenhouseNight:313` charge nightly energy through the shared pass (`runNightDomainPasses:678`), and invariants hold across ticks (`assertStateInvariants:102`). A supported protected crop can be repeated.

## Negative / guard path

No premium flower cycle exists to reconcile, so payback cannot be measured. There is no flower asset/liability bucket in `computeDetailedNav:1484`, no flower pollination factor (`CROP_POLLINATION:509`), no flower grade (`POSTHARVEST_LINES:29`), and no florist revenue channel (`markets.json:3`). No fixed-seed protected-flower run was executed. The committed baseline (committed-artifact) is not a protected-flower payback reference and cannot prove profitability.

## Findings

- **HF-01…HF-06:** core blockers, see [findings-and-fixes.md](findings-and-fixes.md).
- **HF-08 (High):** no protected-flower payback reference; add a sanctioned driver with capital/energy/transplant costs disclosed.
