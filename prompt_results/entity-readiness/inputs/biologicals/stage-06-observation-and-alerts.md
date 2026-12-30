# 6. Observation and alerts

## Scope

Verify the status/scouting tools and `buildObservation` disclose inventory,
rate, window and the next enabling tool; a hidden expiry or empty inventory is
agent friction.

## Reality

- **`get_amendment_status`** (`src/farmbench/tools/registry/soil-amendments.ts:85`,
  phase `*`, read-only) returns for a field:
  - `records` (raw persisted `AmendmentRecord[]`, including `durationDays`,
    `untilYearIndex`, `overApplicationPenaltyCents`);
  - `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa` (live computed values);
  - `ignoredArgs` for unmodelled paging/zone keys.
  It does **not** return the allowed stage window, whether the field is
  currently in-window, the catalog price, or the current inventory.
- **`buildObservation`** (`src/farmbench/engine/observe.ts:5509`) includes
  `fieldDecisionProjection` (`observe-alerts.ts:3856`), whose `amendmentProfile`
  block (`observe-alerts.ts:4093`) publishes:
  - per-record `amendmentId`, `name`, `uptakeFactor`, `waterHoldingUplift`,
    `nitrogenCreditKgHa`, `appliedYearIndex`, `appliedDay`, `durationDays`,
    `elapsedDays`, `remainingDays`, `active`, optional
    `overApplicationPenaltyCents`;
  - `slotsUsed` / `slotsCap` (6);
  - combined `uptakeFactor` / `uptakeCap` (1.2);
  - `maxActivePerId` (2), `penaltyCentsPerAcre` (900);
  - `profiles` with each profile's `costCentsPerAcre`, uptake, water, N and
    `persistenceDays`.
- **Alerts.** `amendmentAlerts` (`soil-amendments.ts:388`) is folded into the
  observation alert stream at `observe-views.ts:7642`:
  - `amendment:expiring:<field>:<record>` when `remainingDays <= 30`;
  - `amendment:over_applied:<field>:<record>` when a record carries a penalty.
  Both carry `enablingTool: 'apply_soil_amendment'`.
- **Inventory.** Disclosed by `get_inventory`
  (`src/farmbench/tools/registry/observe.ts:478`) and NAV, not by the amendment
  status tool.
- **Field card.** `observe-views.ts:5273` adds `amendmentCount` to the field
  summary.

## Gaps

- **BIO-13 (Medium):** neither `get_amendment_status` nor the observation
  `amendmentProfile` publishes `AMENDMENT_OUT_OF_WINDOW_STAGES`, the current
  stand stage, or an `inWindow` boolean. An agent whose application is refused
  cannot see from the status read why, and must infer the window from the
  stand's stage.
- **BIO-15 (Low):** the `amendment:over_applied` alert's `enablingTool` is
  `apply_soil_amendment`, i.e. it points the agent at the action that caused the
  penalty. It should point at a wait/status read (or at least stay silent on
  enabling).
- Inventory availability for a specific amendment is not surfaced next to the
  status read; the agent must call `get_inventory` separately.

## End-to-end trace (stage 6)

| Gate | Evidence |
|---|---|
| Exposed | `get_amendment_status` phase `*` read-only; `get_observation`, `get_inventory` phase `*`. |
| Reachable | No prerequisites; `apply_soil_amendment` appears in `availableTools` at `M/A/E`. |
| Executed | Read-only views call `amendmentUptakeFactor` / `amendmentWaterFactor` / `amendmentNitrogenCredit` and `amendmentAlerts` on persisted state. |
| Effective | Observations reflect current active records and remaining days. |
| Observable | Status read + observation `amendmentProfile` + alert stream cover records, factors, caps, expiry and penalty. |
| Settled | No ledger impact from reads. |
| Repeatable | Reads are idempotent and phase-agnostic. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Status tool reports records and live factors | `source-verified` | `tools/registry/soil-amendments.ts#get_amendment_status` |
| Observation reports expiry, slots, caps and profiles | `source-verified` | `observe-alerts.ts:4093` |
| Expiry/over-application alerts are in the observation stream | `source-verified` | `soil-amendments.ts#amendmentAlerts`, `observe-views.ts:7642` |
| Window/stage is not published | `source-verified` | schema and projection inspections (no `AMENDMENT_OUT_OF_WINDOW_STAGES` reference) |
| Inventory is published by `get_inventory`, not by amendment status | `source-verified` | `tools/registry/observe.ts:478` |

## Verdict (stage 6)

**Partially functional** (source-verified). Expiry, caps, stacking and factors
are disclosed; the application window and a per-amendment inventory read are
not, and one alert's enabling tool is wrong.
