# Stage 6 — Sale (Partially functional)

Collect enforces the unified milk gate; sale clamps temperature so its temperature block cannot fire.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=collect product=milk unit=kg`, `sell_product product=milk` registered |
| Executed | Pass | source-verified | collect calls `milkAndBlock` with persisted `herd.tankTempC` (`registry-livestock.ts:1285-1295`); sale calls it with `Math.min(milkTankTempC,TANK_TEMP_SAFE_MAX_C)` (`registry-livestock-sales.ts:763-773`) |
| Effective | Fail | source-verified | sale's `!tankCoolingOk` temperature block is unreachable because the input is clamped to the safe max (MC-01) |
| Settled | Pass | source-verified | `tankDumpShare` applied once on collect; cash/ledger post once; lot lineage |

## Trace

`milkAndBlock` blocks on `TEMPERATURE`, withdrawal, antibiotic screen and SCC. At sale, `registry-livestock-sales.ts:773` clamps the head-weighted temperature to `TANK_TEMP_SAFE_MAX_C`, so the temperature predicate is always false. `unit=kg` conversion and caller `tankTempC` handling are otherwise accepted; no double pricing found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Collect enforces temperature | source-verified | `registry-livestock.ts:1280-1295` |
| Sale clamps temperature | source-verified | `registry-livestock-sales.ts:773` |

Finding MC-01 (high). No runtime probe.
