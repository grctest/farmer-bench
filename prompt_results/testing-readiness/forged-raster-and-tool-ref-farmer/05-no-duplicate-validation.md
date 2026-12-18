# Path 5 - No duplicate validation

Claim under test: the check must not fire twice, and must not accept the
reference after a reload.

Docs read:

- `lat.md/scoring.md#Schema, observation and NAV` (line 83): the validator is
  the check for notice/deadline/opportunity/alert references (`:87`).
- `lat.md/error-model.md#Validation boundaries` (line 35): one boundary, no
  partial state.
- `lat.md/tool-domains.md#Registry groups` (line 9): one alias authority for
  legacy enabling-tool hints (`:15`).

## Source evidence (source-verified)

- Single authority: `src/farmbench/engine/enabling-tool-integrity.ts:94` is
  the only installed-name set in `src/`. A repo-wide grep for
  `installRegisteredToolNames|installedRegisteredToolNames` finds only that
  module, `registry.ts:973-975` and `dispatcher.ts:415`.
- Replace, not append: `installRegisteredToolNames` assigns
  `registeredToolNames(tools)` (`:101-105`), a fresh `Set`. A reload (a second
  install) cannot leave stale or duplicated names.
- Pure validator: `validateToolReference` (`:59-86`) and
  `validateRegisteredToolReference` (`:152-165`) have no writes; repeating a
  call returns the same verdict.
- One construction-time install: `src/farmbench/tools/registry.ts:973-975`.
  `installSchemaRolloutTools` is a separate schema table and does not touch
  the name set.
- Duplicate *logic* exists in two places:
  `src/farmbench/engine/observe-alerts.ts:4547-4549` redefines
  `resolveEnablingTool` although `src/farmbench/engine/enabling-tool-aliases.ts:8-10`
  already exports it (the same alias map is imported at `observe-alerts.ts:75-77`).
  `finalizeAlert` (`observe-alerts.ts:4652-4672`) validates `alert.requires`
  once to decide whether it is usable (`:4656-4659`) and then validates the
  resolved reference again (`:4660-4665`). For a requires-only alert the same
  string is checked twice. Both calls are pure and see the same installed set,
  so the verdict cannot differ; no current caller routes a requires-only alert
  through `finalizeAlert` (it is called at `:1142` and `:1162` on alerts that
  carry an enabling tool or a sales hint).

## Runtime evidence (runtime-probed)

Scratch script, Bun 1.4.5:

```
installed size: 3
twice identical: true
after reload size: 1
after reload old name: {"ok":false,"tool":"get_grid_status","reason":"UNKNOWN_TOOL"}
after reload new name: {"ok":true,"tool":"sell_spot"}
```

So a reload replaces the vocabulary: an old name is not accepted after it, and
a new name becomes accepted. No duplicate accumulation.

The "accept after reload" gap is on the *read* path, not the validator. The
probe constructs a notice with `enablingTool: "not_a_tool"` while the registry
is uninstalled (validator returns `ok:true`, by design), then dynamically
imports the live registry (524 names) and rebuilds the observation:

```
pre-install installed names: undefined
pre-install validation:      {"ok":true,"tool":"not_a_tool",...}
post-install installed names: 524
post-install validation:     {"ok":false,"tool":"not_a_tool","reason":"UNKNOWN_TOOL",...}
forged notice in observation after reload:
  [{"id":"N-FORGED",...,"enablingTool":"not_a_tool"}]
```

The forged reference is accepted into the observation after the reload even
though the validator now rejects it. `noticeEnablingTool` only alias-resolves
(`observe-alerts.ts:4562-4581`), and `parsePersistedState` only requires notices
to be records (`src/farmbench/persistence/persisted-json.ts:127`, `:173`).
This is finding L1.

## Observed state changes

None from validation. The forged notice probe changes only the in-memory
scratch state passed to `buildObservation`.

## Rejection codes

One verdict per call: `EMPTY_REFERENCE`, `UNKNOWN_TOOL` or `ok`. Reload does
not change the code for a given reference except by changing the installed
vocabulary.

## Score effect

None - validation is not a settlement input. The forged notice can only mislead
the agent's displayed next step; `visibleToolNames` filters unregistered names
out of the actionable tool slice (`src/farmbench/providers/prompt.ts:321-370`),
so it cannot make a phantom tool callable.

## Verdict

**PASS** for the validator's duplicate/reload semantics: one module-level set,
replaced on reload, pure and idempotent checks. **L1** records that a
persisted notice reference is never re-checked after reload, and **I4** records
the duplicated resolver / double check in `finalizeAlert`.
