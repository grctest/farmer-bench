# Stage 6 - Grain-only smoke damage

## What works (source-verified)

- `src/farmbench/engine/bin-entry.ts#recordBinEntry` applies a loss above `BIN_DUST_FIRE_LOSS_THRESHOLD` (60), taking 10% of lot value and 2% of bushels and regrading the lot `smoke_damaged`, with at most 40 retained records (`lat.md/environmental-systems.md#Worker safety`).
- That path is specific to grain bins and confined-space entry.

## Gaps for an agent

- **No honey equivalent**: there is no analogous smoke-damage regrade for honey lots from a smoke event; the apiary path uses taint percentage instead, which is reasonable, but it means a smoke-damaged honey lot cannot be labelled or disposed in the same way as grain (Low - the prompt explicitly asks to confirm this).
- The grain path is entry-triggered, not weather-triggered, so a wildfire does not by itself smoke-damage stored grain (Low).

## Verdict

**Confirmed grain-only**, with honey handled by the separate taint share.
