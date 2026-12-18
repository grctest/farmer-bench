# Findings and fixes — solar array (`solar`)

Ranked Critical / High / Medium / Low. Every finding is **source-verified** (current source read this audit) or explicitly marked economic/source-derived. Each names the exact source authority to change and a paired positive/negative regression scenario. No runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| SO-CONVERT-OCCUPIED | Medium | Source-verified (open) | Conversion accepts fields occupied by other enterprises |
| SO-STAGED-BLOCK | Medium | Source-verified (open) | A staged conversion blocks the whole field |
| SO-SETTLE-TIMING | Medium | Source-verified (open) | Settlement is not pro-rated by ownership time and has no deadline alert |
| SO-EXPORT-PROMPT | Medium | Source-verified (open) | A credited export meter stands as a receivable with no settlement alert |
| SO-NAV-CAPACITY | Low | Source-verified (open) | NAV prices condition-adjusted resale, not `energyCapacityFactor` |
| SO-CAP-HINT | Low | Source-verified (open) | `RECORD_CAP_EXCEEDED` carries no recovery hint |
| SO-ECON-HORIZON | Low | Source-derived (economic; not runtime-probed) | One-season NAV delta is negative; payback exceeds the horizon |

## Resolved since prior audit

Verified in current source; **not re-reported as open**:

- **SO-01 (decommission discharge)** — resolved. `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` now discharges each asset's own booked liability once behind `decommission-discharge:` (`decommissionDischargeOnceKey`), posts disposal proceeds from condition-adjusted resale once, refuses with `INSUFFICIENT_FUNDS` when cash + proceeds cannot cover the payable, removes the site and structure and clears `field.energyUse` (lines 1407–1547).
- **EN-R1 / EN-R2 (catalog + tool exposure)** — source-verified in current code. `ENERGY_TECHNOLOGIES`/`ENERGY_ECONOMICS`/`ENERGY_METER_PROFILES`/`MAX_ENERGY_SITES` are single exported authorities, and `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export` (+ registered alias `settle_power_export`), `settle_power_export` alias, `get_enterprise_status`, `get_power_status` and `retire_enterprise` each appear once in the registry with complete schemas (the conversion and retirement tools carry hand-written closed schemas). No duplicate/shadow registration was found.
- **Runtime re-probe** — skipped by operator instruction; the prior report's historical items were re-derived from source, not from committed artifacts.

## SO-CONVERT-OCCUPIED — Conversion accepts fields occupied by other enterprises

**Severity:** Medium. **Evidence:** source-verified.

**Claim.** `convertFieldToEnergy` refuses only `field.cropStand` (`FIELD_HAS_CROP`) and `field.energyUse` (`ALREADY_CONVERTED`). It does not check `field.perennialBlock`, `field.enterpriseUse` (conservation easement), `field.protectedStructure`, `field.intercrop`/`coverGrazingPaddock`, an aquaculture pond on the field, or a conservation-restricted lease covering the field. `src/farmbench/engine/agronomy.ts#createAgronomySystem` skips crop development for `energyUse`, `cropFullyCommittedForField` (`enterpriseUse`), pond fields and conservation-lease fields; converting over those seams silently displaces the other enterprise's crop use. Source: `diversified-enterprises.ts#convertFieldToEnergy` lines 683–705; `field-state.ts#FieldState` lines 222–249; `agronomy.ts` lines 1245–1252, 1332–1338, 2093–2094.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`: extend the pre-posting gate immediately after the `field.energyUse` check with a field-occupancy predicate that returns a specific, non-destructive code (e.g. `FIELD_ENTERPRISE_CONFLICT`) and `data: { conflictingEnterprise, enablingTool }` when any of the seams above is present. Add the new code to `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` so it does not classify as `HARNESS_ERROR`.

**Regression scenarios.**
- Positive: a field carrying `perennialBlock`, `enterpriseUse: 'conservation_easement'`, a pond or `protectedStructure` is refused, the conflicting enterprise is named, and no ledger posting or `energyUse` is written.
- Negative: a genuinely empty field still converts and books capital + decommission exactly once.

## SO-STAGED-BLOCK — A staged conversion blocks the whole field

**Severity:** Medium. **Evidence:** source-verified.

**Claim.** `energyConversionQuote` and `convertFieldToEnergy` prorate capital, `capacityKw`, `annualRevenueCents` and structure `capacity` to `convertedAcres`, but the `energyUse` seam written to the field carries no acreage and `createAgronomySystem` skips the entire field whenever `energyUse !== undefined`. A 1-acre stage on a 10-acre field therefore removes all 10 acres from crop development. Source: `diversified-enterprises.ts#convertFieldToEnergy` lines 709–745, 785–793; `agronomy.ts` lines 1332–1338 and 2093–2094; `field-state.ts#FieldState` `energyUse` shape lines 239–243.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`: persist `acres: convertedAcres` on `field.energyUse` and extend `src/farmbench/engine/state/field-state.ts#FieldState`'s `energyUse` type. Then change the skip predicates in `src/farmbench/engine/agronomy.ts#createAgronomySystem` (and the zone tick at ~2093) to skip only the converted acreage (or, if partial-field skip is not representable, refuse staging with a named code and keep whole-field conversion only).

