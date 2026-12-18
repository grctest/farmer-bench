# Stage 6 - Grain-only smoke damage

## What works (source-verified)

- `src/farmbench/engine/bin-entry.ts#recordBinEntry` (lines 344-441) applies a
  loss above `BIN_DUST_FIRE_LOSS_THRESHOLD` (60): it removes
  `BIN_DUST_FIRE_QUANTITY_LOSS_SHARE` of the quantity, posts a losses/inventory
  ledger entry, regrades the lot `smoke_damaged` and keeps at most
  `MAX_BIN_ENTRIES` records. That path is specific to grain-bin entry and the
  confined-space dust/fire hazard (`lat.md/environmental-systems.md` line 49).
- Honey has a separate, priced quality path instead of a bin regrade: taint
  feeds `honeyGrade` and the 1 / 0.9 / 0.72 / 0.4 multipliers
  (`apiary-quality.ts` lines 169-220), which harvest and sale both consume
  (`registry-apiary-harvest.ts` lines 252-289;
  `registry-livestock-sales.ts` lines 649-650, 1550-1552).

## Gaps for an agent

- **No honey analogue** (previous L1, still present). There is no
  smoke-damage label or disposal path for a honey lot; the apiary path only
  grades by taint percentage. `GRADE_DISCOUNTS` does carry `smoke_damaged: 0.35`
  (`src/farmbench/engine/grade-discounts.ts` line 45) but nothing stamps a honey
  lot with it. This is a defensible design choice, but it means honey cannot be
  quarantined or disposed the way grain can.
- The grain path is entry-triggered, not weather-triggered: a wildfire event by
  itself does not smoke-damage stored grain (`recordBinEntry` is called from the
  bin-entry tool, not the events system).

## Verdict

**Confirmed grain-only**, with honey handled through the separate taint share.
Unchanged by the remediation.
