# Stage 2 — Build

Stage verdict: Partially functional — capital, structure, unique ids, and NAV are wired, but the handler does not enforce the advertised owned-field requirement.

## Scope

`build_fish_pond fieldId=... acres=...`; owned/unoccupied field requirement, capital and structure postings, unique ids, NAV, and the exact enabling-tool response.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`build_fish_pond`, phase `M/A/E`) | source-verified |
| Provider schema / fallback / aliases | `fieldId`/`field_id`, `acres` via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `build_fish_pond` calls `buildFishPond` and returns `enablingTool: 'stock_fish_pond'` on success, `borrow_operating_line` on insufficient cash | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#buildFishPond` posts `equipment`/`cash`, appends a pond and a structure with `resaleValueCents = capitalCents` | source-verified |
| Scheduler / Night caller | pond growth advanced by canonical tick (stage 4) | source-verified |
| Persisted state / invariants | `MAX_FISH_PONDS = 20`; unique pond/structure id via `uniqueNoticeId`; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified |
| Observation | `get_fish_pond_status` reports pond acres/id | source-verified |
| Ledger / NAV / scoring | structure contributes to `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

A valid, unoccupied field with sufficient cash creates a pond, posts capital, and adds a NAV-bearing structure; the tool response names `stock_fish_pond`.

## Negative / guard path

`VALIDATION_ERROR` for non-positive acres, `UNKNOWN_FIELD`, `FIELD_UNAVAILABLE` for energy/enterprise use, `FIELD_ALREADY_PONDED`, `CAPACITY_EXCEEDED` when acres exceed field, `POND_LIMIT_REACHED`, and `INSUFFICIENT_FUNDS`. However, the handler checks only field existence/availability, not `field.tenure === 'owned'`, despite the description saying "owned, unoccupied field"; a leased field qualifies.

## Source citations

- `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#POND_CAPITAL_CENTS_PER_ACRE`, `#MAX_FISH_PONDS`
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`

## Findings

- **F14-01 (Medium)** — `src/farmbench/engine/animal-enterprises.ts#buildFishPond` does not check field tenure although `build_fish_pond` advertises an owned-field requirement. See findings-and-fixes.md.
