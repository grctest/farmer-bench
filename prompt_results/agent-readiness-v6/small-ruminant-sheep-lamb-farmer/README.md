# Sheep / small-ruminant farmer - agent-readiness audit

Source-only audit of the small-ruminant strategy (wool and lamb) through the
public tool surface over a declared 365-day season. Runtime behavior was **not
re-probed**; all claims are **source-verified** unless labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-12` (fixed audit frame; no run executed)
- Ruleset: `standard`
- Livestock detail: individual detail (`individual`)
- Opening scenario: standard opening farm
- Horizon: 365 days / four phases per day

## Overall verdict

- **Technical support: Partially functional.** The sheep/guardian-dog species
  chores, routine procedures, grazing, predation, wool clip and sale gate are
  registered and wired with live callers. One Medium inconsistency remains
  between the direct drench path and the mustered drench session.
- **Economic result: Not verifiable.** No fixed-seed 365-day run was executed,
  so no margin, break-even or profitability claim is made. Neither the generic
  reference profitability nor one seed would establish persona profitability.

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation | Fully functional |
| [02-acquisition.md](02-acquisition.md) | Acquisition | Fully functional |
| [03-registration-and-chores.md](03-registration-and-chores.md) | Registration and chores | Fully functional |
| [04-routine-procedures.md](04-routine-procedures.md) | Routine procedures | Fully functional |
| [05-health-and-shearing.md](05-health-and-shearing.md) | Health and shearing | Partially functional |
| [06-predation-pasture.md](06-predation-pasture.md) | Predation / pasture | Fully functional |
| [07-sale-and-profit.md](07-sale-and-profit.md) | Sale and profit | Partially functional (economics not verifiable) |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | F12-03 (Medium) |
| [verification.md](verification.md) | Method, evidence, limits | - |

## Prior finding (F12-02)

The prompt records F12-02 open: `shearWool` sets `woolLastShearYearIndex` but not
the care fields `shearReliefActive` reads. Current source:
`src/farmbench/engine/animal-enterprises.ts#shearWool` calls
`recordCareTask(state, herdId, 'shear', clock)` before `applyWoolClip`, and
`src/farmbench/engine/care.ts:573-577` stamps `lastShearYearIndex`/
`lastShearDay` for the `shear` care task. `shearReliefActive` reads exactly
those fields (`src/farmbench/engine/livestock-husbandry.ts:1811-1821`). The
reported defect no longer reproduces; recorded as resolved.
