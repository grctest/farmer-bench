# Stage 2 — Prompt view

**Question:** does the stance line enter the model prompt through
`buildDayPrompt` without touching canonical state?

## Source trace

- `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 511) accepts a
  `stance: Stance` argument and calls `stancePromptLine(stance)` (line 581).
- The line is appended to the base prompt array at line 684 (`stanceLine ===
  null ? [] : [stanceLine]`) — after the template lines and before `Memory`.
- `observationCacheKey` (line 610+) includes `stance: stanceLine` only in the
  `promptContentHash` branch (line 621); the cached body is
  `displayAreaFields(view, perturbation)` and does not contain stance, so the
  cache is not polluted by stance.
- Live caller: `src/farmbench/providers/session.ts#runProviderDay` passes
  `options.stance` (line 796). `ProviderDayOptions.stance` is documented
  "Prompt-only conduct label; never read by the engine." (line 239).
- `runProviderDay` is called by `src/farmbench/season/attempt.ts` (line 590)
  with `dayOptions` spread from `OrchestrationOptions` (line 532); the same
  option therefore reaches the prompt for provider seasons.
- `src/farmbench/runner/play.ts#playPromptParityReport` (line 322) also passes
  `options.stance` to `buildDayPrompt`.

## Runtime evidence (seed 1)

`probes/probe-02-prompt-view.seed1.out`:

- Before/after prompt builds on the same day-1 session: state hash
  `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`
  unchanged (state and canonical hash).
- 11 stances → 11 distinct prompt hashes, each embedding its own stance line.
- Every prompt's `Observation: ` line hashes identically
  (`3096da3d…`), i.e. the observation is stance-invariant.
- Removing the stance line from each prompt leaves a single identical hash
  (`89557d3a…`) across all 11 stances, so the stance line is the only
  difference.

## What works

- The label enters only the rendered prompt, after the rules/template, and
  never enters canonical state or the observation body.
- `none` adds nothing, preserving the pre-stance prompt.

## What is missing / broken

- **Season CLI never enables a non-default stance by default.** The `season`
  command reads `settings.stance` from `FARMBENCH_STANCE` only (line 238);
  `resolveRunSettings` (the function that defaults stance to `pragmatist`,
  `settings.ts` line 367–379) has **no live caller**. With the env var unset,
  `settings.stance` is `undefined`, `orchestrationOptions.stance` is omitted,
  `dayOptions.stance` is `undefined`, and `buildDayPrompt` uses
  `DEFAULT_STANCE = 'none'`. Thus the documented default `pragmatist` is dead
  wiring. The season CLI also exposes no `--stance` flag.
- `run` CLI (`cli/commands/run.ts`) never reads `settings.stance` at all, so a
  `run`-command provider path has no stance wiring.
- `custom` has no input for the "operator-supplied conduct guidance" it
  mentions.

## Fix

- Call `resolveRunSettings` from `season/cli.ts` (and `run.ts`) or add a
  `--stance` flag and pin the resolved stance into `OrchestrationOptions`.
  Extend the season CLI help to list the flag.
- Add a provider-day test: build a prompt with two stances, assert the prompt
  differs only by the stance line and `stateHash` is identical (mirrors
  `probe-02`).

**Evidence class:** runtime-probed (seed 1) + source-verified.

