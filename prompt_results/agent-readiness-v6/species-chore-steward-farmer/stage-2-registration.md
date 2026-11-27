# Stage 2: Registration — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Verdict
Technical support: **Fully functional** for the documented seam, including implicit enabling by a chore.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Tool exposed once, correct phase/domain | `register_species_detail` `tools/registry/species-husbandry.ts:18-35`, spread once at `tools/registry.ts:177` | source-verified | pass |
| Free enrollment | `registerSpeciesDetail` `engine/species-husbandry.ts:513-532` (no ledger/cash write) | source-verified | pass |
| Species gate | `detailKindFor` `:167-174`; `WRONG_SPECIES` `:525` | source-verified | pass |
| Duplicate registration → `PRECONDITION_FAILED` | `:526-528` | source-verified | pass |
| `herdId`/`herd_id` alias | `stringArgAny` handler `:28`; `TOOL_ARG_ALIASES.herd_id` `tools/registry-types.ts:243` | source-verified | pass |
| `perform_species_chore` enables seam implicitly | `const detail = herd.speciesDetail ?? { kind }` `:194` and persisted `speciesDetail` `:336-343` | source-verified | pass |
| Unregistered herds get enabling-tool alert | `speciesChoreAlerts` `:469,503,505` | source-verified | pass |

## Complete trace
- **Tool/schema**: name `register_species_detail`, action same, domain `livestock`, phase `M/A/E`, description advertises free + repeat rejection + implicit chore enable; generated schema key `register_species_detail` in `tools/input-schema-fallbacks.json`.
- **Availability**: `availableToolsForState` checks phase then `prerequisite` (none here); dispatcher also applies `NO_CREW`/`TOOL_NOT_AVAILABLE` gates (`runner/dispatcher.ts:1122-1184`) — none require hired crew for this livestock tool.
- **Handler**: `stringArgAny(asRecord(args),'herdId','herd_id')` → engine result envelope `:27-33`.
- **Engine mutation**: creates `speciesDetail:{kind}` only; no money, no health change.
- **Night caller**: none (synchronous registration).
- **Persisted state/invariants**: `speciesDetail.kind` enum checked at `engine/state/invariants-extra.ts:550-556`.
- **Observation/alert**: alerts emit `enablingTool: 'register_species_detail'` for unregistered eligible herds (`species-husbandry.ts:505`).
- **Ledger/NAV**: none.
- **Rejection rollback**: rejection returns original `state` (`species-husbandry.ts:523,525,527`), non-destructive — source-verified.
