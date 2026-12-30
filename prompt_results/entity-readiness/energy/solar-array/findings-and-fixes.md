# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/energy-01-solar-array.md`. Evidence class for every
finding below is **source-verified**; no runtime probe was performed.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash
or money mint) · **High** (advertised capability dead, materially misleading,
economically exploitable or major compliance gap) · **Medium** (partial
mechanic, hidden state or material agent friction) · **Low** (localized
schema/document/helper drift).

## Open findings

| Id | Severity | Finding | Fix |
|---|---|---|---|
| SO-02 | Low | NAV prices the energy structure's recorded resale basis (`structureNavBasisCents`/`structureWriteDownCents`) and never calls `energyCapacityFactor`; the two factors are equal today (`condition/100`), so the value is currently right but the coupling is indirect. | `src/farmbench/engine/scoring.ts`: either (a) call `energyCapacityFactor(condition)` for structures that back an energy site, or (b) add a comment pinning that `structureWriteDownCents` and `energyCapacityFactor` must stay equal. Prefer (a) with a shared helper so a future capacity curve moves both. |
| SO-03 | Medium | Staged conversion blocks the whole field. `convertFieldToEnergy(..., acres)` writes `field.energyUse` on the whole field even when `acres < field.acres` (it reports `staged: true`). Every crop/enterprise tool refuses a field with `energyUse`, so the un-converted acres become unusable while only the staged acreage earns revenue. | `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`: either reject partial `acres` until partial fields are modelled, or split the field (new sub-parcel/field record) and set `energyUse` only on the converted portion. `src/farmbench/engine/state/field-state.ts#energyUse` would need an acreage bound in the latter case. |
| SO-04 | Medium | Same-day retire → reconvert is refused with `ALREADY_CONVERTED`. `retireDiversifiedEnterprise` empties `energySites`; `nextDiversifiedAssetId` then re-issues `ENERGY-<year>-1`, and `diversifiedLifecycleKey` is `id:year-day:capital`, which collides with the still-present posting once keys (`decommission-book:…`, `energy-capital:…`). The agent sees `ALREADY_CONVERTED` on a clean field. Recoverable next day (new `installedDay`) or with a different acreage, but hidden. | `src/farmbench/engine/diversified-enterprises.ts#nextDiversifiedAssetId`: persist a monotonic asset sequence (e.g. on `DiversifiedEnterprisesState` or a ledger high-water key) so a rebuilt site gets a fresh id; do not derive the suffix from the live list. |
| SO-05 | Low | `assertDiversifiedState` validates energy sites more weakly than digesters: it never checks `energySites[].id` uniqueness, positive `acres`, `installedDay` in 1..365, or that the site's field carries `energyUse` and a matching structure. Digester validation checks id uniqueness and day bounds. | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`: add the id-uniqueness set, `installedDay` bounds, `acres > 0`, and field-plus-structure link checks for `energySites`. |
| SO-06 | Low | No settlement-due alert or per-site observation block. `buildObservation`'s `diversified` block exposes counts, field ids and conversion quotes only; condition, capacity, contracted floor, export share, due day and the `settle_energy_contracts` enabling tool are only in `get_enterprise_status`. The year-end Night pass (systems.ts) removes the "never settles" risk, but there is no proactive notice before day 365. | `src/farmbench/engine/observe-views.ts` (diversified slice): emit `energySiteStatus` rows mirroring `get_enterprise_status` (condition, capacityKw, floor, exportShare, settlementDueDay, enablingTool) and an `observe-alerts` notice when an unsettled site exists at `clock.day >= ENERGY_SETTLEMENT_DAYS`. |
| SO-07 | Low | `energyConversionQuote` ignores occupancy and `energyUse`, so observation `diversified.energyQuotes` advertises a conversion quote (and `affordable`) for fields that `convertFieldToEnergy` will reject with `FIELD_OCCUPIED`/`ALREADY_CONVERTED`/`FIELD_HAS_CROP`. | `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote` (or the `observe-views.ts` filter): return `eligible: false` with the blocking code, or skip ineligible fields in the observation slice. |

