# 4. Critical survival of alerts, deadlines and enabling tools

**Verdict: PARTIAL**

## Evidence

- `dispatcher-transcript.ts:174-188` — first eight deadlines and high/critical alerts.
- `dispatcher-transcript.ts:189-201` — `cashFlow` and due `herdCare` retained.
- Runtime-probe: critical keys `["deadlines","alerts","cashFlow"]`, eight deadlines, enabling tool `activate_work_order` present in preview.

## What works

- Critical content is retained and flagged for a top-level observation-shaped read.

## What is broken or missing for an AI agent

- Nested delta content and ninth-plus deadlines are not protected (TR-03).

## Fix

- Apply TR-03.

