# 4. Critical survival of alerts, deadlines and enabling tools

**Verdict: PARTIAL (source-verified).**

## Contract / docs

`lat.md/runner-internals.md#Turn transcripts` — the critical slice preserves decision-critical fields so a large observation does not silently drop deadlines or wake-worthy alerts.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview:166-203` keeps `deadlines.slice(0,8)`, high/critical `alerts.slice(0,8)`, `cashFlow` and due `herdCare.slice(0,8)` from top-level keys only.
- **source-verified** — `src/farmbench/engine/observe.ts:2824-2841` nests alerts/deadlines under `changes` in delta mode; the extractor never inspects `changes`, so a bounded delta can lose its critical content (TR-03, Medium). A ninth deadline is also dropped silently.
- **source-verified** — line 229 omits `critical` entirely when no top-level critical fields exist (TR-04, Low).

## What works

For a full observation under the cap's critical set, deadlines, high alerts, cash flow and due herd care are retained and prefixed into the preview.

## What is broken / missing

No shape-awareness for delta observations and no count of dropped critical items; the `critical` key is optional.

## Fix

Make `decisionCriticalPreview` read both top-level and `changes.alerts/changes.deadlines`, record bounded dropped-critical ids/counts, and either always emit `critical: null` or document the optional key.
