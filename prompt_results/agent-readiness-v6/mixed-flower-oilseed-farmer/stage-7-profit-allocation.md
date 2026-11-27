# Stage 7 — Profit allocation (mixed flower + oilseed sunflower)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** reconcile seed, shared labor, grading/cooling, rotation effects, bunch revenue, and oilseed/lb revenue into cash, receivables, inventory, and NAV; verify each enterprise's contribution separately.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower tool. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–6 | source-verified | Sunflower half live; flower half absent. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/postharvest.ts:480-489` | source-verified | Costs post cash generically. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78` | source-verified | One NAV; no enterprise split. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | Single dual-basis NAV. |

## Positive path

Cash, receivables, inventory and NAV settlement are real: `postLedgerEntry:141` posts balanced entries, `settleDueCollections:310` posts receivables, and `computeDetailedNav:1484` reports a single dual-basis NAV including inventory and structures. A pure sunflower enterprise's contribution can be read from the ledger.

## Negative / guard path

There is no flower contribution to allocate: no flower lot, channel, or grade exists (Stages 2–6), and `computeDetailedNav:1484` has no per-enterprise line, so the two contributions cannot be reported separately. No fixed-seed mixed run was executed, so the combined margin is unmeasured. The committed baseline (committed-artifact, `README.md:3`) is a whole-farm driver, not a two-enterprise allocation.

## Findings

- **MS-06 (High):** add enterprise-tagged NAV/ledger lines at `src/farmbench/engine/scoring.ts#computeDetailedNav:1484` and `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; see [findings-and-fixes.md](findings-and-fixes.md).
