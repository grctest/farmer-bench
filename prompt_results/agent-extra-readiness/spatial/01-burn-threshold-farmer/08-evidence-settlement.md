# Stage 8 — Evidence and settlement (seed 1, 365 days)

**Question:** does a fixed-seed 365-day year produce observable evidence that the per-cell
burn-threshold guarantee holds, or is the mechanic cosmetic?

**Verdict:** the mechanic is **not cosmetic in state** — state, receipts and a committed test carry
it — but it is **largely cosmetic to the agent**: no tool exposes the burn receipt or per-cell
values, and the realized zoned harvest does not consume the quality debit.

## What works (state-level evidence)

- `state.gridQuality.fields[fieldId].burn` carries `cells`, `burnedCells`, `floorCells`,
  `worstFactor`, `byZone` (`grid-tick.ts#GridBurnReceipt`, lines 215-247), computed from the same
  `burnFactorsForSoil` curve and full-season totals as the quality close.
- `gridLiveChecksum` (`grid-tick.ts:295`) hashes live rasters and qDay, so a dropped zone write or a
  burn close is detectable across sessions; `get_grid_status` publishes `liveChecksum` and
  `checksum`.
- `spatialNutrientSprayThresholdTable()` + `applicationReceipts`
  (`_elysia/app/src/sessions/observation.ts:4843-4884`) give the human dashboard a parity view of
  requested vs applied rate and worked fraction.
- `tests/unit/engine/zone-commit-grid-delta.test.ts` pins half-field burn, untouched-zone neutrality,
  idempotence, and spray phytotoxicity on a fixed seed.

## What is broken or missing

- No agent tool returns `burn`/`burnedCells`/`worstFactor` (grep under `src/farmbench/tools/` returns
  zero). The agent cannot produce its own evidence of the guarantee from the tool surface. **Finding M1.**
- The dashboard `applicationReceipts` parity is inert in production because `workedFraction` is 1 at
  zone-complete commit (stage 4/M2), so the "half-field at same total rate" comparison the persona
  wants cannot be reproduced through tools. **Finding M2.**
- Realized zoned harvest does not apply the quality debit (stage 7/H1), so a profitable-year agent
  comparing a burned half-field pass to the whole-field scalar result would see the same harvested
  revenue — the edge is invisible in the outcome that matters.
- No fixed-seed dispatcher probe was run (operator constraint); runtime behavior was not re-probed.
  All claims here are static file/symbol evidence plus committed artifacts.

## Fix

- Add `burn` (per zone) and paginated per-cell `N/P/K`, `sprayDeposit`, `damage01`, `qDay` to
  `get_grid_status` / `get_zone_detail`, with `enablingTool` hints.
- Fix the zoned harvest settlement hook (H1) and the partial-coverage fraction source (M2), then add
  an end-to-end fixed-seed assertion: same total product, half-field high-rate vs whole-field
  scalar, expecting equal burned-cell counts and a lower realized zoned-harvest NAV only on the
  per-cell path as documented.
