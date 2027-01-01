# Audit: the mineral-and-copper-safety farmer

Source audit for `prompts/scenario-prompts/75-mineral-copper-safety-farmer.md`, re-derived from the current `src/` and `lat.md/` tree on **2026-12-29**.

## Current status (post-remediation, 2026-12-31)

**Technical support: Fully functional.** Every open finding in [findings-and-fixes.md](findings-and-fixes.md) (F-01..F-08) is implemented and verified with targeted regression tests:

- `assess_copper_risk` now declares an explicit `inputSchema` that admits `quantityKg`/`quantity_kg` (and marks `herdId`, `productId`, `quantityKg` required alternatives) (F-01).
- Capped copper attribution (`> 100` head) persists a state-backed herd group withdrawal, reconciles head with the individual rows and returns `attributionCapped`/`attributionCapHead`/`attributionDisclosure` from `manage_livestock action=minerals`; an invariant rejects a capped flag without a group withdrawal (F-02).
- Per-head copper withdrawal stamps are visible to every herd-level readout (`get_herd_status`, `get_food_safety_status`, observation withdrawal alerts) (F-03).
- The Night copper dose debits the mineral reserve and posts the once-keyed veterinary ledger bill (F-04).
- Same-tick copper treatments cannot collide on one treatment id; the treatment-id uniqueness invariant rejects duplicates (F-05).
- The per-head withdrawal clock matches the 28-day group clock at the day boundary (F-06).
- Mineral consumption posts the `feed`/`inventory` ledger expense in the handler (F-07).
- `manage_livestock` advertises `allowHazard`, `allowIncompleteRation` and `rationPolicy` (F-08).

**Economic result: not re-probed.** The fixed-seed 365-day season was not run in this remediation pass; source-derived arithmetic is unchanged from the audit.

| Id | Severity | Status | Evidence |
|---|---|---|---|
| F-01 | High | Implemented and verified | `assessCopperRiskTool` explicit schema + required alternatives; `tests/unit/agent-readiness-v6-mineral-copper-safety-farmer.test.ts` |
| F-02 | Medium | Implemented and verified | `applyCopperPoisoning` group withdrawal + reconciled head; response disclosure; invariant |
| F-03 | Medium | Implemented and verified | `herdWithdrawalTicksRemaining` used by `get_food_safety_status` and `observe-alerts` |
| F-04 | Medium | Implemented and verified | Night tick posts once-keyed `veterinary`/`cash` ledger ends after the dose |
| F-05 | Medium | Implemented and verified | `uniqueSuffix` treatment ids + `assertHerdTreatments` uniqueness |
| F-06 | Low | Implemented and verified | `animalWithdrawalUntilTick` `(day - 1) * 4` parity at ticks 111/112 |
| F-07 | Low | Implemented and verified | `mineralsFollowup` posts `feed`/`inventory` for lot value |
| F-08 | Low | Implemented and verified | `manage_livestock` schema admits the feed hazard opt-ins |

## Pre-remediation audit snapshot (2026-12-29)

The sections below preserve the original source audit verbatim. They describe the pre-remediation state and are kept as evidence.

### Overall verdict

**Partially functional**

- **Technical support: partially functional.** The mineral-balance and copper-toxicity engine loop is source-wired end to end (orientation → balancing → Night mineral pass → copper poisoning → withdrawal → sale gate → observation → ledger/NAV). The two previously raised "resolved" items (caller-forged deficiency flags, hazard helpers with no live tick caller) are refuted by the current source. However, one advertised read-only diagnostic (`assess_copper_risk`) cannot be called through the public dispatcher with the quantity it requires, and the still-open attribution-cap issue (MN-01) plus per-head withdrawal visibility gaps remain.
- **Economic result: not re-probed.** No fixed-seed public-dispatcher or 365-day probe was run (operator authorization was not supplied). The opening scenario and rule defaults below describe the source paths; they are not a profitability claim.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Re-derived from the current `src/` tree and the referenced `lat.md/` docs. |
| `committed-artifact` | A dated artifact already in the repo. None used to establish current status. |
| `runtime-probed` | A fixed-seed dispatcher run. **None performed.** |
| `historical` | Prior audit text used only as a lead. |

## Fixed inputs recorded for this audit