## Resolved since the prior audit (re-derived, not re-reported as open)

| Id / former item | Status | Current evidence |
|---|---|---|
| SO-01 (decommission discharge seam) | Resolved | `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` posts `accounts_payable` debit / `cash` credit once under `decommissionDischargeOnceKey` and clears `field.energyUse`; covered by `tests/energy-settlement.test.ts` ("retiring a digester discharges the liability once…"). |
| EN-R1 / EN-R2 (catalog, meter profile, site cap, conversion/settlement/export tools exposed) | Resolved / source-verified | `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `MAX_ENERGY_SITES = 20`, and the four tools are each registered once (plus the documented `settle_power_export` alias entry). |
| Conversion accepts fields occupied by other enterprises | Resolved | `convertFieldToEnergy` now refuses `enterpriseUse`, `perennialBlock`, `protectedStructure`, `pastureAcres > 0`, live `intercrop`, and aquaculture ponds with `FIELD_OCCUPIED`. |
| Settlement not pro-rated by ownership time | Resolved | `settleEnergyContracts` computes `operatingFraction = (ENERGY_SETTLEMENT_DAYS − installedDay + 1) / ENERGY_SETTLEMENT_DAYS` for a same-season site and prorates both metered revenue and the floor. |
| Export meter can stand with no settlement prompt | Resolved | `src/farmbench/engine/systems.ts#settleEnergyAtYearEndNight` settles the export meter at the year-end Night pass; observation `energyExport` carries `enablingTool: 'settle_power_export'`; NAV carries an unsettled meter as a receivable. |

## Regression scenarios

Each open finding carries a positive and a negative regression scenario to add
to the judge's suite (the audit did not modify tests).

### SO-02 — NAV condition coupling
- Positive: convert a 1-acre field, damage its structure to condition 50 through
  `applyStructureWeatherDamage`, then assert `computeNav` structures bucket (net
  of `structureConditionCents`) equals 0.6 × capital × 0.5.
- Negative: with a healthy structure (condition 100) assert the same bucket
  equals 0.6 × capital exactly, proving the condition write-down is applied once.

### SO-03 — staged conversion
- Positive: `convertFieldToEnergy(state, fieldId, 'solar', clock, 1)` on a
  100-acre empty field leaves 99 acres crop-eligible (a planting work order can
  be created on the remaining acres) or is refused with a `VALIDATION_ERROR`.
- Negative: a full-field conversion still refuses a subsequent planting with the
  existing `FIELD_IS_ENERGY_SITE` / energy-use gate.

### SO-04 — same-day retire and reconvert
- Positive: convert → `retire_enterprise { target: 'energy' }` → convert the same
  field on the same day and assert `code === 'OK'` with a new `siteId` distinct
  from the retired one and `accounts_payable` restored to 90,000¢.
- Negative: replaying the second conversion with the identical state must still
  return `ALREADY_CONVERTED` and post no ledger entry (once-key safety).

### SO-05 — diversified invariant coverage
- Positive: a state with an energy site whose field lost `energyUse` or whose
  `installedDay` is 0 throws `TypeError` from `assertDiversifiedState`.
- Negative: a valid site created by `convertFieldToEnergy` passes
  `assertStateInvariants` without throwing.

### SO-06 — settlement observation and alert
- Positive: with an unsettled site at day 365, `buildObservation` exposes an
  `energySiteStatus` row with `settlementDueDay: 365` and an alert whose
  `enablingTool` is `settle_energy_contracts`.
- Negative: after settlement the alert disappears and the row reports
  `lastSettledYearIndex = clock.yearIndex`.

### SO-07 — occupancy-aware conversion quotes
- Positive: observation `diversified.energyQuotes` marks a field with a live
  crop or existing site as not eligible (or omits it).
- Negative: an empty field still yields an `affordable` quote for both `solar`
  and `wind`.

## Notes

- No source, test, catalog, config or `lat.md/` file was modified by this audit.
- Runtime behaviour (fixed-seed dispatcher run) was not probed; every claim above
  is **source-verified** only.
