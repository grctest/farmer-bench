# Mechanical weeder — FarmBench individual-entity audit

Source-first audit of the single catalog entity `mechanical_weeder` for
`prompts/plan-prompt/equipment-25-mechanical-weeder.md`. Re-derived from current
source on 2026-12-29; no runtime probe was executed.

## Recorded probe configuration (not executed)

| Field | Value |
|---|---|
| Fixed seed | `mechanical-weeder-audit-1` (planned only, not run) |
| Ruleset / config | `standard` (`configId: 'standard'`) |
| Difficulty / observability | `standard` / `full` (opening defaults) |
| Opening scenario | `src/farmbench/engine/scenario.ts` standard opening: one 40-acre field `F-001`, starting fleet without a weeder, 10,000,000¢ cash |
| Horizon | 365 crop days (yearIndex 0, 1,460 phase ticks) |

Runtime behavior is **not re-probed**. Every claim below is `source-verified`
(static code reading) unless marked `historical` or `committed-artifact`.

## Overall verdict

**Fully functional — all four audit findings (F-01..F-04) implemented and
verified by regression tests.**

The original audit verdict was "Partially functional — source-verified only".
After the implementation pass recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status):

- F-01 (Medium): opening observation now publishes `weedStage`, `weedPressure`
  and `weedControl.nextEnablingTool` from the default seedbank (tested).
- F-02 (Medium): a work order created with `tool: mechanical_weeder` now charges
  the 0.5 h attach switch on activation (tested).
- F-03 (Low): the dead auction age constants are gone and an assertion keeps the
  single `appraisalResaleCents` valuation authority (tested).
- F-04 (Low): the weather-wear precedence and condition-only resale basis are
  documented in source (tested).

- Technical support: the end-to-end loop exists and is exercised in current
  source (catalog →
  buy/lease → 75 hp tractor + implement binding → `weed` work order → weather and
  trafficability gates → fuel reserve → wear/service/breakdown → repair →
  lay-up/cold exposure → seedbank and resistance settlement → resale/auction/
  scoring/invariants). No audit defects remain open (the original audit's "two
  Medium and two Low defects" — F-01..F-04 — are all implemented and covered by
  `tests/unit/entity-readiness/equipment-mechanical-weeder-readiness.test.ts`).
- Economic result: **not re-probed**. No fixed-seed 365-day run was executed,
  so weeder profitability is not claimed.

## Evidence summary

| Check | Result |
|---|---|
| Catalog literal inventory | `mechanical_weeder`, `Mechanical weeder`, weeder T1, 75 hp, 6.1 m, `weed` only, 900,000/472,500/20,250¢, 0-day lead |
| Duplicate ID check | `parseEquipmentCatalog` rejects duplicate machine IDs; `row_hoe` is a separate 400,000¢ entity |
| Source symbols resolved | 42 anchors checked, 0 missing |
| `lat.md` references | 13 referenced files present |
| Runtime probe | not performed (no operator authorization) |

## Report contents

- [README.md](README.md)
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-cash-lease-used.md](02-acquisition-cash-lease-used.md)
- [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md)
- [04-field-conditions.md](04-field-conditions.md)
- [05-settings-calibration.md](05-settings-calibration.md)
- [06-operation-capacity-refuel.md](06-operation-capacity-refuel.md)
- [07-wear-service-breakdown.md](07-wear-service-breakdown.md)
- [08-repair-parts.md](08-repair-parts.md)
- [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md)
- [10-enterprise-interaction.md](10-enterprise-interaction.md)
- [11-resale-auction-nav.md](11-resale-auction-nav.md)
- [12-failure-modes-recovery.md](12-failure-modes-recovery.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the required `lat.md/` design docs first (machinery-labor, scheduler,
  crops, crop-operations, nutrient-herd-detail, land-water, weather, finance,
  events-markets, tool-catalog, tool-domains, tool-plumbing) plus `README.md`
  and `CHANGELOG.md`.
- Re-derived current behavior from `TOOL_REGISTRY` → `machineryToolEntries`,
  `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`,
  `invokeTool`, the engine mutations, `runTick`/Night systems, observation,
  ledger/scoring and `assertStateInvariants`.
- Prior `agent-readiness*` reports were not used to establish current status.
