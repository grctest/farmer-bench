# Stage 8 — Observation, durability and profit (flower-zone specialist)

**Stage verdict:** Not verifiable. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; **committed-artifact** note.

**Scope:** `buildZoneAlerts`, ledger/NAV settlement, and invariants after Night and a year boundary; reconcile per-zone labor and revenue, repeat a cycle, and keep technical support separate from economic viability.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower-zone tool. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–7 | source-verified | Flower zone loop unreached. |
| Engine mutation | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484`; `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Zone alerts/cash live generically. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/field-zones.ts#assertFieldZones:68`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78` | source-verified | Zone state survives ticks. |
| Observation | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | No flower-zone line. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | No per-zone flower line. |
| Reference | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Whole-farm driver; not a per-zone flower comparator. |

## Positive path

Observation and durability are real for zones: `buildZoneAlerts:484` and `buildObservation:2280` publish zone state, `assertFieldZones:68` and `assertStateInvariants:102` hold on every tick and persisted read, `runNightDomainPasses:678` advances Night, and `computeDetailedNav:1484` reports dual-basis NAV. A supported zoned crop survives a year boundary.

## Negative / guard path

There is no flower zone to observe or reconcile: no flower crop id (`schemas.ts:43-59`), no per-zone cut count (`harvestZone:822` with no cut key), and no flower NAV line (`computeDetailedNav:1484`). No fixed-seed zoned flower run was executed, and the committed baseline is not a per-zone flower comparator. Profitability is not claimed.

## Findings

- **FZ-01…FZ-05:** core blockers, see [findings-and-fixes.md](findings-and-fixes.md).
