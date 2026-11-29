# Forage cutter/mower — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Identity re-derived from current source

- id `forage_cutter`, name `Forage cutter/mower`, kind `mower`, T1, 75 hp, 4.6 m, rate 5.5 ac/h.
- capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop_scope [alfalfa, cover_mix], price 1,200,000¢ / used 630,000¢ / lease 27,000¢ per month, lead 7 days.
- All literals match the prompt exactly: one catalog row in `src/farmbench/catalog/data/equipment.json`, loaded by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `EQUIPMENT_OPERATIONS` publishes every cited operation. Evidence: source-verified + committed-artifact.

## Technical support

four operations, exact crop scope gate, 7-day arrival gate, 5.5 ac/h, cover termination, wear/service/repair/lay-up, resale/auction are live.

## Economic result

Not verifiable by source-only audit. No profitability is inferred from a single seed.

## Findings: Critical 0 / High 0 / Medium 5 / Low 4 (9 open)

| ID | Severity | Finding |
|---|---|---|
| `FORAGE-01` | Medium | Full storage blocks bale intake, not the mow/rake order |
| `FORAGE-02` | Low | Mower calibration consequence applies to `mow_forage` but not `rake_forage` |
| `COMMON-01` | Medium | A second purchase of the same equipment id is not refused |
| `COMMON-02` | Low | Three prompt-cited machinery-system symbols are module-private, not exported |
| `COMMON-04` | Low | Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` |
| `COMMON-05` | Low | Repair downtime is not simply '2 or 4 days' |
| `COMMON-06` | Medium | `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema |
| `COMMON-07` | Medium | Implement has no onboard tank; the 5 L reserve is enforced on the tractor only |
| `COMMON-08` | Medium | Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one |

## Now-fixed items (verified resolved in current source; not counted above)

- **COMMON-03** (source-verified) — Alias documented at `src/farmbench/tools/registry/machinery.ts:90-97`; single registration.
- **COMMON-09** (source-verified) — Post-invoke invariants at `src/farmbench/runner/dispatcher.ts:1579`.
- **Lead-window refusal** (source-verified) — 7-day arrival gate at `src/farmbench/tools/registry/machinery.ts:930-945`.
- **Crop-scope gate at activation** (source-verified) — `CROP_SCOPE_MISMATCH` for mow/harvest/rake/terminate_cover (`src/farmbench/engine/scheduler/machine-capability.ts:415-419`) and plant (`:605-609`) from the verdict shared by activation and scheduler.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and discovery | `stage-01-identity-catalog-discovery.md` | Partially functional (source-only) |
| 2. Acquisition: cash, lease and used condition | `stage-02-acquisition-cash-lease-used.md` | Partially functional (source-only) |
| 3. Work enabled and compatibility | `stage-03-work-compatibility.md` | Partially functional (source-only) |
| 4. Best and worst field conditions | `stage-04-field-conditions.md` | Partially functional (source-only) |
| 5. Settings, calibration: best and worst | `stage-05-settings-calibration.md` | Partially functional (source-only) |
| 6. Operation, capacity, buffers and refuel | `stage-06-operation-capacity-refuel.md` | Partially functional (source-only) |
| 7. Wear, service and breakdown | `stage-07-wear-service-breakdown.md` | Partially functional (source-only) |
| 8. Repair and parts | `stage-08-repair-parts.md` | Partially functional (source-only) |
| 9. Winter lay-up and cold start | `stage-09-winter-layup-cold-start.md` | Partially functional (source-only) |
| 10. Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Partially functional (source-only) |
| 11. Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Partially functional (source-only) |
| 12. Failure modes and recovery | `stage-12-failure-recovery.md` | Partially functional (source-only) |
| 13. Profit, invariants and repeatability | `stage-13-profit-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus now-fixed items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
