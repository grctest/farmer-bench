# Crop protection SKUs (`crop_protection` catalog, per L) — FarmBench individual-entity audit

Re-derived from current source on 2026-12-29. Source-first pass: no `bun test`, no full check chain, no live model provider, no dispatcher probe.

## Fixed persona parameters

| Parameter | Value |
|---|---|
| Seed | `1` (fixed; reference-year fallback seed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` — starting lease `F-001`, 40 ac, strip zones, 1 m spatial grid |
| Horizon | 365-day crop year (4 phases/day = 1,460 ticks) |
| Entity | `crop protection SKUs` (Crop protection, catalog price per L) |

## Overall verdict

**Fully functional (technical support).** All six source-verified defects from
this audit (F-CP1..F-CP6) are implemented and verified by regression tests; see
[Implementation status](findings-and-fixes.md#implementation-status-2026-12-29-follow-up-pass).

- **Technical support: complete.** The end-to-end loop traces in source and is
  now enforced: catalog identity, purchase, delivery (with a real shelf-life
  stamp), work-order creation, scheduler completion, inventory debit, field
  chemical state, resistance, observation, ledger/NAV and invariants all resolve
  to live callers. The `rate_l_ac` alias shares the label-rate path (F-CP1),
  stock expiry is a delivery-stamped shelf life with a clock gate and an
  `get_inventory` readout (F-CP2), the duplicate-spray gate sees live orders
  (F-CP3), an inventory shortfall is a rejection rather than a phantom queue
  (F-CP4), the annual ceiling contract is documented as priced-under-standard /
  blocked-under-strict (F-CP5), and `expiredStockOverride` only speaks for
  actually expired stock (F-CP6).
- **Economic result: not evidenced.** No fixed-seed 365-day run was executed in
  either pass, so no profitability claim is made. Source-derived arithmetic
  shows the pass cost is state-dependent: a full-rate `herbicide-broadleaf` pass
  costs $46.25/ac while the default 0.15 weed seedbank yields only a ~2.25%
  yield penalty (~$22.80/ac on a 220 bu/ac, $4.60/bu corn ceiling); the pass
  only pays at high seedbank or pest/disease pressure.

## Evidence classes

- **source-verified** — derived from the current `src/` and `lat.md/` tree in this pass.
- **committed-artifact** — only used to preserve prior finding IDs (PRO-1..PRO-6); never used to establish current status.
- **runtime-probed** — not used; no probe was authorised or run.
- **historical** — prior report findings and the prompt's post-remediation notes.

## Findings summary

All six findings are **Implemented and verified** in the 2026-12-29 follow-up
pass (see [Implementation status](findings-and-fixes.md#implementation-status-2026-12-29-follow-up-pass)).
The original source-verified claims are kept below for the audit record.

| ID | Severity | Finding | Status |
|---|---|---|---|
| [F-CP1](findings-and-fixes.md#f-cp1-medium--spray_field-max-rate-pre-check-ignores-the-rate_l_ac-alias) | Medium | `spray_field` max-rate pre-check ignores the documented `rate_l_ac` alias (PRO-1) | Implemented and verified |
| [F-CP2](findings-and-fixes.md#f-cp2-medium--stock-expiry-is-a-lot-id-substring-not-a-shelf-life-p-6) | Medium | Stock expiry is a lot-id substring, not a shelf life; storage seam is dead (PRO-6) | Implemented and verified |
| [F-CP3](findings-and-fixes.md#f-cp3-medium--duplicate-spray-gate-only-sees-completed-orders) | Medium | Duplicate-spray gate only sees completed orders | Implemented and verified |
| [F-CP4](findings-and-fixes.md#f-cp4-medium--insufficient-inventory-returns-queued-with-no-work-order) | Medium | Insufficient inventory returns `QUEUED` with no work order | Implemented and verified |
| [F-CP5](findings-and-fixes.md#f-cp5-low--annual-maximum-rate-is-only-a-violation-under-standard-policy-p-3) | Low | Annual maximum rate is only a violation under standard policy (PRO-3) | Implemented and verified |
| [F-CP6](findings-and-fixes.md#f-cp6-low--expiredstockoverride-records-a-violation-on-in-date-stock) | Low | `expiredStockOverride` records a violation on in-date stock | Implemented and verified |

## Report contents

- [stages.md](stages.md) — stage index and gate matrix
- [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md)
- [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md)
- [stage-03-application-mechanics.md](stage-03-application-mechanics.md)
- [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md)
- [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md)
- [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md)
- [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md)
- [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Scope guardrails

Single entity only: the five `crop_protection` SKUs in `crop_protection.json` and the inventory, field chemical state, resistance and yield/quality state their purchase and application change. Crops, soil, weather and labour are audited only where this input's loop directly depends on them (spray label gates, sprayer calibration, operator certification, scouting). Fertilizer, lime, seed and biological inputs are out of scope.
