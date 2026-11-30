# Stage 6 — Settlement

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `crop-completion.ts#applyCropWorkOrderCompletion`; all sale outlets | live | source-verified |
| Reachable | lot/machine/operator gates | state-derived | source-verified |
| Executed | `harvest.ts#harvestToInventory` | one lot | source-verified |
| Effective | loss-adjusted yield, grade, cracked-grain report, fuel/wear/repair ledger | once | source-verified |
| Observable | report + observation | visible | source-verified |
| Settled | `combineLossApplied` guard; ledger/NAV | source-verified |
| Repeatable | `assertStateInvariants` | source-verified |

## Complete trace

`combineLossFromSettings` prices loss at completion; `harvestToInventory` sets `combineLossApplied` so the machinery Night pass (`machinery-system.ts:1277`) skips already-priced lots. `combineRotorLossPct`/`crackedGrainDockPct` are the secondary calculators guarded by the flag (V32-02). Cracked grain and header/rock effects reach the saleable lot and cash. No new finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`. Historical stage analysis above is retained; no runtime probe was run.
