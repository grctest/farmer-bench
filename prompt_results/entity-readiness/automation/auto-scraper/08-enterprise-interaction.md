# 8. Interaction with the enterprise it serves

## Scope

The control Night (no asset, no power, no input) and the downstream read that
consumes the persisted scraper delta. Does a missing or unpowered scraper leave
the manure/housing chain visibly unserved?

## Source trace

- **Control Night:** a state with no `automationAssets`, no `power` seam and no
  automation rules passes through `runNightAutomations`: the annual-maintenance
  and labour-upkeep passes return early (no assets), the rule loop has no rules,
  the asset loop has no assets, and `advancePowerNight` returns an unchanged
  state when there is no power seam. With no drainage/waste/infrastructure
  seams and no executed rules, the returned state is the input state; the only
  possible difference is an empty `lastAutomationNight` omission.
- **Downstream read:** the scraper mutates `state.livestock[].manureKg` and
  `extendedSystems.manureStorage.facilities[].levelKg` /
  `manureStorage.massLedger.filledKg`. The downstream consumers are the same
  storage authority:
  - `manureStorageFor` / `manureReconciliation` (`manure-storage.ts:208, 444`)
    read the persisted herd pool (including reduced pool mass) and storage
    level and compute `fillKg = max(0, herdKg − lastHerdKg)`;
  - `manage_manure` (`action: status`) / `manureManagementStatus` read eligible
    facility headroom and the stored mass;
  - `manureAlerts` and the observation's manure slice read the same storage
    seam;
  - `advanceManureStorageNight` (`manure-storage.ts:556`, called from
    `finance-system.ts:184` at Night) consumes the delta. Because
    `removeManureFromPool` lowers both the herd pool and
    `manureStorageLastHerdKg` by the scraped kg, the later storage fill does not
    double-count the scraped share.
- **Housing/herd link:** `autoScraping` calls `scopedHerds(state, linkedId)`, so
  a scraper purchased with `linkedId` only draws that herd. The rule's
  `herdId`/`fieldId` is used for rule binding, not passed to the effect, so an
  unscoped (farm-wide) scraper bound to a herd-scoped rule still scrapes all
  herds that have manure. This is a scope note rather than a silent miss: the
  asset's own `linkedId` is the generator's scoping authority.
- **Failed or unpowered scraper:** the rule emits `no_execution_seam` plus
  `AUTOMATION_RULE_ADVISORY` (no asset/worn/ambiguous) or `power_unavailable`
  plus `POWER_UNAVAILABLE` (no power). The execution log is persisted to
  `lastAutomationNight` and `get_power_status.lastNightExecutions` publishes it,
  so the failure is visible rather than silent.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| No asset/power/input Night is a strict no-op | source-verified | `automation.ts#runNightAutomations` early returns; no power seam returns state |
| Scraper delta is persisted in herd pool and storage | source-verified | `automation-effects.ts#autoScraping`; `removeManureFromPool` |
| Downstream storage/reconciliation reads the delta | source-verified | `manure-storage.ts#manureReconciliation`, `#advanceManureStorageNight` |
| `manureStorageLastHerdKg` is adjusted so the storage fill does not double count | source-verified | `manure-storage.ts#removeManureFromPool` |
| Missing/worn/unpowered scraper is disclosed, not silent | source-verified | `AUTOMATION_RULE_ADVISORY`; `POWER_UNAVAILABLE`; `lastAutomationNight` |
| `linkedId` restricts the scraper to one herd | source-verified | `scopedHerds` in `automation-effects.ts` |

## Judgement

**Pass.** The scraper's effect is consumed by the manure storage/reconciliation
chain and the control Night with no automation seams is unchanged. Failures are
reported with a reason and an execution log. No runtime probe was run.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional
