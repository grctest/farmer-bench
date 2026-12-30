# Stage 12 — Profit, invariants and repeatability

## Verdict

**Partially functional (not economically verified).** The mechanics needed for a repeatable zoned
season are present and invariant-guarded, and the guard paths fail safely in source. No fixed-seed
season was executed, so technical support and economics are reported separately and neither is
claimed as a runtime success.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Invalid zone count rejected | `advanced-systems.ts#parseZoneDefinitions` | source-verified | `zoneCount < 1 || > 6` → `VALIDATION_ERROR`; `assertFieldZones` also throws |
| Out-of-range potential rejected | `parseZoneDefinitions`, `assertFieldZones` | source-verified | `yieldPotentialPct < 0 || > 200` → `VALIDATION_ERROR` |
| Acre mismatch rejected | `parseZoneDefinitions` | source-verified | `INVALID_ACRES` when sum exceeds field + tolerance |
| Blocked zone spray refused | `work-order-label-checks.ts#checkZoneSprayBlocks` | source-verified | returns `LABEL_VIOLATION` with per-zone `blocks` |
| Failed commit non-destructive | `advanced-systems.ts#defineManagementZonesTool.invoke` | source-verified | returns original `state` |
| Zone soil persists across seasons | `crop-zone-commit.ts#writeZonePlots`, `createFieldZones` | source-verified | `zoneSoils` persists, but re-plan resets it (F-01) |
| Zone history persists across seasons | `field-history.ts#withFieldZoneHistories`, `crop-zones.ts#appendZoneHistory` | source-verified | `zoneHistories` and `zone.priorCropHistory` retained; re-plan drops `priorCropHistory` (F-03) |
| Zone invariants survive tick/year | `invariants-advanced-systems.ts#assertRealismContracts`, `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified | check every Night close and snapshot read |
| NAV no double count | `realism/zone-nav.ts#zoneCropValues`, `scoring.ts#cropAssetValues` | source-verified | zone stands replace field stand |
| Technical vs economic separation | — | source-verified | technical support is strong; economics requires an executed run |

## End-to-end trace

- **Public tools / actions / schemas** — one full loop: `define_management_zones` → `plant_field`
  (zoned) → `spray_field` (zoned) → `harvest_field` (zoned) → `sell_spot`/`settle_elevator` →
  `activate_work_order`/`end_day`. All are registered, open in the interactive phases and accept
  the zone arguments.
- **Registration and availability predicate** — all entries are provider-visible; the phase and
  round budgets in `invokeToolCore` bound each day's actions.
- **Handler** — zone commit, zoned planting/spray/harvest, and sale enumeration all resolve from
  persisted state; `settleElevator` ignores caller prices and uses the realized price.
- **Engine mutation** — createFieldZones writes zones/zoneSoils/zoneHistories; planting writes
  per-zone stands; harvest mints per-zone lots; sale posts ledger cash.
- **Scheduler / Night caller** — `runTick` runs the canonical systems in order and
  `assertStateInvariants` at the Night close; `renewLeasesOnNoticeDay`, `settleDueCropShare`,
  `expireRentRenegotiations` and `advanceDrainageNight` are all in the Night path.
- **Persisted state and invariants** — `FarmState` fields above; the invariants re-check zone
  bounds, history caps and the drainage bounds every Night.
- **Observation / alert** — `buildObservation` publishes the zone model; `zoneBriefingAlerts`
  and the lease-notice deadlines give the next enabling tool.
- **Ledger / NAV settlement** — zone lots settle once at sale; `computeNav` / `computeDetailedNav`
  price zone stands and post cash exactly once per transaction.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | source-verified (`runtime-probed` not performed) |
| Effective | partial — see F-01/F-02/F-03 |
| Observable | pass |
| Settled / durable | pass (invariants and snapshot round-trip) |
| Repeatable / economical | **not verified** — no fixed-seed 365-day run executed |

## Technical vs economic result

- **Technical support:** strong. A full zoned season path exists and every reject path (bad
  count, bad yield potential, acre mismatch, blocked zone spray, unknown field/zone) fails
  safely without mutating state.
- **Economic result:** unknown. No executed `realism_v1` 365-day season on `F-001` was run; no
  profitability or loss claim is made. The known defects reduce the economic fidelity of the loop
  (zone soil not priced in NAV; per-zone spray caps not persisted; re-plan history reset).

