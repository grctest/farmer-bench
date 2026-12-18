# Stage 1 — Registry declaration

**Question (section 3.1):** does `TOOL_REGISTRY` declare the information tools for all phases?

## What works (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 844) is the immutable assembled superset. It spreads every domain group, sorts by `order`, wraps dry-run domains, and builds provider schemas. `src/farmbench/tools/registry.ts#TOOL_BY_NAME` (line 908) throws on a duplicate name at module load, so an info tool is registered exactly once.
- `get_info_network` is declared in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 1520-1535): `domain: 'observe'`, `phase: '*'`, `invoke` returns `{ state, code: 'OK', data: informationNetworkSnapshot(state) }`. It is a genuine read-only projection (no `readOnly: false`; `get_` prefix makes `isReadOnlyTool` true — `src/farmbench/tools/registry-types.ts#isReadOnlyTool`, line 131).
- `scout_field_visit` is declared in `src/farmbench/tools/registry/info-economy.ts` (line 625-788): `domain: 'observe'`, `action: 'scout_visit'`, `phase: '*'`, and a state-mutating handler that calls `payCash`, `addOwnerHours`, appends to `info.scoutingHistory` and field scouting observations, returning `code: 'OK'`.
- Both are front-loaded for discovery by `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (line 221): it explicitly lists `get_info_network` and all `infoEconomyToolEntries` names (which includes `scout_field_visit`). Doc backing: `lat.md/tool-domains.md#Registry groups`, `lat.md/tool-catalog.md#Observation and memory` and `#Info, compliance, and systems`, `lat.md/tools.md#Tool registry`.

## What is broken or missing

- Declaration alone does not make a tool callable. `phase: '*'` on `scout_field_visit` means the registry declares it in phases where dispatch refuses it (see stage 5/7). The declaration is not phase-correct for a mutation.
- The docs describe the registry as "the immutable superset" but also as "what an agent can actually call" in some prose; `lat.md/tool-catalog.md` itself warns the catalog is a superset filtered later. The two advertised info tools are not phase-narrowed to their callable window.

## How to fix

- Change `scout_field_visit`'s declared phase in `src/farmbench/tools/registry/info-economy.ts` from `'*'` to the interactive windows (`'M/A/E'`) so the declaration matches its callable window, or (preferred, see stage 5/07) align discovery with the night gate in `availableToolsForSession`.
- Add a load-time assertion (alongside `TOOL_BY_NAME` duplicate checks at `registry.ts:908-917`) that any non-read-only tool with `phase: '*'` is intentional, so future paid `get_*`/mutation tools cannot silently inherit an uncallable night declaration.

**Live-caller chain:** `observeToolEntries` (`observe.ts:312`) and `info-economy.ts` tool entries → spread into `TOOL_REGISTRY` (`registry.ts:844`) → `TOOL_BY_NAME` (`:908`) / `toolsForPhase` (`:1037`) → `availableToolsForState` (`:1054`) called by `dispatcher.ts#availableToolsForSession` (`:545`, call at `:547`).
