# Stage 2 — Renamed tool list

**Question:** does `perturbedToolList` give the model consistent renamed names for the phase's tools, and is the map reversible against the canonical registry?

## Documented intent

- `lat.md/runner-internals.md#Session snapshots and perturbation` (line 45): `renamed` = "a `_v2` tool-name suffix"; unknown names are preserved so `UNKNOWN_TOOL` still fires.
- `lat.md/runner-internals.md#Replay timelines and perturbation` (line 101): perturbation rewrites the `Available tools:` line "via `perturbedToolList`".

## Source trace (source-verified)

- `src/farmbench/runner/perturbation.ts#perturbedToolName` (lines 108–116): returns `${name}${profile.toolSuffix}` for `renamed` (`toolSuffix: '_v2'` at line 50), otherwise the name unchanged.
- `src/farmbench/runner/perturbation.ts#canonicalToolName` (lines 119–132): strips the suffix only when the profile declares one, the name ends with it, and `name.length > suffix.length`; otherwise passes through.
- `src/farmbench/runner/perturbation.ts#perturbedToolList` (lines 135–140): `names.map(perturbedToolName)` — a pure, order-preserving, one-to-one map.
- **Live callers (three, all verified):**
  1. `src/farmbench/providers/prompt.ts#applyPromptPerturbation` (line 234) — rewrites the text `Available tools:` line via `perturbedToolList(list.split(', '), id)`.
  2. `src/farmbench/runner/play.ts#playToolNames` (line 132, called at line 212) — human-play `Tools:` line; pairs with `submitPlayCalls` translation at line 225.
  3. `src/farmbench/providers/prompt.ts#providerToolsForSession` (line 1083) — uses `perturbedToolName` directly on native schemas plus `reorderSchemaProperties` (line 1085). This is a fourth rename surface that does not go through `perturbedToolList`, but it uses the same `perturbedToolName` primitive, so the suffix is consistent.

## What works

- The `_v2` suffix is applied uniformly by one primitive, so the text list and native schemas agree.
- Reversibility guard: a repo-wide search found **no registered tool name ending in `_v2`**, so `canonicalToolName` cannot strip a legitimate canonical name into a different tool.
- The suffix is stable and deterministic — it does not depend on seed, day, phase or model.
- Unknown/suffixed names that do not match a profile are preserved by `canonicalToolName` (pass-through), so `UNKNOWN_TOOL` still fires rather than silently mapping to a wrong tool.

## What is broken or missing

- **Text channel inconsistency (F2, MEDIUM):** `src/farmbench/providers/prompt.ts#renderCoreToolSignatures` (line 982) renders `${name}(...)` from `CORE_TOOL_ARGUMENTS` with canonical names, and the template prose / enabling-tool hints are canonical. A text-only model therefore sees `plant_field_v2` in `Available tools:` but `plant_field(...)` in `Core tool args:`. This weakens the name-independence test; it does **not** cause state divergence because both forms translate to the same canonical tool.
- `perturbedToolList` has no caller that renames the cheat-sheet or the tool names embedded in `enablingTool` hints; those remain canonical. If the intent is full name perturbation, those surfaces must be routed through the same map (or the profile must be documented as list-only).

## Fix

- Apply `perturbedToolName` to every tool-name occurrence in the assembled text prompt (cheat-sheet, enabling hints, phase reminders) under `renamed`, or explicitly document `renamed` as an `Available tools:`-line-only profile. See F2.
- Keep `canonicalToolName`'s length/endswith guard and add a registry assertion (e.g. in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` construction) that no canonical name ends in any profile suffix, so a future `_v2`-named tool cannot be silently stripped.

## Concern verdict

The rename map itself is **sound and reversible**; the concern is coverage of the rename across prompt surfaces, not translation correctness.
