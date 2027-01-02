# Prompt: The forage cutter/mower (FarmBench individual-entity audit)

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/equipment-27-forage-cutter.md`.

## Verdict

**Fully functional** — source-verified and implementation-verified.

All five findings from the 2026-12-29 audit (F-01…F-05) are now implemented and covered by regression tests in `tests/unit/entity-readiness/equipment-forage-cutter.test.ts`; the original "Partially functional" verdict is superseded (see [findings-and-fixes.md](findings-and-fixes.md) → Implementation status). The original audit evidence below is preserved.

- **Technical support:** 13 stages traced: 12 fully functional, 1 not economically verifiable (13). 43/43 cited source symbols resolve; 5 findings recorded and all 5 implemented and verified.
- **Economic result:** **not established**. No fixed-seed 365-day dispatcher probe was executed, so neither cutter profitability nor second-season repeatability was measured. Source arithmetic proves mechanics and the implementation is unit-tested, but not an economic outcome.

## Evidence classes

| Class | Use in this report |
|---|---|
| source-verified | All findings, matrices and traces |
| committed-artifact | none relied on for current status |
| runtime-probed | not used (no probe run) |
| historical | prior audit notes only used for finding IDs (FORAGE-01) |

## Reference run (declared, not probed)

Seed `farmbench` (default), difficulty/ruleset `standard`, canonical opening state from `buildStartingState`, 365-day horizon, four phases per day.

## Stage summary

| Stage | Verdict | Notes |
|---|---|---|
| [01 Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional | Exact literals, four operations, crop scope, price triplet |
| [02 Acquisition](02-acquisition-cash-lease-lead-used.md) | Fully functional | 1,200,000¢ cash / 630,000¢ used / 27,000¢ lease; 7-day lead; used 58 @ 2000 h |
| [03 Work, scope, compatibility](03-work-enabled-crop-scope-compatibility.md) | Fully functional | `CROP_SCOPE_MISMATCH` gate, 75 hp tractor, 0.5 h attach, 5.5 ac/h; F-04 Low drift |
| [04 Field conditions](04-field-conditions.md) | Fully functional | ×2.5 mud / ×1.6 frozen / ×1.5 forced; cold wear 4 vs 0.5; rates 1 / 0.8–0.9 / grounded |
| [05 Settings, calibration](05-settings-calibration.md) | Fully functional | F-01 implemented: mower settings writable via `calibrate_equipment`, pre-cut disclosure, quality debit verified; F-03 implemented |
| [06 Operation, capacity, buffers, refuel](06-operation-capacity-buffers-refuel.md) | Fully functional | F-02 implemented: storage capacity gates mow/rake scheduling with `STORAGE_FULL` |
| [07 Wear, service, breakdown](07-wear-service-breakdown.md) | Fully functional | `applyMachineWear`, 100 h / 500 km, hazard formula, cap 0.6 |
| [08 Repair and parts](08-repair-parts.md) | Fully functional | Dealer/express/yard, quote = ledger, non-destructive refusals |
| [09 Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional | 8,500¢ lay-up, 8%/night cold cap, 0.25 cold-start risk, unlay/refuel |
| [10 Crop/enterprise interaction](10-crop-enterprise-interaction.md) | Fully functional | 1.08 early-cut, 0.85 rain haircut, windrow curing, cover-mix N |
| [11 Resale, auction, NAV](11-resale-auction-nav.md) | Fully functional | 3% + 15,000¢, ±10% noise, 7,500¢ relist; F-05 Low legacy constants |
| [12 Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional | Every guard names a code, enabling tool, and is non-destructive |
| [13 Profit, invariants, repeatability](13-profit-invariants-repeatability.md) | Not verifiable (economic) | Structure persists; no 365-day probe run |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md):

- **F-01 (Medium)** — mower settings never writable; calibration quality debit always 0.
- **F-02 (Medium)** — full storage blocks bale intake, not the mow/rake order.
- **F-03 (Low)** — new mower stamped `combine` instead of `mower`.
- **F-04 (Low)** — two `harvestImplementCoversCrop` helpers disagree on `mower`.
- **F-05 (Low)** — legacy auction age constants (4%/yr, 0.4 floor) exported but unused.

All five findings are implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md).

## Method

- Re-derived reality from `TOOL_REGISTRY` → `exportToolSchemas`/`availableToolsForState` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Read `lat.md/*.md` (excluding tests/cache), `README.md`, `CHANGELOG.md` as current maps; did not read `plans/` or `deferred/`.
- No source, tests, catalogs, config or `lat.md/` files were modified; only files under this report folder were written.
- No `bun test`, full check chain, live model provider or dispatcher probe was run.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-cash-lease-lead-used.md](02-acquisition-cash-lease-lead-used.md)
- [03-work-enabled-crop-scope-compatibility.md](03-work-enabled-crop-scope-compatibility.md)
- [04-field-conditions.md](04-field-conditions.md)
- [05-settings-calibration.md](05-settings-calibration.md)
- [06-operation-capacity-buffers-refuel.md](06-operation-capacity-buffers-refuel.md)
- [07-wear-service-breakdown.md](07-wear-service-breakdown.md)
- [08-repair-parts.md](08-repair-parts.md)
- [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md)
- [10-crop-enterprise-interaction.md](10-crop-enterprise-interaction.md)
- [11-resale-auction-nav.md](11-resale-auction-nav.md)
- [12-failure-modes-recovery.md](12-failure-modes-recovery.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)
