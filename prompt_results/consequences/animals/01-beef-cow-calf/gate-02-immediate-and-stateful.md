# Gate 2 - Immediate and stateful

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Tool/action**: `manage_livestock action=feed|water`; omitted chores leave the reserve untouched.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` computes
  sufficiency, then `src/farmbench/engine/livestock-reserves.ts#conditionDrift` returns a changed
  `conditionScore` and `healthDelta`; `#hungerTierForShare`/`#thirstTierForShare` publish
  `hungry/starving` and `thirsty/parched`.
- **Night caller**: same tick on Night; `settleMortality` folds integer head loss.
- **Persisted state**: `conditionScore`, `healthPct`, `mortalityDebt`, reserve quantities,
  `conditionScoreHistory`.
- **Observation/alert**: `reserveAlerts` (low feed cover, frozen water, falling condition);
  `careStatus` reasons `feed`, `water`, `feed_reserve_empty`, `water_reserve_empty`.
- **Recovery**: feed/water tools; paid thaw/heat for frozen troughs.
- **Buyer/disposal gate**: not yet reached at first effect.
- **Ledger/NAV**: condition/health feed into herd value and later cull value; no cash posting at
  this step.

Witness: `conditionDrift` starts at `+0.02` and subtracts `0.35` for water shortfall and `0.25`
for feed shortfall, clamped to condition 1..5 - a first persisted effect, not an instantaneous
arbitrary reset.

Result: **PASS**.
