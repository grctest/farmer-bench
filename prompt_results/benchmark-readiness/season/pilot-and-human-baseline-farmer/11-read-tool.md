# 11. Read tool

## Contract
`get_human_baselines` stays read-only (`phase: '*' `), advisory, and scores nothing (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `src/farmbench/tools/registry/advanced-systems.ts` entry `get_human_baselines`: `phase: '*'`, `readOnly: true`, `domain: 'human_baseline'`, returns `records` from `state.humanBaseline?.records`, catalog `cohorts`, and last-update indices; no scoring or state mutation.
- Probe: `tool: {"phase":"*","readOnly":true,"domain":"human_baseline"}`.

## What works
- The tool is registered, phase-unrestricted, read-only and advisory.

## Gaps
- `state.humanBaseline` has no writer anywhere in `src/farmbench/engine` (only the type in `state/types.ts` and invariants validation), so `records` is always `[]` in a normal run. Persisted records live in `<dataDir>/human-baselines/records.json` (`humanBaselineRecordsPath`) and the tool never reads that file.
- The tool's handler uses `loadSettings()` nowhere and cannot surface persisted human records.

## Fix
- Either populate `state.humanBaseline` from the persisted record store at run/session setup, or make the handler read `readHumanBaselineRecords(loadSettings().dataDir)` (via `humanBaselineRecordsPath`) and return those, keeping the advisory shape.

