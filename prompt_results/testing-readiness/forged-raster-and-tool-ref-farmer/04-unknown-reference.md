# Path 4 - Unknown tool reference

Claim under test: `validateRegisteredToolReference` must catch `UNKNOWN_TOOL`
exactly once names are installed.

Docs read:

- `lat.md/scoring.md#Schema, observation and NAV` (line 83): the validator
  "checks notice, deadline, opportunity and alert tool references against
  provider-visible registry names. It parses an embedded `action:` suffix,
  returns `EMPTY_REFERENCE` or `UNKNOWN_TOOL` on a bad reference, and
  deliberately passes references through unchanged before the registry is
  installed ... the registry pushes its names in at construction time"
  (line 87).
- `lat.md/error-model.md#Validation boundaries` (line 35): validation happens
  at the boundary; failures are explicit rejections, never partial state.
- `lat.md/tool-domains.md#Registry groups` (line 9): legacy enabling-tool
  hints are normalized before lookup (`:15`).

## Source evidence (source-verified)

`src/farmbench/engine/enabling-tool-integrity.ts`:

- `installedToolNames` is one module-level `ReadonlySet<string> | undefined`
  (`:94`).
- `installRegisteredToolNames(tools)` assigns a fresh set
  (`:101-105`) - it replaces, never appends.
- `installedRegisteredToolNames()` exposes it (`:108-112`).
- `assertRegisteredToolsInstalled(source)` throws when it is undefined
  (`:120-129`).
- `validateRegisteredToolReferenceStrict` (`:137-144`) always fails closed by
  asserting installation first.
- `validateRegisteredToolReference` (`:152-165`): before installation it
  parses and passes the reference through (`:155-163`); after installation it
  delegates to `validateToolReference` against the installed set (`:164`).
- `validateToolReference` (`:59-86`) returns `EMPTY_REFERENCE` for an empty
  tool (`:64-71`) and `UNKNOWN_TOOL` when the set lacks the name (`:72-79`).

Installation is once, at registry construction:
`src/farmbench/tools/registry.ts:973` calls
`installRegisteredToolNames(providerVisibleTools())` and `:975` asserts
installation. `providerVisibleTools` (`:968-970`) is admitted registry tools
plus aliases. `src/farmbench/runner/dispatcher.ts:415` asserts again at session
boot (`createSession`).

## Runtime evidence (runtime-probed)

Scratch scripts under `/tmp/opencode`, Bun 1.4.5:

Fresh process, before any registry import:

```
pre-install unknown: {"ok":true,"tool":"not_a_tool","embeddedAction":false}
pre-install strict threw: tool registry not installed before strict tool validation...
pre-install empty:   {"ok":true,"tool":"","embeddedAction":false}
```

After `installRegisteredToolNames([...])`:

```
post-install unknown:  {"ok":false,"tool":"not_a_tool","reason":"UNKNOWN_TOOL","embeddedAction":false}
post-install known:    {"ok":true,"tool":"get_grid_status","embeddedAction":false}
embedded action:       {"ok":true,"tool":"get_grid_status","action":"zones","embeddedAction":true}
post-install empty:    {"ok":false,"tool":"","reason":"EMPTY_REFERENCE","embeddedAction":false}
same call twice:       identical JSON both times
```

Live registry in a real import:

```
before registry import: undefined
after registry import:  524 names, get_grid_status present
unknown after install:  {"ok":false,"tool":"not_a_tool","reason":"UNKNOWN_TOOL"}
get_apiary_status:      {"ok":false,...,"reason":"UNKNOWN_TOOL"}   (legacy alias, not a tool id)
get_apiary_quality:     {"ok":true,...}                            (alias target)
```

## Observed state changes

None - validation is pure.

## Rejection codes

`EMPTY_REFERENCE` and `UNKNOWN_TOOL` from the validator. On the wire
`UNKNOWN_TOOL` maps to the canonical `NOT_FOUND`
(`src/farmbench/tools/tool-codes.ts:60-69`). The strict variant throws before
installation instead of returning a code.

## Score effect

None directly; it protects hint quality so alerts never point at a phantom
tool.

## Nuances

- **Pre-install pass-through is intentional and documented**, but it also
  accepts an *empty* reference as `ok` (`tool: ""`), which the post-install
  path rejects as `EMPTY_REFERENCE`. This asymmetry is recorded as finding I3.
- **Persisted notice references are not re-validated.** After the reload,
  `validateRegisteredToolReference` rejects the forged name, but
  `src/farmbench/engine/observe-views.ts:5184-5199` builds notice observations
  with `noticeEnablingTool(notice)`, which only resolves aliases
  (`src/farmbench/engine/observe-alerts.ts:4562-4581`). A notice carrying
  `enablingTool: "not_a_tool"` appears verbatim in the rebuilt observation
  (runtime-probed; see path 5 and finding L1).
- The alias map is needed because `get_apiary_status` is not itself a
  registered id; `resolveEnablingTool` maps it to `get_apiary_quality`
  (`src/farmbench/engine/enabling-tool-aliases.ts:2-10`). Callers that validate
  an alias without resolving it first drop a valid hint. No current
  `domainAlert` call uses an alias (source-verified by grep).

## Verdict

**PASS** for the stated claim: once names are installed, unknown references
are caught exactly once, deterministically, and the installed set is
single-sourced. The empty-reference asymmetry (I3) and the persisted-notice
gap (L1) are recorded separately.
