# Perturbation-roundtrip farmer — audit report

Entity: under renamed-tool/label perturbation, translated calls still mutate the same
canonical state.

- Prompt: `prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md`
- Lens: perturbed calls round-trip to identical canonical mutation, observable and correct.
- Source root: `/workspace/farmer-bench/src/farmbench` (read-only audit).
- Fixed setup: `--seed 1`; 365-day horizon. **Runtime not re-probed** (source-only audit per
  `prompt_results/_rerun/RULES.md`); the prompt's CLI probe was not executed and no live
  provider was invoked.

## Overall verdict

**ready-with-findings.** The translation core is sound for what exists: a `_v2` tool name
is stripped back to the canonical name before `invokeBatch`, and the dispatcher sees only
canonical names. Canonical state, alerts and settlement never contain a perturbed name.

But the round-trip is thin and its evidence seam is mostly dead:

1. `renamed` perturbs **only tool names, and only in the "Available tools" prompt line**;
   the core-tool cheat-sheet, alert `enablingTool`s, opportunity hints and prior-batch
   results keep canonical names. Translation accepts both forms, so nothing breaks, but the
   interface is not consistently renamed.
2. The `run` CLI probe cannot demonstrate the lens: with the default `noop_loop` driver,
   `--perturbation` is never passed to the session (only recorded as out-of-band
   provenance); with `--driver scripted_farm_year` it is silently ignored. No scripted path
   translates a call.
3. `units` displays ten acre keys as hectares (`displayAreaFields`) but translates only
   `area_hectares`/`areaHectares` back; the `unitsHint` branch that would reverse the other
   keys is unreachable (no caller passes `true`).
4. The V12 profile-parity verifier (`verifyProfileParity`) is a hook with no in-repo
   implementation or evidence producer; `createProductionVerifiers` does not supply it and
   `requireProfileParity` is never set.

## What works

- `applyPromptPerturbation` is a pure string transform (`runner/perturbation.ts:206-236`)
  called only from `providers/prompt.ts:665`.
- `translatePerturbedCall` (`perturbation.ts:184-205`) is called in the live provider loop
  before dispatch (`providers/session.ts:959-961`) and in play (`runner/play.ts:224`).
- Native provider schemas are renamed consistently (`providers/prompt.ts:1062-1081`);
  `perturbedToolName`/`canonicalToolName` are inverse for names without a literal `_v2`
  tail.
- No perturbed name is written into state: the run provenance is stored out of band under
  a non-enumerable key so identical seed/actions keep the same canonical hash
  (`runner/run-provenance.ts:76`, `137-154`).

## Documents

| File | Stage |
|---|---|
| [01-perturbation-contract.md](01-perturbation-contract.md) | Rewrites prompt text only |
| [02-renamed-tool-list.md](02-renamed-tool-list.md) | Consistency of the rename surface |
| [03-call-translation.md](03-call-translation.md) | Name/argument restoration |
| [04-dispatcher-execution.md](04-dispatcher-execution.md) | Canonical call reaches `invokeTool` |
| [05-round-trip.md](05-round-trip.md) | Baseline vs renamed transitions |
| [06-verifier.md](06-verifier.md) | Independent profile-parity verifier |
| [07-settlement.md](07-settlement.md) | Cash/NAV across profiles |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | What the named probe shows |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
