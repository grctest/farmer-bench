# Stage 3: Chore execution — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Verdict
Technical support: **Partially functional** — all six handlers execute with cash/health posting, but the walk branch refreshes a control that the live risk product ignores (F1), and `collect_eggs` refuses rather than mints units (F3).

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Six chores routed | `isSpeciesChoreId` `:149-151`; handler switch `:216-330` | source-verified | pass |
| `choreId`/`chore` schema parity | `REQUIRED_TOOL_ARGS.perform_species_chore=[['choreId','chore']]` `tools/registry.ts:343`; `stringArgAny(input,'choreId','chore')` `tools/registry/species-husbandry.ts:48` | source-verified | pass |
| `herdId`/`herd_id` alias | handler `:47`; alias table `registry-types.ts:243` | source-verified | pass |
| M/A/E phase lock | tool phase `M/A/E` `species-husbandry.ts:42`; dispatcher `PHASE_NOT_ALLOWED` `dispatcher.ts:1000-1014` | source-verified | pass |
| Species compatibility | `kind !== profile.species → WRONG_SPECIES` `engine/species-husbandry.ts:190-193` | source-verified | pass |
| Cash check / direct posting | `INSUFFICIENT_FUNDS` `:205-207`; `postLedgerEntry` labor debit/cash credit `:347-363`; `cashCents=accountBalanceCents(ledger,'cash')` `:370-373` | source-verified | pass |
| Repeat-interval & same-tick guard | `lastChoreId/year/day/phase` guard `:197-204`; per-chore day guards `:234-239,264-275` | source-verified | pass; note interval enforcement is advisory via alerts/Night, not a hard gate on repeat earlier than interval |
| Owner operator allowed | `stockOperatorQualified` owner/empty exemption `engine/routine-husbandry.ts:131-149` | source-verified | pass |
| Walk refreshes guardian control efficacy | `species-husbandry.ts:299-329` writes `conditionPct:100` | source-verified | written, but consumed only by `guardianWalkReduction` for *assigned* dogs |
| Walk reverts when dog dead | `herd.head<=0 → PRECONDITION_FAILED` `:287-296` | source-verified | pass |

## Complete trace
- **Tool/schema**: `perform_species_chore`, domain `livestock`, phase `M/A/E`, generated schema keys include `chore`,`choreId`,`herdId`,`herd_id`,`operatorId`,`operator_id` (`input-schema-fallbacks.json`).
- **Availability**: qualified operator gate at handler (`OPERATOR_NOT_QUALIFIED`, `enablingTool:'manage_workforce'`) `tools/registry/species-husbandry.ts:50-63`.
- **Handler**: validates operator id → chore id → engine call with `state.clock` `:45-71`.
- **Engine mutation**: sets chore stamp, health `+healthDelta` (capped 100) `:345`, care task record via `recordCareTask` (bedding/foot_trim/deworm) `:232,282,286`, productUnits preserved `:344`.
- **Night caller**: none (synchronous).
- **Persisted state/invariants**: ledger balance recomputed from ledger (single authority); health clamped `[0,100]`.
- **Observation/alert**: `speciesChoreAlerts` reflects new stamps on next read.
- **Ledger/NAV**: direct labor expense and cash credit `:347-363`; NAV via `engine/scoring.ts`.
- **Finding**: F1 (High), F3 (Medium), F6 (Low — interval not a hard gate).
