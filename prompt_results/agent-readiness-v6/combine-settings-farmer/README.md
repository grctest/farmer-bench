# Combine-settings farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (`b22a8a34`) is **historical** only; all claims re-derived from current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional — and materially worse than the prior audit's Low-only picture. The persona's entire edge (machine tuning) is **dead at the public dispatcher**: the five advertised combine settings are absent from the closed validation vocabulary, so every call that supplies them is rejected before the handler (V32-01, **High, escalated from Low**). Generic harvest, headers, rocks, timing and fleet recovery remain source-supported; the double-count guard is verified (V32-02), and the header-mismatch misleading field remains fixed (V32-03).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day tuning-season run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Seven stages of prompt 32 §3. Custom crews, drying, marketing and machine acquisition excluded except where a harvest-loss decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Machine readiness | Fully functional by source | [stage-2-machine-readiness.md](stage-2-machine-readiness.md) |
| 3 | Settings | Not functional via public dispatcher | [stage-3-settings.md](stage-3-settings.md) |
| 4 | Header and rocks | Fully functional by source | [stage-4-header-rocks.md](stage-4-header-rocks.md) |
| 5 | Timing | Fully functional by source | [stage-5-timing.md](stage-5-timing.md) |
| 6 | Settlement | Fully functional by source | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V32-01 (High, escalated from Low)** — `harvest_field` (`field-work.ts:418-438`) advertises `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, but none occurs in `input-schema-fallbacks.ts` or `registry.ts`. The generated closed `validationInputSchema` (`registry.ts:594-631,418-433`) rejects them at `tool-validation.ts:59-68` (called at `dispatcher.ts:1291`), so handler bounds checks (`registry-work-order-harvest.ts:354-395`) and `engine/harvest.ts#combineLossFromSettings:248` cannot be reached with tuned settings.
2. **V32-02 (Low, verified guard)** — two loss calculators coexist but `combineLossApplied` prevents double application.

## Now-fixed / re-verified items

- **V32-03 — FIXED (re-verified).** The header-mismatch rejection response no longer displays `mismatchLossPct` (`registry-work-order-harvest.ts:239-250` returns only `fieldId`, `headerId`, `cropId`, `detail`); priced loss requires explicit `mismatchOverride:true`, an acknowledged risk decision. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** High 1, Low 1 open finding(s). Resolved: V32-03 — header-mismatch projected-loss field. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
