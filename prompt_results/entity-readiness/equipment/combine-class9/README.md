# The combine (class 9) — entity readiness audit

Source-first audit of the `combine_class9` machine ("Combine (class 9)") against
`prompts/plan-prompt/equipment-06-combine-class9.md`, re-derived from the
current tree on 2026-12-29.

## Scenario recorded for this pass

- Seed: `1` (fixed, used only for deterministic source reasoning; no run).
- Ruleset: `standard` (default 365-day, 1,460-tick horizon).
- Opening scenario: `standard` (`CANONICAL_OPENING_ID`), standard capital.
- Horizon: 365 days / 1,460 ticks, one crop year.
- Runtime probe: **not run** (no operator authorization to dispatch). All
  evidence is `source-verified` unless marked otherwise.

## Overall verdict

**Partially functional** (source-verified, not runtime-probed).

The class-9 combine is genuinely in the catalog and largely wired end to end:
acquisition (buy/used/lease, 35-day lead, T2 gate), header matching and the
18% mismatch priced loss, wear/fuel/grounding, calibration, service, repair,
winter lay-up, cold start, auction/resale, scoring and invariants all resolve
to live engine handlers. Several material defects remain, chiefly in the
420 bu grain-tank/unload chain and in the split combine-loss authority.

- **Technical support:** partially supported. 11 of 12 stage loops are fully
  or mostly supported; 5 material findings block a clean claim of full
  functionality (see [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic viability:** not probed. Source arithmetic shows a used class-9
  combine prices at 12,600,000¢ but its acquisition NAV basis is 5,220,000¢,
  and a new unit costs 24,000,000¢ against 10,000,000¢ opening cash (the
  opening path is the 540,000¢/month lease or financing), so the 35-day lead
  and 45 L/h burn materially shape viability. No seed was run to confirm
  profit.

## Evidence classes used

- `source-verified` — read directly from current `src/farmbench/**` and `lat.md/**`.
- `committed-artifact` — committed tests under `tests/unit/**` (not executed).
- `historical` — prior audit claims (re-checked, not relied on).
- `runtime-probed` — **none** in this pass.

## Findings at a glance

| Id | Severity | One-line |
|---|---|---|
| C9-02 | High | Grain above the 420 bu tank cap cannot be unloaded; a second unload returns `GRAIN_TANK_EMPTY`. |
| C9-04 | High | Grain tank capacity does not gate a harvest pass; one pass mints the whole field lot. |
| C9-05 | Medium | Two divergent combine-loss models; `combineRotorLossPct`/`applyCombineLoss` are not the live settlement path. |
| C9-06 | Medium | Headerless grain harvest is allowed; the header crop-scope/mismatch gate can be bypassed by omitting a header. |
| C9-07 | Medium | `grainTankBu` is hidden from every readout (no tank in `get_machinery_status`/observation). |
| C9-08 | Medium | `unload_grain` cannot unload to a truck; only `bu`-capacity structures. |
| C9-01 | Medium | Used combine NAV basis (5,220,000¢) is far below its 12,600,000¢ price (prior caveat still open). |
| C9-09 | Medium | New-machine NAV cliff: list-price resale at purchase is re-based through the 25% used-sale haircut on first wear. |
| C9-10 | Low | Auction age/floor constants (`0.04`, `0.4`) are dead; live appraisal uses 5%/yr and a 0.6 floor. |
| C9-11 | Low | Breakdown downtime has no condition<20 five-day branch; it is 2-day base plus parts delay. |
| C9-12 | Low | `operatorQualifiedTiers` has no writer; T2 access always needs a certified worker. |
| C9-13 | Low | `COMBINE_SETTINGS_LOSS` notice has no enabling tool hint. |
| C9-03 | Resolved | Cold-exposure annual cap now exists (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`). |

## Report contents

- [verification.md](verification.md) — anchor, file and symbol matrix.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions.
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

Every prompt anchor and every named symbol was located in current `src/` and
`lat.md/`, then traced from `TOOL_REGISTRY` through `providerVisibleTools`,
`availableToolsForState`, the handler, the engine mutation, the scheduler /
Night caller, the readout, the ledger/NAV settlement and
`assertStateInvariants`. Regressions referenced as `committed-artifact` live in
`tests/unit/entity-readiness/equipment-combine-class9.test.ts` and
`tests/unit/engine/machinery-09-gaps.test.ts`; they were read, not executed.
