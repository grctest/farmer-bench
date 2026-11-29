# Stage 1 — Orientation

Purpose: check the agent sees the indices at all. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather`:7; `lat.md/livestock-systems.md#Welfare and husbandry`:37.

## Source verification

- `observe-views.ts:1881-1900` computes `thi`/`windChillC` `[source-verified]`.
- `observe.ts:952-953` declares index fields `[source-verified]`.

## Runtime probe

- `heatStressIndex(32,50)=81`; `coldStressIndex(-14,6)=-23` `[runtime-probed]`.

## What works

Indices are live and seeded from daily weather.

## What is broken or missing for an AI agent

No dedicated read tool beyond observation (F4).

## How to fix

See F4.

## Evidence

`[source-verified]` + `[runtime-probed]`.