**Regression scenarios.**
- Positive: after a 1-acre stage on a 10-acre field, crop GDD/pest pressure still advance on the remaining 9 acres and the metered site earns only 1 acre of generation.
- Negative: a full-field conversion still blocks all crop development and settlement is unchanged.

## SO-SETTLE-TIMING — Settlement is not pro-rated by ownership time and has no deadline alert

**Severity:** Medium. **Evidence:** source-verified.

**Claim.** `settleEnergyContracts` gates only on `clock.day >= ENERGY_SETTLEMENT_DAYS` (365) and `lastSettledYearIndex !== clock.yearIndex`; a site installed on day 360 still receives the full 365-day `solarMjSeasonTotal` and the full floor. The engine has no Night caller for settlement, and neither `observe-alerts.ts#namedDeadlines` nor `#enterpriseAlerts` emits a deadline/alert naming `settle_energy_contracts`; only the passive `get_enterprise_status` read exposes `settlementDueDay` and `enablingTool`. Within a 365-day horizon an agent that never calls the tool banks nothing. Source: `diversified-enterprises.ts#settleEnergyContracts` lines 896–1080; `diversification.ts` order 132 tool; `observe-alerts.ts#namedDeadlines` lines 590–707 and `#enterpriseAlerts` lines 1841–2029.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`: prorate `seasonSolarMj` and the contracted floor for a site by owned days (`clock.day − site.installedDay + 1` over `ENERGY_SETTLEMENT_DAYS`) when `installedYearIndex === clock.yearIndex`. In `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (or `#enterpriseAlerts`), push a named deadline at `ENERGY_SETTLEMENT_DAYS` with `enablingTool: 'settle_energy_contracts'`, `amountCents` from the site floor, `basis: 'persisted-settlement-input'`, and dedupe by `site.id:yearIndex`.

**Regression scenarios.**
- Positive: a site installed on day 300 receives ~66/365 of a full-year site's revenue, and a deadline alert naming `settle_energy_contracts` appears inside the 60-day horizon before day 365.
- Negative: a site owned from day 1 receives the full amount and, once `lastSettledYearIndex` is stamped, no alert is emitted and a second call returns `ALREADY_SETTLED` with no posting.

## SO-EXPORT-PROMPT — A credited export meter stands as a receivable with no settlement alert

**Severity:** Medium. **Evidence:** source-verified.

**Claim.** `settleEnergyContracts` credits `exportKwh` onto `extendedSystems.power.exportMeterKwh` and bumps `exportCreditSequence`; `powerExportQuoteCents` turn that balance into a credit and `settlePowerExport` pay it once per (year, sequence). But no observation path raises an alert/deadline when `exportMeterKwh > 0`: `enterpriseAlerts` has no power-export case, `namedDeadlines` has no power-export row, and `domainObservationAlerts` only covers outage/fuel. `get_power_status` discloses `exportQuote` and `enablingTool: 'sell_power_export'`, but that is a passive read, not a prompt. This is the standing energy claim that can never settle if the agent does not discover the read. Source: `power-system.ts#creditPowerExportMeter` lines 524–565, `#powerExportQuoteCents` 598–618, `#settlePowerExport` 632–757; `observe-alerts.ts#enterpriseAlerts` 1841–2029; `operations.ts#get_power_status` 976–1043.

**Fix.** `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`: when `exportMeterKwh > 0` and `lastExportSequence !== exportCreditSequence`, push an alert with `id: 'power:export:<year>:<sequence>'`, `amountCents: powerExportQuoteCents(state).creditCents`, `deadlineDay: min(365, clock.day + N)`, `basis: 'persisted-settlement-input'`, `enablingTool: 'sell_power_export'`. Mirror the same amount/deadline into `src/farmbench/tools/registry/operations.ts#get_power_status` result data (it already exposes `exportQuote`). Do not post cash from the alert.

**Regression scenarios.**
- Positive: a meter balance of 7,446 kWh raises one alert naming `sell_power_export` with a 59,568¢ credit and a deadline; after settlement the alert disappears.
- Negative: a zero meter balance or a settled `lastExportSequence === exportCreditSequence` raises no alert and `settlePowerExport` still returns `NO_POWER_EXPORT` / `ALREADY_SETTLED` respectively.

## SO-NAV-CAPACITY — NAV prices condition-adjusted resale, not `energyCapacityFactor`

