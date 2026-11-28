# 5. Trim steps — ordered cuts

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/providers.md#Fidelity and perturbation` — the view-only boundary must preserve decision-critical content before trimming.

## Evidence

- **source-verified** — `src/farmbench/providers/prompt.ts:482-620` defines ordered `trimSteps`: `notices` (keep last 25), `alerts` (keep first `MAX_PROMPT_ALERTS = 25`, increment `alertsDropped`/`criticalAlertsDropped`), `transcript` (keep last 5), `postings` / `events` (keep last 25), `reputation` (drop), `yesterday` (drop). Applied only while `rendered.prompt.length > maxPromptChars` (621-629); each applied step appends its name to `trimmedSections` (626).

## What works

The cut order is deterministic, bounded and reported in `window.trimmedSections` (line 663). Deadlines are notably **not** a trim step — this resolves the prompt's suspected seam (PB-04, now-fixed premise).

## What is broken / missing

No trim-order defect. Two downstream gaps remain: `criticalAlertsDropped` records only a count (PB-05), and `trimmedSections` is not persisted into the transcript (PB-01).

## Fix

See PB-05 and PB-01 in `findings-and-fixes.md`.
