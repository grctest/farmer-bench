# Stage 1 — Orientation (processing/auction farmer)

**Stage verdict: Fully functional.** Sale-ready head, withdrawal/quarantine/standstill clocks, remaining processor capacity, transport welfare and weight-class timing are visible.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Observation/projected slots, fee previews, gate clocks | `buildObservation:2702`, `observe-views.ts` | source-verified | pass |
| Herd status / processor queue / movements | `get_herd_status` (`foundation.ts:1021`), `get_processor_queue` (`markets.ts`), `get_livestock_movements` | source-verified | pass |
| Weight advice read | `marketRhythmToolEntries:20`, `weightClassAdvice:155` | source-verified | pass |

## Complete trace

- **Public tools:** `get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements`, `manage_markets action=weight`.
- **Registration / availability:** `marketsToolEntries:223`, `marketRhythmToolEntries:20`, `foundationToolEntries:1021`; `availableToolsForState:715`.
- **Handler → engine:** read handlers; gate clocks from `livestockSaleGate`.
- **Scheduler / Night caller:** Night market rhythm `advanceMarketRhythmNight:83`.
- **Persisted state / invariants:** slot calendars, notice clocks; `assertStateInvariants:115`.
- **Observation / alert:** enabling tools named.
- **Ledger / NAV:** read-only.
- **Repeatability:** safe.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`. Historical stage analysis above is retained; no runtime probe was run.
