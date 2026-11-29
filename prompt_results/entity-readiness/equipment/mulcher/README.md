# Mulcher — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Identity re-derived from current source

- id `mulcher`, name `Mulcher`, kind `mulcher`, T1, 75 hp, 4.6 m, rate 8 ac/h.
- capabilities `mulch`, `terminate_cover`, crop_scope [] (none published), price 1,200,000¢ / used 630,000¢ / lease 27,000¢ per month, lead 0 days.
- All literals match the prompt exactly: one catalog row in `src/farmbench/catalog/data/equipment.json`, loaded by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `EQUIPMENT_OPERATIONS` publishes every cited operation. Evidence: source-verified + committed-artifact.

## Technical support

two distinct operations, 75 hp bind, 8 ac/h capacity, mulch residue settlement, cover termination, wear/service/repair/lay-up, resale/auction are live.

## Economic result

Not verifiable by source-only audit. The unused calibration debit (MULCHER-M-01) and used-purchase NAV wedge (MULCHER-S2) are source-verified; no profitability is inferred from a single seed.

## Findings: Critical 0 / High 0 / Medium 7 / Low 4 (11 open)

| ID | Severity | Finding |
|---|---|---|
| `MULCHER-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `MULCHER-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `MULCHER-M-01` | Medium | Mulcher calibration advertises a residue-incorporation debit with no settlement consumer |
| `MULCHER-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `COMMON-01` | Medium | A second purchase of the same equipment id is not refused |
| `COMMON-02` | Low | Three prompt-cited machinery-system symbols are module-private, not exported |
| `COMMON-04` | Low | Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` |
| `COMMON-05` | Low | Repair downtime is not simply '2 or 4 days' |
| `COMMON-06` | Medium | `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema |
| `COMMON-07` | Medium | Implement has no onboard tank; the 5 L reserve is enforced on the tractor only |
| `COMMON-08` | Medium | Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one |

## Now-fixed items (verified resolved in current source; not counted above)

- **MULCHER-CALIBRATION-KIND** (source-verified) — `CALIBRATION_KINDS` includes `'mulcher'` (`src/farmbench/engine/calibration.ts:45-58`) and `calibrationKindsForMachine` maps the kind to `['mulcher']` (`registry/machinery-logistics.ts:100`). The residue consequence helper remains unwired — see MULCHER-M-01.
- **TERMINATE-COVER-LOOP** (source-verified) — `applyFieldOperationCompletion` calls `terminateIntercrop` for `terminate_cover` orders (`src/farmbench/engine/crop-operations.ts:1232-1246`).
- **MULCH-BONUS** (source-verified) — Mulch before the latest tillage earns a +2.5% establishment leg on stubble crops (`src/farmbench/engine/crop-completion.ts:820-851`).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and discovery | `stage-1-identity-catalog-discovery.md` | Partially functional (source-only) |
| 2. Acquisition: cash, lease and used condition | `stage-2-acquisition.md` | Partially functional (source-only) |
| 3. Work enabled and compatibility | `stage-3-work-enabled-compatibility.md` | Partially functional (source-only) |
| 4. Best and worst field conditions | `stage-4-field-conditions.md` | Partially functional (source-only) |
| 5. Settings, calibration: best and worst | `stage-5-settings-calibration.md` | Partially functional (source-only) |
| 6. Operation, capacity, buffers and refuel | `stage-6-operation-capacity-refuel.md` | Partially functional (source-only) |
| 7. Wear, service and breakdown | `stage-7-wear-service-breakdown.md` | Partially functional (source-only) |
| 8. Repair and parts | `stage-8-repair-parts.md` | Partially functional (source-only) |
| 9. Winter lay-up and cold start | `stage-9-layup-cold-start.md` | Partially functional (source-only) |
| 10. Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Partially functional (source-only) |
| 11. Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Partially functional (source-only) |
| 12. Failure modes and recovery | `stage-12-failure-modes.md` | Partially functional (source-only) |
| 13. Profit, invariants and repeatability | `stage-13-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus now-fixed items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
