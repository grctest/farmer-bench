# Stage 4 - Shearing

## What works (source-verified)

- Shearing is a paid annual action (`shearWool` in animal-enterprises, with `husbandry_task shear` honouring the same `woolLastShearYearIndex` gate), producing a saleable wool lot.
- `shearReliefActive(herd, clockOrdinal)` reports an active clip window, and the fly penalty is lower for shorn sheep in `programmePenalties` (shorn 0.15 versus the species band, and zero fly mortality), with a notice.
- `SHEAR_HEAT_RECOVERY_SHARE` (0.5) prices heat recovery when shorn, and `SHEAR_HEAT_RELIEF_MONTHS` is read by the shear tool advisory.

## Gaps for an agent

- Shearing is once per crop year and the relief months are advisory only in the tool; the actual heat/fly relief is binary "shorn this year", not a decaying fleece-growth curve (Low).
- No readout shows the wool value versus the relief value to choose the timing (Low).

## Verdict

**Functional**: shearing delivers real heat and fly relief plus a wool lot.
