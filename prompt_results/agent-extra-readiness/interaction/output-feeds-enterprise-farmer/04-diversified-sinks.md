# Stage 4 — Diversified sinks

**Status: WORKS (framing caveat).** `applyDigestate` consumes a real lot; field-to-energy
is a field conversion, not an inventory sink. *Evidence: source-verified.*

`src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (1092) calls
`consumeInventoryQuantity` at 1144, so digestate is consumed exactly once and its soil
effect posts once. `convertFieldToEnergy` (559) records an `energyUse` seam on the field
plus a NAV structure and decommissioning liability — it consumes **no** inventory lot and
creates no phantom lot. `lat.md/enterprise-economics.md#Final energy settlement guards`
explicitly calls `creditStandalonePowerSurplus` advisory-only with no posting caller.
(committed-artifact + source-verified.)

Caveat (LOW): the prompt's "field-output sink / phantom lot" framing does not match this
mechanic. No source fix needed; correct the persona wording or add a separate
harvest-lot→energy tool if a true sink is required.
