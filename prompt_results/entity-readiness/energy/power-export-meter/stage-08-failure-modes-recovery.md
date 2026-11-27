# Stage 08 — Failure modes and recovery — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: codes registered | `tools/tool-codes.ts (GRID_DOWN, NO_POWER_EXPORT, ALREADY_SETTLED, SALE_REQUIRES_LIEN_RELEASE, PRECONDITION_FAILED, NOTHING_TO_SETTLE)` |

## Full implementation trace

**No meter.** `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` with `settle_energy_contracts`.

**Caller kWh/price.** No schema field; extra keys echoed in `ignoredArgs` and ignored by the engine.

**Duplicate.** `ALREADY_SETTLED` with meter balance and sequence disclosed.

**Grid outage.** `GRID_DOWN` → `PRECONDITION_FAILED`; meter untouched.

**Lien.** `SALE_REQUIRES_LIEN_RELEASE` with `release_lien`; no cash.

**Missing enabling tool.** `get_enterprise_status` and `get_power_status` expose the meter and the site prerequisite.

## Conclusion

Every rejection is specific, registered and non-destructive. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