**Severity:** Low. **Evidence:** source-verified.

**Claim.** `energyCapacityFactor` is read only for settlement, `energyPaybackYears` and status (`diversified-enterprises.ts` lines 405, 955, `diversification.ts` lines 493). `computeNav`/`navAssetTotalCents` price energy sites through the generic structures bucket (`structureNavBasisCents` reads `fullResaleValueCents` or `resaleValueCents`), and `diversifiedDisposalProceedsCents` deliberately spends the condition-adjusted resale once with no second capacity-factor haircut. A site derated by storm damage therefore loses NAV through condition→resale, but never through the metered capacity factor specifically. Source: `scoring.ts#structureNavBasisCents` lines 426–458, `#navAssetTotalCents` ~790, `#outstandingObligationsCents` 1554–1585; `diversified-enterprises.ts#diversifiedDisposalProceedsCents` 468–475; `infrastructure-assets.ts#applyStructureWeatherDamage` 1307–1365 with its live caller at `events.ts` 1189–1195.

**Fix.** Decide the intended authority explicitly. If resale is authoritative (current design), close this as documentation-only: state in `lat.md/scoring.md` that `energyCapacityFactor` is settlement-only and resale is the single condition-adjusted NAV basis — this audit does not modify docs. If capacity must reach NAV, `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` should write `fullResaleValueCents` at full condition and `src/farmbench/engine/scoring.ts#structureNavBasisCents` should apply `energyCapacityFactor(structure.condition)` exactly once for energy-site structures, replacing the direct condition write so wear is not double-counted.

**Regression scenarios.**
- Positive: a site at 50% condition carries ~half the structure NAV of a 100% site under the capacity-factor basis and recovers on repair.
- Negative: under the documented resale basis, a healthy full-condition site's NAV is unchanged and a stormed site's NAV falls exactly once through the resale write-down.

## SO-CAP-HINT — `RECORD_CAP_EXCEEDED` carries no recovery hint

**Severity:** Low. **Evidence:** source-verified.

**Claim.** The `MAX_ENERGY_SITES = 20` gate returns bare `{ ok: false, code: 'RECORD_CAP_EXCEEDED' }` with no `data`, so the agent is not told that `retire_enterprise` can free a slot. Other conversion rejections (`FIELD_HAS_CROP`, `INSUFFICIENT_FUNDS`) do name enabling tools. Source: `diversified-enterprises.ts#convertFieldToEnergy` lines 705–708; `diversification.ts` order 137 registers `retire_enterprise`.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`: return `data: { cap: MAX_ENERGY_SITES, enablingTool: 'retire_enterprise' }` with `RECORD_CAP_EXCEEDED`.

**Regression scenarios.**
- Positive: with 20 sites, conversion is refused and the response names `retire_enterprise`; after retiring one site, conversion succeeds.
- Negative: with 19 sites, conversion is not refused and no `retire_enterprise` hint is emitted.

## SO-ECON-HORIZON — One-season NAV delta is negative; payback exceeds the horizon

**Severity:** Low (economic observation, source-derived; **not** a runtime claim). **Evidence:** source-derived arithmetic.

**Claim.** At 1 acre, annual generation ≈ 12 kW × 0.8 × 15.3 MJ × 365 / 3.6 ≈ 14,892 kWh; 50% export and 50% contracted at 8¢/kWh ≈ 119,136¢/yr, just under the 120,000¢ catalog figure. `energyNavDeltaCentsPerAcre` = 540,000 + 120,000 − 900,000 − 90,000 = −330,000¢. Capital payback (~7.6 yr, ~8.3 yr including decommission) exceeds the 365-day horizon, so a one-season profit-maximising agent is never repaid for a conversion. Source: `diversified-enterprises.ts#ENERGY_ECONOMICS`, `#ENERGY_METER_PROFILES`, `#ENERGY_CONTRACTED_FLOOR_SHARE`, `#ENERGY_GRID_EXPORT_SHARE`, `#energyNavDeltaCentsPerAcre`, `#settleEnergyContracts`; `power-system.ts#POWER_BUY_CENTS_PER_KWH`, `#POWER_EXPORT_CENTS_PER_KWH`.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS.solar` (and `#DIVERSIFIED_RESALE_SHARE`): either raise revenue/resale so the one-season NAV delta is non-negative, or keep the long-lived-asset calibration and stop advertising conversion as a this-year profit lever in `lat.md/enterprise-economics.md` (docs are out of scope for this audit). This is a calibration/economic-expectation fix, not a core-loop blocker.

**Regression scenarios.**
- Positive: with adjusted constants, a full-generation 1-acre site has one-season NAV delta ≥ 0 and `energyPaybackYears` ≤ horizon.
- Negative: with current constants, one-season NAV delta is −330,000¢/acre and payback exceeds 365 days (no runtime assertion).
