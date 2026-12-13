# Stage 5 - Neighbour exposure

Question: does downwind distance and direction drive a neighbour exposure and complaint risk signal?

## Path (`community.ts#driftComplaintRisk`)

For each neighbour passing `neighbourIsDriftExposed`:

- sensitivity: water body 1, sensitive crop or beekeeper 0.9, farm 0.7, town 0.5;
- proximity: `1 / (1 + distanceKm^2)`;
- alignment: `max(0, cos(bearing - downwind))` where `downwind = (windDirectionDeg + 180) % 360`, or 0.5 when direction is unknown;
- wind factor: `min(1.5, windMs / 5)`;
- contribution: `0.6 * sensitivity * proximity * (0.4 + 0.6*windFactor) * alignment`.

Total is capped at 0.9 and rounded to three decimals.

## What works

- Continuous in wind speed, direction and distance - not a binary gate.
- Only drift-exposed neighbours count: food bank and co-op are excluded, farms only when the sprayed crop matches, towns and water bodies included.
- Distance uses a smooth `1/(1+d^2)` falloff.
- The result feeds both the booking decision and the complaint settlement probability.

## Problems

- **WD-01 - wind convention.** The `+180` here means the risk peaks opposite to `driftDepositionFactor`, which compares the bearing directly with the documented "toward" direction. `windTowardSensitiveFromBearing` shares the `+180`.
- **Nonzero calm baseline.** At `windMs = 0` the wind factor is 0 but the `(0.4 + 0.6*windFactor)` base keeps a 0.4 share, so a calm day still carries exposure risk (and deposition, same 0.4 base). This may be deliberate (inversion conditions are risky), but it is undisclosed and means wind speed is not the sole driver.
- **Distance is in km from a coarse neighbour record** while geometry elsewhere uses metres; the readout exposes km under a metres name (WD-05).

## Stage verdict

Continuous and directional: yes. Direction correct and consistent: no.
