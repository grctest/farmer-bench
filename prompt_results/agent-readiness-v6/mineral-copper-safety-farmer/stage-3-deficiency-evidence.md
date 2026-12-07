# Stage 3 - Deficiency evidence

Do `set_mineral_deficiencies` / `set_deficiencies` / `record_deficiencies` validate `deficiencyFlags`, and can caller-reported flags create or clear economic/health effects without state-backed diagnosis?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | action + aliases |
| Reachable | Pass | herd lookup |
| Executed | Pass | `deficienciesFollowup` |
| Effective | **Refuted caller authority** | caller flags ignored; state-derived flags written |
| Observable/recoverable | Pass | `source:'state-derived'`, `ignoredArgs` |
| Settled/durable | Pass | flags persist |
| Repeatable | Pass | idempotent-ish |

## Trace

- **Tool/schema:** `set_mineral_deficiencies` (accepts `deficiencyFlags`/`flags`/`deficiencies`).
- **Registration/availability:** `registry-livestock-followups.ts:1532`.
- **Handler:** `deficienciesFollowup` (`:822-864`).
- **Engine mutation:** `deriveMineralDeficiencies` -> `setMineralDeficiencies`.
- **Scheduler/Night caller:** flags feed the Night health penalty/reserve logic.
- **Persisted state/invariants:** `herd.minerals.deficiencyFlags`.
- **Observation/alert:** result `deficiencyFlags`, `source:'state-derived'`.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/livestock-nutrition.ts#setMineralDeficiencies` (`:241`), `#deriveMineralDeficiencies` (`:257`); `registry-livestock-followups.ts#deficienciesFollowup` (`:822`).
- **Evidence class:** source-verified.

## Assessment

Functional. The handler never applies caller labels: `flags = deriveMineralDeficiencies(herd)` and any supplied list is echoed as `ignoredArgs`. So caller-reported flags cannot create or clear economic/health effects. Note MN-03: the engine helper `setMineralDeficiencies` itself just dedupes/slices; it does not validate a published set, contrary to the implementation note's wording.
