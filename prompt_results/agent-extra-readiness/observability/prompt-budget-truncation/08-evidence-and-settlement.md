# 8. Evidence and settlement — transcript.json audit trail

**Verdict: FAIL (source-verified).**

## Contract / docs

`lat.md/providers.md#Retries, telemetry, and evidence` — every attempt leaves transcript evidence; `lat.md/runner-internals.md#Results and provenance` — published views derive from recorded evidence.

## Evidence

- **source-verified** — `src/farmbench/providers/prompt.ts:475,626,663` builds/returns `window.trimmedSections`.
- **source-verified** — `src/farmbench/providers/session.ts#TranscriptEntry` (lines 63-104) records `promptChars`, `contextSource`, `contextTokens` but no `trimmedSections`; `runProviderDay` consumes `window` only for `window.overflow` (line 540). `comparePromptWindows` therefore cannot see cut evidence.
- **source-verified** — `prompt.ts:659` records only `alertsDropped`/`criticalAlertsDropped` counts, never the dropped critical ids (PB-05).
- **runtime-probed (committed-artifact)** — `bun src/farmbench/cli.ts smoke --seed 1` → `smoke_completed`, 4 phases, final clock day 2 / morning, state hash `e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a`). Confirms fixed-seed plumbing; no full busy-day `transcript.json` was captured.

## What works

The builder knows exactly which sections were cut and records counts in the returned window.

## What is broken / missing

A report/timeline consumer cannot prove which sections were cut on a busy day because `trimmedSections` never reaches the transcript entry, and dropped critical alert ids are absent.

## Fix

Add `trimmedSections?: readonly string[]` and bounded dropped-critical ids to `TranscriptEntry`, copy `window.trimmedSections` into every recorded entry (including the overflow entry), and persist them into `transcript.json`.
