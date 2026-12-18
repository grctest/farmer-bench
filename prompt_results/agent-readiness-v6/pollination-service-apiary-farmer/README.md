# Audit index — pollination-service apiary (colonies rented out, no honey)

Prompt: `prompts/scenario-prompts/100-pollination-service-apiary-farmer.md`
Audit family: `agent-readiness-v6`
Method: **source-first** audit of the current `/workspace/farmer-bench/src/farmbench` tree and current design docs. No tests, no dispatcher/model probe, no source modifications.

## Persona and evidence posture (recorded before findings)

| Item | Recorded choice | Basis |
| --- | --- | --- |
| Agent persona | AI agent playing a full rented-pollination apiary: establish living colonies, sign one pollination contract per crop year, place/brief them on a blooming field, let the Night settlement earn the fee, never sell honey from reserved colonies | Prompt §2; `lat.md/livestock.md#Apiary` |
| Fixed seed | `100-pollination-apiary` (string seed recorded for any future fixed-seed evidence; **not** seed 1 assumed profitable) | Prompt §2; no profitability asserted here |
| Ruleset / detail | `realism_v1`, livestock detail `individual` (single mode; no CLI cell/detail switch) | `lat.md/livestock.md#Herds` → `src/farmbench/engine/run-config.ts#resolveRunConfig` / `#resolveLivestockDetail` |
| Opening scenario | Canonical standard opening: `apiary: []`, `apiaryContracts` absent → agent must `manage_bees action=establish` (catalog `max_colonies` 30, `hive_value_cents` 25000) before contracting | `src/farmbench/engine/scenario.ts:790`; `src/farmbench/catalog/data/apiary/apiary.json` |
| Horizon | 365 days, 4 phases/day, 1,460 ticks, one crop year; settlement on Night at/after `contract.endDay` | `lat.md/livestock.md#Apiary`; `src/farmbench/engine/bees.ts#createApiarySystem` |
| Dispatcher probe | **Skipped** — operator forbids tests and live providers. Runtime behavior **not re-probed**. All conclusions are static file/symbol evidence. | Operator constraint; prompt §2 |
| Evidence labels | **source-verified** (derived from current source), **committed-artifact** (read-only docs/JSON artifacts), **historical** (prior-report leads), **runtime-probed** (none in this audit) | Prompt §2 |

Source docs read first (non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`): `lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/runner-scripts.md#Stress packs and scenario families`, `lat.md/validity-evidence.md#Coverage and methodology`, `lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-catalog.md`, plus `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.

## Verdict

**Partially functional.** The contract loop is real and live end-to-end: registry exposure, colony reservation, calibrated fee authority, state-derived bloom yield, once-keyed settlement and invariant validation all have live callers in current source. One **Low** finding remains open (**PS-01**): a calendar-fallback pollination offer (no field stand bloom window) reserves colonies but stamps no `fieldId` on the contract or `apiarySeams`, so delivery cannot be recorded and the contract can only settle the 25% booking-fee share. The two prior High items (F100-01, F100-02) were re-derived from current source and are **resolved**.

Severity counts: **Critical 0 · High 0 · Medium 0 · Low 1**.

## Stage documents

| Stage | File | Classification | Open findings |
| --- | --- | --- | --- |
| 1. Contract exposure | [01-contract-exposure.md](01-contract-exposure.md) | Fully functional | — |
| 2. Colony reservation | [02-colony-reservation.md](02-colony-reservation.md) | Fully functional | — |
| 3. Fee authority | [03-fee-authority.md](03-fee-authority.md) | Fully functional | — |
| 4. Yield contribution | [04-yield-contribution.md](04-yield-contribution.md) | Partially functional | PS-01 (Low) |
| 5. Recurrence and invariants | [05-recurrence-and-invariants.md](05-recurrence-and-invariants.md) | Fully functional | — |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive and negative regression scenarios, and the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — evidence matrix roll-up, labeled claims, probe limitations, and the still-open item confirmed at its current symbol owner.

## Scope guardrails observed

Farmer home life, post-death succession, and unrelated tech trees were not audited. Hired labour/contractors are treated only as capacity inputs where a pollination contract directly depends on them (e.g., `beeChoreWorkerAvailable`); labour management is not simulated here. No source, test, catalog, configuration or `lat.md/` file was modified.
