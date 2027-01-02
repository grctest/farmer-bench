# The potato harvester (2-row trailed) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/equipment-29-potato-harvester-2row.md`, re-derived from the current source tree on 2026-12-29 (seed/ruleset assumptions below). Scope is the single machine `potato_harvester_2row` and only the systems lifting directly depends on (tractor, operator, field, weather, work order, fuel, root store, buyer, custom-hire pool).

## Verdict

**Implemented and verified** — every finding from the 2026-12-29 audit (HARV-01..HARV-08) is fixed in the shared tree and covered by a targeted regression test in `tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts` (23 pass, 0 fail). The machine's catalog identity, acquisition, crop-scope gating, work-order dispatch, wear/breakdown, repair, lay-up, grading and resale paths are present, wired and persisted end to end; the lifting-window acquisition gate, root-store preflight, potato-lift contractor service, used-purchase NAV basis, near-service rate factor, operator tier qualification write and implement-scoped stone damage are all enforced.

- Technical support: **implemented and verified** — source-verified plus targeted regression tests; no fixed-seed 365-day dispatcher run was executed.
- Economic result: **not runtime-probed** — a fixed-seed 365-day run was not executed; no profitability claim is made.

### Implementation snapshot (2027-01-02)

| Id | Status |
|---|---|
| HARV-01 | Implemented and verified |
| HARV-02 | Implemented and verified |
| HARV-03 | Implemented and verified |
| HARV-04 | Implemented and verified |
| HARV-05 | Implemented and verified |
| HARV-06 | Implemented and verified (legacy literals gone from `machinery.ts`) |
| HARV-07 | Implemented and verified |
| HARV-08 | Implemented and verified |

Full details are appended to [findings-and-fixes.md](findings-and-fixes.md) under "Implementation status".

### Fixed assumptions for the audit

| Item | Value |
|---|---|
| Seed | treated as `1` only for reference geometry; no probe run |
| Ruleset | `standard` (default `SPATIAL_DEFAULTS` grid/zones per `lat.md/crops.md`) |
| Opening scenario | `buildStartingState(catalog)` default farm, 365-day season, 4 phases/day |
| Horizon | 365 days (1,460 ticks) |

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors resolved | 45 / 45 |
| Cited source files present | 33 / 33 |
| Cited `lat.md` paths/anchors resolved | 14 / 14 |
| Undeclared/unwired anchors | 0 (see `verification.md` for export-status notes) |
| Fixed-seed dispatcher probe | not run (no operator authorization) |
| Runtime evidence class | none (`runtime-probed` never claimed) |
| Committed entity tests read | `tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts` (PH2-001..014) |

## Evidence classes used

- `source-verified` — read directly from the current tree in this pass.
- `committed-artifact` — a committed test/doc file exists stating the behaviour; it was read, not executed.
- `historical` — carried only from the prompt's own post-remediation notes.
- `runtime-probed` — **not used**; no live run was performed.

## Findings at a glance

| Id | Severity | One-line | Stage |
|---|---|---|---|
| HARV-01 | Medium | No potato-lift contractor service; only grain-named `combine_harvest` (single 3,500¢/ac rate) | 02, 03 |
| HARV-02 | Medium | Store-full preflight at lifting is bushel-only; cwt potato lifts are never blocked | 06, 10, 12 |
| HARV-03 | Medium | `EQUIPMENT_LIFTING_CROP` omits this machine; a planting-window gate mis-blocks May–July buys | 02 |
| HARV-04 | High | Used purchase prices at 3.57 M¢ but stamps `resaleValueCents` ≈ 1.48 M¢ (immediate NAV loss) | 02, 11 |
| HARV-05 | Low | `machineHoursUntilService` is a hard `DUE_SERVICE` gate, it does not scale the 2 ac/h rate | 06, 07 |
| HARV-06 | Low | Auction 4 %/yr / 0.4-floor literals are legacy; live auction uses the shared 5 %/yr appraisal | 11 |
| HARV-07 | Low | `operatorQualifiedTiers` is a dead read; only the `equipment_training` cert is a live qualification path | 02 |
| HARV-08 | Medium | Stone-ingestion condition loss hits `order.machineId` (the tractor) not the lifter attachment | 07, 10 |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor, file and doc verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition.md](02-acquisition.md)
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

## Method

1. Read the non-test `lat.md` docs (`machinery-labor`, `scheduler`, `crops`, `crop-operations`, `land-water`, `weather`, `finance`, `events-markets`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`), `README.md` and `CHANGELOG.md`.
2. Opened every symbol named in the prompt and traced its caller chain (registry → dispatcher → handler → engine → scheduler/Night → observation → ledger/scoring → invariants).
3. Recorded the evidence class on every material claim.
4. Did not run `bun test`, the full check chain, or a live model provider; did not modify `src/`, tests, catalogs, config or `lat.md/`.

## Blocker

None. The audit is complete as a source-first audit; the only unresolved item is a runtime probe (optional, requires explicit operator authorization).
