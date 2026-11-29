# Stage 2 — Fly pressure

Purpose: verify hot-month fly-strike penalties are genuine and coherent. **Verdict: broken**

## Design intent

`lat.md/livestock-systems.md#Welfare and husbandry`:37; fly-strike intent documented there.

## Source verification

- `livestock-husbandry.ts:384-443` programme vs `sheepFlySeason` branches `[source-verified]`.
- `livestock-husbandry.ts:806-820` strike bands `[source-verified]`.

## What works

Strike penalties are real state mutations when the programme branch runs.

## What is broken or missing for an AI agent

A footbath mitigation can increase penalties; unmanaged non-sheep herds are spared.

## How to fix

See F1 and F2.

## Evidence

All `[source-verified]`.
