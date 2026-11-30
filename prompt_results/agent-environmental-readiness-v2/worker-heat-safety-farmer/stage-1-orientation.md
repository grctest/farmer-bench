# Stage 1 — Orientation

Purpose: check the agent sees certification and hazard state before assigning work. **Verdict: mostly working, findings M1/L4**

## Design intent

`lat.md/tool-catalog.md#Machinery and labor` and `lat.md/environmental-systems.md#Worker safety`. [committed-artifact]

## Source verification

- `tools/registry/observe.ts:1410-1460` `get_safety_status` returns hazards, ppeStock, heatFactor, strainExposure, requiredCertifications, worker certifications and recent notices.
- `observe.ts:1424` uses `ppeStatus(state).factor` — prior F2 resolved.
- `observe.ts:1425-1428` still uses raw `dailyWeather` (M1); `:1439` only names `buy_ppe` (L4).

## Runtime probe

- Seed 1 raw dailyWeather max 32.8 C on 3 days; a regime-aware read can differ. [runtime-probed]

## What works

Incident count, PPE stock/factor, certification coverage, heat factor and strain exposure are all published; notices include safety/regulatory codes.

## What is broken or missing for an AI agent

Heat factor is computed from the wrong weather authority (M1); no enabling tool for missing certifications (L4).

## How to fix

Use `weatherForRunDay` in status (M1) and return per-gap enabling tools (L4).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: get_safety_status exposes certifications/coverage/incidents and tools; enabling tool scope is narrow (Low). Open lens-level caveats: Low Status names only buy_ppe as enabling tool (see findings-and-fixes.md).
