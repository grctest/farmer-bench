# Stage 3 — Settings (combine-settings farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

The five settings reach persisted effect data, rotor loss, cracked grain and downstream dockage through a live completion caller; exported schema parity is missing (V32-01).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `harvest_field` settings args | `field-work.ts:382-390`; `registry-work-order-harvest.ts:354-395` | source-verified |
| `combineLossFromSettings` | `harvest.ts:248`; `crop-completion.ts:1873` | source-verified |
| Rotor/cracked helpers | `machinery.ts#combineRotorLossPct:1374/#crackedGrainDockPct:1403` | source-verified |
| Double-count guard | `crop-completion.ts:2217`; `machinery-system.ts:1277` | source-verified |
| Schema gate | `tool-validation.ts#validateToolArgs` | source-verified |

## Complete trace

- **Public tool/action & schema:** settings described but no `inputSchema` on `harvest_field` (V32-01); handler bounds-checks concave/fan/ground speed.
- **Registration & availability:** `field-work.ts#fieldWorkToolEntries`, `phase:'*'`.
- **Handler:** `createHarvestWorkOrder` stores settings in effectData; `combineLossFromSettings` runs at completion (source-verified live caller).
- **Engine mutation:** loss-adjusted yield and cracked-grain dock persist on the lot.
- **Scheduler/Night caller:** Night `combineRotorLossPct`/`crackedGrainDockPct` skip flagged lots (V32-02 verified guard).
- **Persisted state/invariants:** `combineLossApplied:true` on lot; no double charge.
- **Observation/alert:** cracked-grain report in sale/observation.
- **Ledger/NAV settlement:** dockage reaches cash once.
- **Exact source symbols:** `harvest.ts#combineLossFromSettings`, `crop-completion.ts:1873`, `machinery.ts#combineRotorLossPct/#crackedGrainDockPct`.

**Finding:** V32-01 (Low) — add typed input schema. The live completion caller proves which calculator settlement consumes; no cosmetic-only behavior.
