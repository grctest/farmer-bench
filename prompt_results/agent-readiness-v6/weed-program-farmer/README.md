# Weed-program farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** — technical support strong; persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI command, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was recorded because no probe was run; horizon is the nominal 365-day `standard` season. Claims are **source-verified**, **committed-artifact**, or **historical**; nothing is **runtime-probed**.

## Technical support (source-verified)

The weed loop is wired end to end with correct per-tick units. `engine/agronomy.ts:979-993` calls `soil.ts#advanceWeedSeedbank` and `#decayHerbicideCarryover` with `days: 1 / AGRONOMY_TICKS_PER_DAY`, so growth/decay are not multiplied by the number of ticks per day. `tools/registry/field-work-resistance.ts#withRecordedSprayMode` stamps a mode on the booked spray order, `agronomy.ts#fieldMoaResistance` persists resistance, and `application-constraints.ts#resistanceFactorAfterSpray` supplies same-mode/under-dose/tank-mix increments. `agronomy.ts#weedCompletionCharges` (caller at `:1616`) posts one charge per completed weed order using the same resolved implement as completion; `weedToolDecision` gates stage eligibility; `tillagePolicySettlement` is called by `agronomy-field-weather.ts:119`; `refinedRotationQualityFactor` is called by `agronomy.ts:1521`. Support is partial because charge deduplication relies on memo substrings and unlabelled products fall back to product id as a mode.

## Economic viability (not verifiable from source)

No fixed-seed persona run; the published reference is a **committed-artifact** for the scripted driver only. Rotated chemistry, mechanical control and treadmill economics are unmeasured.

## Severity counts

Critical 0 · High 0 · Medium 2 · Low 1

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (technical) |
| 2 | Seedbank and carryover | [stage-2-seedbank-and-carryover.md](stage-2-seedbank-and-carryover.md) | Fully functional (technical) |
| 3 | Mode rotation | [stage-3-mode-rotation.md](stage-3-mode-rotation.md) | Partially functional |
| 4 | Mechanical control | [stage-4-mechanical-control.md](stage-4-mechanical-control.md) | Partially functional |
| 5 | Tillage and rotation | [stage-5-tillage-and-rotation.md](stage-5-tillage-and-rotation.md) | Fully functional (technical) |
| 6 | Label gates | [stage-6-label-gates.md](stage-6-label-gates.md) | Fully functional (technical) |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **M-41-1:** `weedCompletionCharges` deduplicates by checking whether any ledger memo contains `(<order.id>)` — a substring test that can suppress a legitimate charge.
- **M-41-2:** `withRecordedSprayMode` uses the product id itself as the mode for unlabelled products, so distinct unlabelled products never share a same-mode streak.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
