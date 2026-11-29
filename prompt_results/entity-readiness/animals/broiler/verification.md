# Verification — broiler (current-source re-audit, 2026-11-28)

Seed/ruleset/scenario/horizon: not pinned by a runtime run; no fixed-seed dispatcher probe authorized → runtime **not re-probed**. All conclusions **source-verified**; `bun test`, `lat check` and the full check chain were not run (prompt §2).

Method: `TOOL_REGISTRY` → provider-visible/schema surface → `availableToolsForState` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants; caller search for each named helper.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `broiler` catalog + 300–2,500 caps | source-verified | `animals.json:24-33`, `registry-livestock-sales.ts:1316,1333` | pass |
| Phase boundaries 21/42 | source-verified | `livestock-ration.ts:112-127` | pass; doc drift B-F3 |
| 7-day switch penalty | source-verified | `livestock-ration.ts:374,380`, `livestock-husbandry.ts:372` | pass |
| Heat intake / water factor | source-verified | `livestock-ration.ts:783-842`, `livestock-tick.ts:236` | pass; no hard gate B-F6 |
| 21-day hatchery seam | source-verified | `poultry.ts:23,212`, `manage_poultry`, Night drivers | pass |
| 63-day / 3.5 kg curve | source-verified | `livestock-growth.ts:51-62` | pass |
| Species chores, claim-once | source-verified | `species-husbandry.ts:101-115`, `:65` | pass; B-F4 remains |
| HPAI zone/indemnity | source-verified | `livestock-disease.ts:27,35-38`, `livestock-reportable.ts:229-240` | operator-only B-F2 |
| `live_sale_only` no daily revenue | source-verified | `animals.json:33`, `livestock-depth.ts:428-463`, `observe-alerts.ts:2166` | source-live, unproven B-F1 |
| Ledger/NAV/invariants | source-verified | `ledger.ts`, `scoring.ts#computeNav:757`, `invariants.ts` | pass (source) |

## What source cannot prove

Dispatcher reachability/idempotency, a `--seed 1` 365-day terminal run, no-daily-cash assertion, or batch profitability. Committed artifacts are **committed-artifact** only and were not used for current status.
