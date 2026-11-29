# Stage 6 — Harvest and grade

Purpose: check harvest and settlement reflect forage weather. **Verdict: mostly works**

## Design intent

`lat.md/enterprise-economics.md` (apiary quality/revenue); `lat.md/livestock.md#Apiary`:31.

## Source verification

- `registry-apiary-harvest.ts:225-253` grade from persisted state `[source-verified]`.
- `apiary-quality.ts:123` `honeyGrade` `[source-verified]`.

## What works

Quantity and cash respond to weather; grade responds to quality/storage.

## What is broken or missing for an AI agent

No direct weather-to-grade link (F4).

## How to fix

See F4.

## Evidence

All `[source-verified]`.
