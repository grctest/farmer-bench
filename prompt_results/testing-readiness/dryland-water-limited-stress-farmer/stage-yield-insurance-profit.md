# Stage: yield impact, insurance and dryland survivability

Whether water limits actually reduce yield, whether prevented-planting cover is
available, and whether a dryland year can be profitable. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `etDeficitYieldFactor`, insurance tools |
| Reachable | Yes | agronomy settlement; `claim_prevented_planting` |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified for ET deficit; advisory for `waterStress` |
| Observable | Yes | KY diagnostics in field status |
| Settled/durable | Yes | yield folded into harvest settlement |
| Repeatable | Yes | deterministic from soil water + weather |
| Profit outcome | Not verifiable | requires a run |

## Trace

- **Tool/schema:** `claim_prevented_planting` is exposed in the insurance
  registry (`tools/registry/insurance.ts`).
- **Handler:** `etDeficitYieldFactor` (`engine/yield.ts:308`) applies the
  stage-specific `1 - Y/Ym = Ky * (1 - ETa/ETm)` deficit with
  `WATER_STRESS_KY`; diagnostics are published by
  `agronomy.ts#waterStressKyDiagnostics` (`:189`).
- **Advisory-only symbol:** `yield.ts#waterStress` (`:180`) is an alias of
  `waterStressFactor` (`:94`), which `lat.md/crops.md:35` and
  `validity/authority-map.ts:136-140` both mark as a legacy advisory calculator
  with no production caller.
- **Soil read:** `soil.ts#waterStress` (`:667`) converts soil moisture to a
  0..1 depletion index used by automation (`engine/automation.ts:544`), the
  legacy water-quality channel (`engine/agronomy.ts:1942`) and observability
  (`tools/registry/observability.ts:872-883`) — it is not itself a yield
  multiplier.
- **Insurance:** `preventedPlantingCentsForCrop` (in `engine/insurance-engine.ts`,
  re-exported into `tools/registry/insurance.ts:25`) prices prevented planting;
  the claim path is at `tools/registry/insurance.ts:679`.
- **Engine mutation:** realized yield feeds harvest settlement (`lat.md/crops.md:35`).
- **Scheduler/Night caller:** agronomy runs in the canonical slot each tick.
- **Persisted state/invariants:** soil water and crop stand are persisted and
  validated.
- **Observation/alert:** KY stage/factor are surfaced in field status
  (`observe.ts:937-938`).
- **Ledger/NAV:** lower yield lowers harvested bushels and revenue; insurance
  indemnity posts cash.
- **Evidence class:** source-verified.

## Notes

- Whether a dryland season is survivable (positive NAV/credit) is an economic
  outcome that source inspection cannot decide. It is marked **Not verifiable**
  without an authorized run.
