# Stone picker — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Identity re-derived from current source

- id `stone_picker`, name `Stone picker`, kind `stone_picker`, T1, 75 hp, 2.4 m, rate 3 ac/h.
- capabilities `stone_pick`, crop_scope [] (none published), price 1,500,000¢ / used 787,500¢ / lease 33,750¢ per month, lead 0 days.
- All literals match the prompt exactly: one catalog row in `src/farmbench/catalog/data/equipment.json`, loaded by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `EQUIPMENT_OPERATIONS` publishes every cited operation. Evidence: source-verified + committed-artifact.

## Technical support

catalog, 75 hp bind, 3 ac/h capacity, below-ceiling refusal, wear/service/repair/lay-up, resale/auction are live.

## Economic result

Not verifiable by source-only audit. No fixed-seed 365-day dispatcher run was executed.

## Findings: Critical 0 / High 0 / Medium 5 / Low 4 (9 open)

| ID | Severity | Finding |
|---|---|---|
| `STONE-01` | Medium | Stone affects harvest dockage and damage, not `potatoBlightQuality` itself |
| `STONE-02` | Low | Below-ceiling gate now exists, but is skipped when `stoneLoad` is undefined |
| `COMMON-01` | Medium | A second purchase of the same equipment id is not refused |
| `COMMON-02` | Low | Three prompt-cited machinery-system symbols are module-private, not exported |
| `COMMON-04` | Low | Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` |
| `COMMON-05` | Low | Repair downtime is not simply '2 or 4 days' |
| `COMMON-06` | Medium | `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema |
| `COMMON-07` | Medium | Implement has no onboard tank; the 5 L reserve is enforced on the tractor only |
| `COMMON-08` | Medium | Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one |

## Now-fixed items (verified resolved in current source; not counted above)

- **COMMON-03** (source-verified) — `configureToolEntries` is documented in-source as a backwards-compatible barrel alias of the single `configureMachineToolEntry` (`src/farmbench/tools/registry/machinery.ts:90-97`); no second registration exists.
- **COMMON-09** (source-verified) — The dispatcher calls `assertStateInvariants(nextState)` on the post-invoke state (`src/farmbench/runner/dispatcher.ts:1579`); the stale 'effect/tick boundaries only' claim is withdrawn.
- **Below-stone-ceiling gate** (source-verified) — Consequence-free pick below the ceiling is refused with `BELOW_STONE_CEILING` (`src/farmbench/tools/registry-work-orders.ts:349-360`); the undefined-load residue case remains STONE-02.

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
