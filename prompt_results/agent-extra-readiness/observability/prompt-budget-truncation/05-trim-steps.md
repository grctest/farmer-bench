# 5. Trim steps — ordered cuts

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/providers/prompt.ts:479-617` — order: notices (last 25), alerts (first 25), transcript (last 5), postings (last 25), events (last 25), infrastructure, externalities, activity (last 5), tool-transcript (2), opportunities, weather, reputation, yesterday.
- `prompt.ts:618-626` — each applied step appends its `name` to `trimmedSections`; the loop stops as soon as the prompt fits.

## What works

- The cut order is deterministic and matches the documented last-N slices.

## What is broken or missing for an AI agent

- Deadlines are intentionally absent from the cut list (PB-04).

## Fix

- Keep the order stable and covered by a golden prompt test.

