# Frost-chain farmer - environmental readiness audit (re-audit)

Lens: the full frost chain - stand kill, harvest-grade gates, forecast arming,
protection capacity and a structural buffer. Fixed seed, 365 days, public
tools. This is a **re-audit after remediation**, rewritten in place; the repo
carried uncommitted remediation changes, so every claim was re-verified against
current `src/` rather than trusting the previous report or the prompt's claim
summary.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe was run in this
re-audit** - no tests, no full check chain and no 365-day simulation - so every
finding and stage verdict below is static unless explicitly labelled
otherwise.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-planting-gate.md](02-planting-gate.md) |
| 3 | [03-stand-kill.md](03-stand-kill.md) |
| 4 | [04-harvest-grade-gate.md](04-harvest-grade-gate.md) |
| 5 | [05-forecast-arming.md](05-forecast-arming.md) |
| 6 | [06-capacity-buffer.md](06-capacity-buffer.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The frost chain is live and consequential - the kill gate really fails stands,
the harvest and planting overrides really settle, arming is priced and capped,
arm records are now pruned and the structural buffer is real and bounded. But
the chain is not yet reward-consistent and not complete:

- **3 High** - the paid guard protects the night after the one it is priced
  against (H1); the hardiness table omits corn, soybean and sorghum, so every
  frost gate silently passes them (N1); two target nights on one field in one
  day collide on record id and fail the Night invariant (N8).
- **5 Medium** - guarded frost still taxes quality (M1), the block-aware
  harvest wrapper is dead and block harvests are ungated (M2), protection is
  not severity-toned (M4, partially resolved), a weaker arm can be paid for and
  discarded (N2), and the decision gates use regional temperature while the
  kill gate uses the field frost floor (N3).
- **6 Low** - unpublished hardiness/tender list/buffer (L1), hidden planting
  override outcome (L2, partially resolved), stage-blind protection
  eligibility (N4), write-only `frostRiskFlag` (N5), dead frost seams (N6) and
  unregistered frost constants with absolute severity bands (N7).

Of the previous audit's 7 findings: **1 resolved** (M3), **2 partially
resolved** (M4, L2), **4 still present** (H1, M1, M2, L1). The cross-audit ids
C-04 (per-night arm cap) and C-05 (single hardiness table) are confirmed
resolved as shared-read claims; C-05's table coverage gap is new finding N1.
8 findings are new in this pass.

No committed artifact demonstrates a profitable frost-managed year
(`docs/reference/scripted-year-baseline.json` is unprofitable on seeds 1-3 with
zero harvested crop lots - **committed-artifact**), so the profit question
remains open until a seeded agent run is executed.

## Key sources

`src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C`,
`#frostHarvestGate`; `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS`,
`#PLANTING_FROST_HARDINESS_C`, `#frostPlantingGate`,
`#frostProtectionEligibility`, `#frostProtectionOutcome`,
`#frostGuardActiveOn`; `src/farmbench/engine/water-operations.ts#armFrostProtection`,
`#advanceWaterOpsNight`, `#MAX_FROST_ARMS_PER_NIGHT`, `#MAX_FROST_ARM_RECORDS`,
`#frostHarvestGateForField`; `src/farmbench/engine/timing-curves.ts#frostKillFactor`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
`src/farmbench/engine/protected-cultivation.ts#frostBufferC`;
`src/farmbench/engine/agronomy.ts` (guard read at lines 1864-1868 and
2109-2113); `lat.md/land-water.md#Irrigation hazards and frost`;
`lat.md/weather.md#Field weather`.
