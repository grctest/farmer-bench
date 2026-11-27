# Stage 6 — Damage settlement

**Question:** is flood damage applied to equipment and cold stores and reflected in NAV?

## What works

- `applyFloodAssetExposure` (`src/farmbench/engine/infrastructure-assets.ts:461-509`) debits `condition` and recomputes `resaleValueCents` from a stable `fullConditionValueCents` basis for every *unprotected* machine and structure, stamping `cause: 'flood'` and `stormDamagePct`. Those are real NAV inputs (see `lat.md/scoring.md#NAV and outcomes` and `lat.md/machinery-labor.md#Machinery wear`).
- The cash loss path posts balanced `losses`/`cash` entries and recomputes `finance.cashCents` from the ledger (`emergency-response.ts:433-465`), so neglect reaches cash as well as asset condition.
- Response costs post `repairs`/`cash` (`emergency-response.ts:360-388`); `respondToIncident` and `advanceIncidentsNight` both use `postLedgerEntry`/`accountBalanceCents`, keeping the ledger reconciled.
- `lat.md/environmental-systems.md#Environmental readiness integration` states that structure damage settles through the standard tick, which matches current source.

## What is broken / missing for an agent

- Damage magnitude is disconnected from the calibrated flood band (stage 2/5): `eventSeverityMagnitude` uses a fixed mapping, so NAV impact is not proportional to published inundation bands. The `lowlandYieldLoss`/`zeroTrafficabilityDays` bands in `CALIBRATED_EXTREMES.major_flood` never reach settlement (F-48-02).
- `applyFloodAssetExposure` applies a flat `MAX_FLOOD_EXPOSURE_DAMAGE_PCT * severity` to all exposed assets; there is no cold-store-specific loss or spoilage effect, even though cold stores are the persona's declared concern (F-48-06).
- No per-asset before/after NAV line is returned to the agent, so mitigation value is not auditable through a tool result.

## How to fix

Use `eventMagnitude('flood', severity)` and `extremeSeverityMidpoint('major_flood', ...)` as the single severity authority for `applyFloodAssetExposure`; add a cold-store spoilage debit keyed on `coldStore && !floodProtected`; and return `{ damagedIds, writeDownCents, navDeltaCents }` from the flood settlement so an agent can verify the effect of sandbagging.

**Docs:** `lat.md/scoring.md#NAV and outcomes`, `lat.md/environmental-systems.md#Environmental readiness integration`.
