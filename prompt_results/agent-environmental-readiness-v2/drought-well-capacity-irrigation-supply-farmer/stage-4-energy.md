# Stage 4 — Energy

Purpose: check drought raises the cost of the water that can still be pumped. **Verdict: gap M1**

## Design intent

`lat.md/land-water.md#Irrigation timing` (stage-weighted demand and energy); `catalog/water.ts:59-62` ('lower efficiency'). [committed-artifact]

## Source verification

- `water-rights.ts:503-534` `irrigationEnergyKwh`/`irrigationEnergyCostCents` use fixed well efficiency and tariff.
- `water-rights.ts:1223-1242` settlement call passes only mm/acres/well/tariff.
- No severity term in any energy caller (direct grep).

## Runtime probe

- `irrigationEnergyCostCents({mm:25,acres:100,well})` = 46,694 cents both with and without drought. [runtime-probed]

## What works

Energy is charged once per delivered litre with a balanced ledger posting at settlement.

## What is broken or missing for an AI agent

Drought does not raise energy (M1).

## How to fix

Apply a severity-derived efficiency penalty or correct the catalog design text (M1).

## Evidence

[source-verified] + [runtime-probed] + [committed-artifact].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: irrigationEnergyCostCents (:518) is live but drought-blind (Medium). Open lens-level caveats: Medium Drought never raises pumping energy (see findings-and-fixes.md).
