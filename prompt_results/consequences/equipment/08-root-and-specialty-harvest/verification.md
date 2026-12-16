# Verification - root and specialty harvest

## Source-derived checks (performed)

- `equipment.json`: potato harvester (150 hp, 2 ac/h, 35-day lead), beet
  defoliator/lifter (200 hp, 2.5 ac/h, 42-day lead), flower cutter (55 hp,
  2.4 m, 2.5 ac/h, 7-day lead, scope two flower crops); none opening.
- `machineCapabilityVerdict`: root-crop bound-lifter requirement; flower cutter
  requirement; grain header refused for flowers.
- `crop-quality.ts`: `rootHoldingWindowStatus`, `rootHoldingAlerts`,
  `rootFrostExposureLossPct`, `applyRootFrostExposure`,
  `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` exist.
- `infrastructure-assets.ts`: `flowerCoolingGate`, `flowerCoolerCapacityGate`.
- `flower-contract.ts`: `flowerCutWindowAllows`, `flowerHarvestReady`.
- `crop-zones.ts#assertFlowerCutRolloverReplay` pins the year-boundary cut replay.

## Positive/negative scenarios (source-derived)

- N: combine header on flower cut -> refusal. P: flower cutter -> allowed.
- N: hold flowers without a cooler -> `COOLING_REQUIRED`. P: cooler built ->
  holding allowed within capacity.
- N: hold roots past window -> rot multiplier; P: protected clamp -> lowest.
- N: beet order with 150 hp tractor -> hp refusal. P: 300 hp -> bind.

## Replay / year-boundary assertions

- Flower cut counters, lots, holding clocks and cooler state persist; the
  rollover replay guard prevents a duplicated cut settlement.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
