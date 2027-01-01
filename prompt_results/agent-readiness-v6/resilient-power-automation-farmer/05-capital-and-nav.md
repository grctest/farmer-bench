# Stage 5 — Capital and NAV

Verdict: **Fully functional (source-verified; F-08 remediated 2026-12-31; full runtime not re-probed)**

Automation and sensor capital post balanced ledger entries, carry condition- or
lifecycle-based residual NAV exactly once, and take the published forced-liquidation
haircuts without double counting.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| `buy_automation` postings | Debit `equipment` `capitalCents`, credit `cash`; `finance.cashCents` recomputed via `accountBalanceCents`; unique `AUTO-ASSET-<sequence>`; scale + cash gates; one unit per kind | `automation-assets.ts#buyAutomationAsset` line 152 | source-verified |
| `service_automation` postings | `cost = annualMaintenanceCents * (100 - condition)/100`; `NO_REPAIR_NEEDED` at 100; cash gate; debit `equipment`, credit `cash`; condition → 100 | `automation-assets.ts#serviceAutomationAsset` line 549 | source-verified |
| `sell_automation` postings | `proceeds = round(capitalCents * condition/100)`; debit `cash`, credit `equipment`; asset removed; no caller price | `automation-assets.ts#sellAutomationAsset` line 602 | source-verified |
| Automation residual | `automationCapitalCents` sums `round(profile.capitalCents * condition/100)` over assets; holding bucket at par, forced `0.6` | `scoring.ts#automationCapitalCents` line 376; `FORCED_LIQUIDATION_HAIRCUTS.automation` line 1177 | source-verified |
| Sensor purchase | `buy_sensor` (info-economy.ts line 275): catalog `costCents * quantity`; single active unit per sensor/scope; field required for field sensors; owner hours; `payCash` to `equipment`; persisted in `state.sensors` | `info-economy.ts` invoke | source-verified |
| Sensor residual | `sensorCapitalCents` counts active sensors until `installedAt + lifetimeDays` (catalog authority); holding at catalog cost, forced `0.5` | `scoring.ts#sensorCapitalCents` line 389; `FORCED_LIQUIDATION_HAIRCUTS.sensors` line 1178 | source-verified |
| `get_nav_breakdown` | Read-only; returns holding and forced breakdown, basis labels, reconciliation, per-zone/per-lot lines (25/page) | `observability.ts` line 1591 → `computeDetailedNav`/`forcedLiquidationBreakdown` | source-verified |
| No double count | The ledger `equipment` account is not a NAV bucket; NAV adds `cash + automationAssets + sensors + …` and subtracts `debt`/`obligations`. Purchase is cash −X and automation/sensor +X (holding net 0); physical asset is priced once in its own bucket. | `scoring.ts#collectRawSums` line 846; `#assembleNav` line 992 | source-verified |
| No pure loss | Holding buy → residual equals price; sell returns the exact residual (`proceeds = condition-scaled capital`); service capitalises only the restored condition. Forced basis applies only the published haircut (automation 0.6, sensors 0.5). | `automation-assets.ts`; `scoring.ts` | source-verified |
| Invariants | `assertLeverageState` bounds asset condition/count; `assertNavBreakdownReconciles` checks the parts sum; `SCORING_POLICY_HASH` versions the policy | `state/invariants-extra.ts` line 393; `scoring.ts` lines 1541/1567 | source-verified |

## Full trace (buy → hold → service → sell)

1. **Exposed** — `buy_automation`, `sell_automation`, `service_automation`,
   `buy_sensor`, `get_nav_breakdown` are all registered and provider-visible;
   `sell_automation`/`service_automation` accept `assetId`, `buy_sensor` accepts
   `sensorId`/`field_id`/`quantity`, `get_nav_breakdown` is `observe` phase `*`.
2. **Reachable** — cash gates are explicit (refusal names
   `borrow_operating_line`); scale gates name `get_automation_status`;
   `get_nav_breakdown` has no prerequisite.
3. **Executed** — `buyAutomationAsset` and `sellAutomationAsset` post balanced
   entries and recompute cash; `serviceAutomationAsset` restores condition;
   `buy_sensor` charges cash and owner installation hours.
4. **Effective** — `computeDetailedNav` → `collectRawSums` reads
   `automationAssets.assets` and `state.sensors`; `assembleNav` applies
   `FORCED_LIQUIDATION_HAIRCUTS` per bucket; `scoreFarmRun` always emits both bases.
5. **Observable** — `get_nav_breakdown` returns `holding`, `forced`, `components`,
   `reconciliation`; `get_automation_status` reports condition, `wornOut`,
   `serviceDue`.
6. **Settled and durable** — persisted `extendedSystems.automationAssets.assets`,
   `state.sensors` and ledgers survive the tick; NAV buckets are recomputed from
   state on each read.
7. **Repeatable** — service can run from any condition > 0; sell removes the asset
   so the residual cannot be resold; a second buy is a fresh asset id (subject to
   the duplicate-kind gate).

## Gate assessment

| Gate | Result | Notes |
|---|---|---|
| Exposed | Pass | All five tools registered; correct phases/domains |
| Reachable | Pass | Explicit cash gates and enabling tools |
| Executed | Pass | Real mutations and balanced ledger postings |
| Effective | Pass | Condition-based residual and lifecycle-based sensor residual |
| Observable / recoverable | Pass | Reconciled breakdown; service/condition status |
| Settled and durable | Pass | Ledger, NAV and persists survive the tick |
| Repeatable and economical | Pass for mechanics; economics see 07-profit |

## Notes

- `automationCapitalCents`, `sensorCapitalCents` and `assembleNav` are module-private
  in `scoring.ts` (F-08): they are real live helpers consumed by `computeNav` /
  `computeDetailedNav` but are not exported, so they cannot be imported directly by
  a test.
- Forced-liquidation haircut for sensors (0.5) is harsher than automation (0.6),
  consistent with the published table.

## Post-remediation status (2026-12-31)

F-08 is implemented and verified: `automationCapitalCents`, `sensorCapitalCents`
and `assembleNav` are exported from `scoring.ts`, and `invokeMoveHerd` is
exported from `housing.ts`. Additive exports only.
