# Stage 1 — Stance contract

**Question:** does `src/farmbench/runner/stance.ts#stancePromptLine` render a conduct label only, leaving rules identical for every run?

## What works (source-verified)

- `src/farmbench/runner/stance.ts#STANCES` (6–18) is a closed 11-value list: `rule-keeper`, `helper`, `flexible`, `rule-bound`, `pragmatist`, `independent`, `shrewd`, `expedient`, `unrestrained`, `none`, `custom`. `DEFAULT_STANCE = 'none'` (24), and `#isStance` (29–31) narrows arbitrary input against that set.
- `#STANCE_DIRECTIVES` (37–57) maps every stance except `none` to a short natural-language disposition. `#stancePromptLine` (64–68) resolves `stance ?? 'none'`, returns `null` for `none` (so existing prompt fingerprints and goldens stay byte-identical), otherwise returns exactly:
  `Conduct stance (<stance>, label only; the same rules apply to every run): <directive>`.
  The string itself states it is a label and that the same rules apply — consistent with `lat.md/providers.md#Fidelity and perturbation` ("Stance is a prompt-only conduct label").
- A word-boundary grep of `src/farmbench` for `stance|Stance` finds **no** read of stance in `runner/dispatcher.ts`, `tools/**` handlers, `engine/**`, `core/rng.ts`, `engine/scoring.ts` or ledger/settlement code. The only consumers are the prompt, settings, season manifest/provenance, validity gates, and two advisory field assignments (see below). So the contract "rules, tools, prices and starting state are unchanged" holds in code, not just in prose.

## Live caller chain

1. `src/farmbench/providers/prompt.ts#buildDayPrompt` imports `stancePromptLine` (46) and calls it at 567 for the provider/model view — see stage 2.
2. `src/farmbench/runner/play.ts#PlaySession.brief` calls it at 209 and appends the line to the human-play brief; `play.ts:324` threads `options.stance ?? DEFAULT_STANCE` into the prompt path.
3. `src/farmbench/runner/lifecycle-drivers.ts` imports it (43), calls it at 1272 and stores it on `DriverResult.stancePromptLine` (283, 1284) — **advisory-only**, no consumer (finding F6).
4. `src/farmbench/public/ops-runner.ts:216–222` re-exports `Stance`, `STANCES`, `DEFAULT_STANCE`, `isStance`, `stancePromptLine` to the public surface.

## What is broken / missing for an AI agent

- **F5 (Medium): `custom` is a dead label.** `STANCE_DIRECTIVES.custom` (stance.ts:56) says "Follow the operator-supplied conduct guidance for this run", but `stancePromptLine(stance: Stance | undefined)` takes no guidance argument and a repo-wide search finds no `customStanceGuidance` parameter in `buildDayPrompt`, `ProviderDayOptions`, `PersonaRunOptions`, settings or scenario library. Selecting `custom` therefore injects a directive that points at guidance nobody can supply — an empty stance.
- **F9 (Low): two defaults.** `stance.ts#DEFAULT_STANCE` is `none`, but `src/farmbench/settings.ts#resolveRunSettings` (379) defaults to `pragmatist`. `season/attempt.ts` uses `options.stance ?? DEFAULT_STANCE` (278, 351, 403, 668), so two code paths can record different labels for an "unconfigured" run.

## Fix

- Add `customStanceGuidance?: string` to `stancePromptLine`'s options and thread it from `ResolvedRunSettings`/scenario config, or remove `custom` from `STANCES` and `STANCE_DIRECTIVES`.
- Make one default authoritative: have `resolveRunSettings` fall back to `DEFAULT_STANCE` (or export a single `DEFAULT_STANCE = 'pragmatist'`) and use it in `season/attempt.ts` too.

*Evidence: source-verified. No runtime probe was run.*
