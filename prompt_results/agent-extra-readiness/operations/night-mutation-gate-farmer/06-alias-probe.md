# 06 — Alias probe

## Scope

Can a mutation slip through under an aliased tool name or argument variant?

## Contract

- `src/farmbench/tools/registry.ts#TOOL_NAME_ALIASES` is "one authority for
  advertised tool-name aliases"; `findTool` resolves aliases to their canonical
  tool.
- `ALIAS_TOOL_ENTRIES` copies the canonical definition (`{ ...tool, name: alias }`),
  so the alias inherits `phase`, `readOnly`, `domain` and `invoke`.

## Source trace

`TOOL_NAME_ALIASES` has 7 entries:

| Alias | Canonical | Alias read-only | Canonical read-only |
|---|---|---|---|
| `get_field_weather` | `get_field_microclimate` | true | true |
| `get_planting_thermal_advice` | `get_replant_advice` | true | true |
| `get_rain_exposure` | `get_field_status` | true | true |
| `pause_spray` | `pause_work_order` | false | false |
| `resume_spray` | `resume_work_order` | false | false |
| `set_field_layout` | `set_field_microclimate` | false | false |
| `request_consultation` | `manage_consultation` | false | false |

`isReadOnlyTool` is applied to the alias definition (which carries the alias
name); every alias preserves its canonical classification, so no alias flips a
mutation into a read.

## Runtime evidence (seed 1)

Surface probe (`probes/probe-night-gate-surface.seed1.out`), Night clock:

```
"get_rain_exposure": code=OK
"get_field_weather": code=OK
"get_planting_thermal_advice": code=OK
"pause_spray": code=PHASE_NOT_ALLOWED
"request_consultation": code=PHASE_NOT_ALLOWED
"PLANT_FIELD": code=NOT_FOUND
" plant_field": code=NOT_FOUND
"plant_field ": code=NOT_FOUND
```

`findTool` is an exact-map lookup (`ALIAS_TOOL_BY_NAME.get(name) ??
TOOL_BY_NAME.get(resolveToolName(name))`), so case and whitespace variants do
not resolve to a tool at all — they fail closed as `NOT_FOUND`.

Note: a `dry_run` argument variant does not help either — see
[03-dry-run-survival.md](03-dry-run-survival.md).

## Flow check

Both an alias and its canonical spelling pass through the same
`invokeToolCore` path (`findTool` → `isAgentAdmitted` → `isToolAvailableInPhase`
→ night gate), so the alias cannot bypass the one-time gate.

## Verdict

**Works.** No alias or name-variant leak found.
