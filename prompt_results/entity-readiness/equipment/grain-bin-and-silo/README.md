# The grain-bin-and-silo manager (`grain_bin_hopper` / `grain_bin` / `silo`) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Verdict | Summary |
|---|---|---|
| Technical support | **Partially functional** | The bin-prep clock (180 d / 0.6 / 0.45 / 1.0), wet-holding clocks, mixing spread, night shrink, heating loss, mycotoxin sample grade, storm/flood exposure, entry safety gates, repair, resale and most recovery codes are source-wired to Night and sale callers. Two core identity seams are broken: the `silo` has no storage structure, and the opening `grain_bin_hopper` is not linked to the `grain_bin` asset that fails, so the advertised .25 failed-structure spoilage step never reaches the persona's bin. |
| Economic viability | **Not verifiable** | No fixed-seed 365-day dispatcher run was executed (no runtime probe authorized). Prep/fill/draw, shrink and sale arithmetic is source-derived; it does not establish storage profitability for any seed. |

## Persona and scope (recorded, not re-probed)

- **Fixed seed (analysis lens only):** `gb-audit-2026` — recorded for reproducibility of evidence, never dispatched.
- **Ruleset:** `standard` (Night prep multiplier is active in every ruleset per `src/farmbench/engine/market-system.ts:562`).
- **Opening scenario:** default `createOpeningState` (`src/farmbench/engine/scenario.ts:113`, `:190`, `:818`) — one `grain_bin_hopper` structure (1000 bu, condition 70, `resaleValueCents` 800,000 at condition 70) plus `grain_bin` (due day 160) and `silo` (due day 210) infrastructure assets, both condition 70.
- **Horizon:** one 365-day year, 4 phases/day (`src/farmbench/engine/tick.ts:26`); a second-year repeatability check is reasoned from year-boundary arithmetic, not executed.
- **Out of scope:** livestock nutrition, greenhouse, processing line except where a stored lot feeds a grade gate or buyer.

No `bun test`, no check chain, no live provider and no dispatcher probe were run. Runtime behavior was **not re-probed**; all findings are **source-verified** unless labelled otherwise. Historical report files in this folder were treated as leads only and overwritten.

## Findings by severity

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 1 |

Top findings: **GB-OPEN-BIN-FAIL-LINK** (opening hopper bin unlinked from the failing `grain_bin` asset → .25 spoilage step and failed-bin store refusal never fire), **GB-SILO-SEAM** (silo is only an infrastructure asset, no storage structure), **GB-INVARIANT-FAILED-BIN** (state invariants do not reject a lot held in a failed bin at healthy rates).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Capability and compatibility](02-capability-compatibility.md) | Partially functional |
| 3 | [Best and worst conditions](03-best-worst-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation and capacity](05-operation-capacity.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter, cold and storm exposure](08-winter-cold-storm-exposure.md) | Fully functional |
| 9 | [Interaction with crops, livestock and storage](09-interaction-crops-livestock-storage.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit notes.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.