| Field | Value |
|---|---|
| Horizon | 365 days / 1,460 ticks (four phases per day) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Simulation config id | `standard` (`src/farmbench/engine/scenario.ts`) |
| Opening scenario | Canonical starting state: `STARTING_CASH_CENTS = 10,000,000`, one layer herd `H-001` (60 head), no mineral inventory lots, no sheep herd; a sheep herd must be bought and mineral ordered |
| Livestock detail default | `individual` (`run-config.ts`), so the per-head stamp branch of `applyCopperPoisoning` is the default path |
| Seed | No fixed-seed probe executed; source paths are seed-independent except the copper dose curve constants |

## Report contents

- [01-orientation.md](01-orientation.md) — orientation reads (`assess_mineral_status`, `get_herd_status`, `get_welfare_report`, `track_condition`)
- [02-balancing.md](02-balancing.md) — `manage_livestock action=minerals` and aliases
- [03-deficiency-evidence.md](03-deficiency-evidence.md) — `set_mineral_deficiencies` and state-derived flags
- [04-copper-assessment-consequence.md](04-copper-assessment-consequence.md) — copper risk read, poisoning commit, cap, consequences
- [05-withdrawal-sale-gates.md](05-withdrawal-sale-gates.md) — withdrawal persistence, every outlet, codes, release
- [06-hazard-condition-interplay.md](06-hazard-condition-interplay.md) — feed hazards, Night hazard path, condition/mortality
- [07-cost-profit-repeatability.md](07-cost-profit-repeatability.md) — costs, ledger, NAV, repeatability
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — evidence inventory, symbol/schema checks, limits

### Findings summary (pre-remediation)

| Id | Severity | Summary | Evidence |
|---|---|---|---|
| F-01 | High | Public read-only `assess_copper_risk` schema drops its required `quantityKg`; every useful call is rejected or returns `VALIDATION_ERROR`. Observation alerts point agents at this tool. | source-verified |
| F-02 | Medium | MN-01 residual: the 100-head copper attribution cap yields detail-tier-dependent sale-gate outcomes, the documented group withdrawal is not backed by state, and head can be reduced beyond the marked dead head. | source-verified |
| F-03 | Medium | Per-head copper withdrawal stamps are invisible to `get_herd_status`, `get_food_safety_status`, `herdWithdrawalActive` and `herdWithdrawalTicks` (treatments only), so readout and sale gate disagree in the default individual detail. | source-verified |
| F-04 | Medium | `applyNightlyCopperDose` re-poisons daily from the same standing `herd.minerals.inventoryKg` without consuming it and posts no vet bill. | source-verified |
| F-05 | Medium | No-individual copper toxicity mints a treatment id from `(herd, tick, quantityKg)` only; two same-tick doses produce duplicate treatment IDs and re-book vet/deaths. | source-verified |
| F-06 | Low | Per-head copper withdrawal stamp is one day longer than the 28-day treatment clock (`day*4` convention). | source-verified |
| F-07 | Low | Mineral consumption debits inventory without a `feed`/expense ledger posting (feed consumption does post one). | source-verified |
| F-08 | Low | `manage_livestock` schema drops the feed `allowHazard` / `allowIncompleteRation` / `rationPolicy` opt-ins, so the handler's hazard override branches are unreachable. | source-verified |

Previously reported items that current source refutes: caller-forged deficiency flags (now derived in `deficienciesFollowup`) and hazard helpers without live tick callers (`feedHazardTrigger`/`assessFeedHazard`/`feedHazardHealthFactor` are live). See [findings-and-fixes.md](findings-and-fixes.md).

## Method

- Read: all non-test Markdown directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`. Key docs used: `livestock-systems.md`, `nutrient-herd-detail.md`, `livestock.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `validity-evidence.md`.
- `src/` was treated as the authority. `lat.md` claims were cross-checked; where a `lat.md` symbol path was stale, the current owner was used (for example `manageLivestockFollowups` now lives in `src/farmbench/tools/livestock/registry-livestock-followups.ts`).
- Schema presence was checked by building the live registry/validator (`TOOL_REGISTRY`, `exportToolSchemas`, `validateToolArgs`) read-only. This is a source/validation check, not a fixed-seed dispatcher probe.
- No `bun test`, full check chain, or live model provider was run. No `src/`, test, catalog, config or `lat.md` file was modified.
