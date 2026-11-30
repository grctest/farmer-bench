# Harvest-logistics farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (`b22a8a34`) is **historical** only; all claims re-derived from current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Contractor booking/cost posting, hand-harvest crew gating and Night settlement are source-supported (V33-02 re-verified fixed). Two material seams remain, both changed by current source: cart starvation is still alert-only and the caller-capacity concern is superseded by a fixed default (V33-01, High, restated), and straw fate is now **unsettable through the public dispatcher** because `fate` is absent from the closed schema (V33-03, escalated Medium→High).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day coordination run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Seven stages of prompt 33 §3. Combine tuning, drying, marketing and selling custom work excluded except where a coordination decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 0 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Grain carts | Partially functional | [stage-2-grain-carts.md](stage-2-grain-carts.md) |
| 3 | Custom crews | Fully functional by source | [stage-3-custom-crews.md](stage-3-custom-crews.md) |
| 4 | Standing effects | Partially functional | [stage-4-standing-effects.md](stage-4-standing-effects.md) |
| 5 | Straw fate | Not functional via public dispatcher | [stage-5-straw-fate.md](stage-5-straw-fate.md) |
| 6 | Cost settlement | Fully functional by source | [stage-6-cost-settlement.md](stage-6-cost-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V33-01 (High, restated)** — `manage_harvest action=cart` cannot receive `cartId`/`cartCapacityBu` (absent from the schema vocabulary), so `assignGrainCart` (`harvest-logistics.ts:80-113`) writes an empty-id record at the fixed default 250 bu and computes `starvationRisk ≈ 0.722`; its only consumers remain `harvestLogisticsAlerts:235` and `assertHarvestLogisticsState:986-987`. The prior "caller-authored capacity" mechanism is **resolved**; the higher-severity "starvation never changes throughput/yield" claim remains.
2. **V33-03 (High, escalated from Medium)** — `fate` is absent from the schema vocabulary, so `manage_harvest action=straw` always returns `VALIDATION_ERROR` (`registry/harvest-logistics.ts:91-109`); `setStrawFate` is unreachable and no residue/nutrient consumer exists (`crop-completion.ts#residueKgHaForHarvest`).

## Now-fixed / re-verified items

- **V33-02 — FIXED (re-verified).** `bookCustomCrew` records are consumed by `handHarvestCrewCovers` (`registry-work-order-harvest.ts:48-60`, called at `:491`): an uncovered hand-harvest window returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` and `crewEnablingTool:'manage_harvest'`. Machine-harvest crew bookings remain advisory-only (residual, no new finding). **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** High 2 open finding(s). Resolved: V33-02 — crew booking gates hand harvest. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
