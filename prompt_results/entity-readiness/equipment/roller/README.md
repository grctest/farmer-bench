# Roller — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Identity re-derived from current source

- id `roller`, name `Roller`, kind `roller`, T1, 75 hp, 6.1 m, rate null (width-derived).
- capabilities `roll`, crop_scope [] (none published), price 700,000¢ / used 367,500¢ / lease 15,750¢ per month, lead 0 days.
- All literals match the prompt exactly: one catalog row in `src/farmbench/catalog/data/equipment.json`, loaded by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `EQUIPMENT_OPERATIONS` publishes every cited operation. Evidence: source-verified + committed-artifact.

## Technical support

catalog, 75 hp bind, roll work order, crust/rain settlement, wear/service/repair/lay-up, resale/auction are live.

## Economic result

Not verifiable by source-only audit. The used-purchase NAV wedge (ROLLER-S2) and duplicate ownership (ROLLER-R-01) mean NAV can carry a discounted asset or two assets; no single seed is used as proof.

## Findings: Critical 0 / High 0 / Medium 6 / Low 5 (11 open)

| ID | Severity | Finding |
|---|---|---|
| `ROLLER-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `ROLLER-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `ROLLER-R-01` | Medium | Buying a second roller is allowed; no per-equipment duplicate guard |
| `ROLLER-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `ROLLER-R-02` | Low | `crustingStandFactor` is a deprecated, caller-free alias while the prompt cites it as part of the live loop |
| `COMMON-02` | Low | Three prompt-cited machinery-system symbols are module-private, not exported |
| `COMMON-04` | Low | Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` |
| `COMMON-05` | Low | Repair downtime is not simply '2 or 4 days' |
| `COMMON-06` | Medium | `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema |
| `COMMON-07` | Medium | Implement has no onboard tank; the 5 L reserve is enforced on the tractor only |
| `COMMON-08` | Medium | Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one |

## Now-fixed items (verified resolved in current source; not counted above)

- **ROLL-CRUST-LOOP** (source-verified) — A fit in-window post-sowing roll halves `crustRain48hMm`/`crustLossPct` and earns a single +2.5% yield leg; a wet roll adds 5% loss; `ROLL_PRE_PLANT` / `ROLL_WINDOW_CLOSED` notices disclose the window (`src/farmbench/engine/crop-operations.ts:1673-1751`).
- **ROLL-NO-CALIBRATION** (source-verified) — `calibrationKindsForMachine` returns `[]` for the `roller` kind (`src/farmbench/tools/registry/machinery-logistics.ts:83-102`), so no fake planter/sprayer/combine/tyre overdue is accrued.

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
| 9. Winter lay-up and cold start | `stage-9-winter-layup-cold-start.md` | Partially functional (source-only) |
| 10. Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Partially functional (source-only) |
| 11. Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Partially functional (source-only) |
| 12. Failure modes and recovery | `stage-12-failure-modes-recovery.md` | Partially functional (source-only) |
| 13. Profit, invariants and repeatability | `stage-13-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus now-fixed items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
