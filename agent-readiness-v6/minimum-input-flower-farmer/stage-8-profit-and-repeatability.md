# Stage 8 — Profit and repeatability (minimum-input flower farmer)

**Stage verdict:** Not verifiable. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; **committed-artifact** note.

**Scope:** reconcile cheap seed, saved input spend, hand labor, spoilage, and lower grade/price into cash and NAV; repeat a second low-input cycle, test guard paths, and keep technical support separate from economic viability.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower tool registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–7 | source-verified | No flower loop reached. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Generic costs post cash. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | — |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | No flower/lean NAV bucket. |
| Reference | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Whole-farm driver loses money on seed 1 (−2,103,118 cents). |

## Positive path

Saved input spend genuinely posts as avoided cash (`postLedgerEntry:141` charges only booked orders), night spoilage and invariants run on every tick (`runNightDomainPasses:678`, `assertStateInvariants:102`), and `scoreFarmRun:968` reports dual-basis NAV. A second low-input cycle of a catalog crop is possible.

## Negative / guard path

No flower cycle exists to repeat, so the min/max cash/NAV reconciliation and the seed-1 low-vs-high comparison are impossible in current source. There is no flower asset/liability bucket in `computeDetailedNav:1484`, no low-input preset in any table, and no executed run. The committed whole-farm baseline is unprofitable on seed 1 and is not a flower comparator; it does not demonstrate min/max viability.

## Findings

- **MF-01…MF-05:** core blockers, see [findings-and-fixes.md](findings-and-fixes.md).
- **MF-08 (High):** no paired low/high flower profitability reference.
