# Herd-work-day farmer — audit index (54)

- Prompt: `prompts/scenario-prompts/54-herd-work-day-farmer.md`
- Method: source-first trace `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine (herd-work) → Night (labor-system) → observation → ledger/NAV → invariants`. No bash/tests/lint/typecheck/lat check/scripts/providers. Runtime **not re-probed**.
- Evidence: **source-verified** / **committed-artifact** / **historical** (HW-01/02/04/05 prompt notes, re-verified) / runtime-probed: none. Seed-1/365-day persona narrated only.

## Verdicts (separate)

- **Overall: Partially functional.**
- **Technical support: Partially functional** — booked muster sessions, seeded weigh, FEC-derived drench with resistance/withdrawal, and fridge Night warming are all live with real callers; but booking is a paid record with no scheduler work order (HW-01 still open), vaccine efficacy after excursions never recovers (10 excursion nights ⇒ permanently 0, no fridge tool), weigh can complete against a sold herd and stamps adult default weights as "measured", and drench honours any invented product string free of inventory.
- **Economic viability: Not established** — session fees (1,500–3,000c) + possible chore-overtime vs weight/condition/mortality effects are source-plausible but unpriced end-to-end (drench product free, weigh default weights can move cull value without measurement); generic reference result (`README.md:3`) is a different driver and unprofitable on seeds 1–3 committed.

## Stage index

1. [1-orientation.md](1-orientation.md) — `manage_herd_work status`, `get_herd_status`, `get_welfare_report`, `track_condition`
2. [2-booking.md](2-booking.md) — `manage_herd_work schedule`
3. [3-weigh-sessions.md](3-weigh-sessions.md) — `action=weigh`
4. [4-drench-decisions.md](4-drench-decisions.md) — `action=drench`, derived FEC, resistance, withdrawal
5. [5-cold-chain.md](5-cold-chain.md) — `advanceHerdWorkNight`, `vaccineEfficacy`, power recovery
6. [6-condition-follow-through.md](6-condition-follow-through.md) — BCS/history/welfare/sale value
7. [7-profit.md](7-profit.md) — reconciliation and repeat cycles

Plus [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Top findings

- **Medium HW-01 (still open)** — `scheduleHerdWorkDay` posts the session fee immediately with **no** work order/scheduler activation path; completion is a later direct tool call gated by phase hours.
- **High HW-A** — Cold-chain efficacy is one-way: `vaccineEfficacy = max(0, 1 − 0.1×fridgeExcursions)` cumulative forever; no `manage_fridge`/new-stock reset exists. Restoring power stops new excursions but never restores efficacy. Fridge alert's enabling tool (`manage_herd_work`) cannot fix power.
- **Medium HW-C** — `runWeighSession` never checks the herd still exists (sold/depopulated herd ⇒ session completes, chore recorded, OK returned); unweighed herds get species **adult** default weights stamped as measured averages.
- **Medium HW-D** — Drench accepts any non-empty product string not in `TREATMENT_PRODUCT_RULES` (species gate only when a rule matches), consumes no inventory, withdrawal defaults 56 ticks.
- **Medium HW-02 (still open)** — Caller `skill`/`operatorSkill` is ignored for qualification but only echoed on the failure path, never on success (and `operatorSkill` isn't even listed in `ignoredArgs`).

## Prompt-note re-verification

- HW-04 `feedHazardLotNotice`→`feedHazardTrigger` with `uniqueNoticeId` from tick: **verified live** (`livestock-tick.ts:1427` caller; `livestock-depth.ts:116-129`).
- HW-05 species cull weights (`livestock-breeding.ts:114-122`), `vaccineEfficacy` re-export (`herd-work.ts:36`), `advanceHerdWorkNight` from `createLaborSystem` (`labor-system.ts:844`): **verified**.
- HW-01/HW-02: **still open** as described above.
