# Gate 1 - Triggerable and reachable

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `manage_bees` (establish, feed, water, treat, requeen, split, reposition,
  grade, extraction, storage, forage, standing, plan_move, stand_upkeep, sell_hive,
  dispose_colony), `get_apiary_quality`, `get_bee_treatment_guard`, apiary contract tools,
  `harvestApiaryHoney`.
- **Availability**: apiary tools appear once an apiary/colony exists
  (`src/farmbench/tools/registry.ts#availableToolsForState`).
- **Handler**: `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`;
  `.../registry-apiary-contracts.ts#manageApiaryContracts`;
  `.../registry-apiary-harvest.ts#harvestApiaryHoney`.
- **Engine**: `src/farmbench/engine/bees.ts#createApiarySystem`, `#updateColony`;
  `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
  `src/farmbench/engine/apiary-gates.ts#splitGate`, `#contractBloomSpray`.
- **Night caller**: apiary settlement inside the Night pass (createApiarySystem).
- **Persisted**: colony population/health/mite/syrup/queen/taint/grade, contracts, honey lots,
  high-water ids, buyer standing.
- **Observation**: `get_apiary_quality`, `apiaryAlerts`, sale gates.
- **Recovery**: feed, treat, requeen, split, reposition, clean storage, harvest after withdrawal.
- **Buyer/disposal gate**: honey buyer channel; hive sale/disposal.
- **Ledger/NAV**: `postLedgerEntry`, `computeNav`.

Result: **PASS**.
