# The field cultivator (15 ft) — FarmBench individual-entity audit

Audit report for `prompts/plan-prompt/equipment-18-field-cultivator-15ft.md`.
Re-derived from current source on 2026-12-29. No source, test, catalog,
configuration or `lat.md/` file was modified.

## Overall verdict

**Partially functional**

- **Technical support: partially functional.** The end-to-end loop — catalog
  identity (1,200,000¢/630,000¢/27,000¢, 0-day lead, 150 hp, 4.6 m), 150 hp
  tractor binding, `till` work order, depth/pass soil effect, seedbed + weed
  flush, wear/service/repair, lay-up/cold exposure, no-till refusal, resale,
  auction and NAV — is present in current source and has live consumers. Two
  Medium and five Low gaps remain (see
  [findings-and-fixes.md](findings-and-fixes.md)); the most material are the
  depth-gauge calibration fuel uplift that never reaches the tractor's
  on-board tank draw and the used-acquisition valuation basis that books a
  630,000¢ used cultivator at 261,000¢.
- **Economic result: not established.** No fixed-seed 365-day public-dispatcher
  probe was executed (no operator authorization), so no runtime terminal state
  or profitability is claimed. Generic reference margins are not evidence for
  this entity.

Evidence classes: all behavioural claims are **source-verified** or
**committed-artifact** (`tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`,
33 tests covering FC-01..FC-14); no **runtime-probed** claims were made.
Recorded audit scenario: seed `field-cultivator-15ft-audit-2026`, ruleset
`realism_v1`, difficulty `standard`, observability `full`, canonical opening
scenario (`buildStartingState`, field `F-001` 40 ac), 365-day horizon with a
second-year repeat for persistence.

## Stage results

| # | Stage | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional (FC-02, FC-06) |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, depth and calibration](04-settings-calibration.md) | Partially functional (FC-01) |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Partially functional (FC-03) |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional (FC-01) |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional (FC-02, FC-05, FC-06) |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Partially functional (economic not probed) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| FC-01 | Medium | Cultivator depth-gauge fuel uplift is not read by the tractor's on-board tank draw |
| FC-02 | Medium | Used purchase books a 630,000¢ cultivator at 261,000¢ (new-price basis double-counts condition/wear/haircut) |
| FC-03 | Low | Status projection publishes `workingSpeedKph: null` and `acresPerHour: null`; planner silently uses 6 kph × 0.8 |
| FC-04 | Low | Engine `buyMachine` lacks the duplicate-equipment and tier guards that the tool layer has |
| FC-05 | Low | Legacy auction age constants (4 %/yr, 0.4 floor) are dead; live hammer uses 5 %/yr inside `appraisalResaleCents` |
| FC-06 | Low | Committed FC-03 acceptance test still asserts opening `resaleValueCents === 600,000`; source arithmetic gives 450,000 |
| FC-07 | Low | Till completion reads compaction weight only from `configure`/effect, never catalog `implement_weight_kg`; the cultivator row carries none |

## Report contents

- [verification.md](verification.md) — method, scenario record, symbol sweep,
  stale-caveat checks, source-derived arithmetic and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — open findings with exact
  fixes and positive/negative regression scenarios, plus resolved items and
  non-findings
- Stage documents 01–12 linked above; each carries an evidence matrix
  (traced surface, predicate, handler, mutation, scheduler/Night caller,
  persisted truth, observation, ledger/NAV, exact symbol, evidence class).

## Method

- Every behavioural claim is labelled **source-verified** (current
  `src/` + `lat.md/`), **committed-artifact** (a test present in the tree),
  or **historical**; nothing in this pass is **runtime-probed**.
- Design docs read first: every non-test `lat.md` file (including
  `machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md`,
  `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`,
  `finance.md`, `state-model.md`, `invariants.md`, `scheduler.md`,
  `season-workflows.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`),
  plus `README.md` and `CHANGELOG.md`.
- Source-first: prior `agent-readiness*` and `code-quality*` reports were not
  used to establish current status; the prompt's "current implementation
  notes" were treated as claims to re-verify against source.

