# Combine-settings farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC), by direct reads after commits `d65e9624` and `b22a8a34`. Prior v6 deliverables (2026-11-27 20:11) are **historical** leads only; every gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Settings, headers, rocks, timing, fleet recovery and settlement are source-supported with live callers and one-time loss posting. Two Low seams remain (schema parity for `harvest_field`; a verified double-count guard), and the prior header-mismatch misleading-field gap is fixed.
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day harvest-tuning season probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 32 §3: orientation, machine readiness, settings, header/rocks, timing, settlement, profit. Custom crews, drying, marketing and machine acquisition are excluded except where a harvest-loss decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Machine readiness | Fully functional by source | [stage-2-machine-readiness.md](stage-2-machine-readiness.md) |
| 3 | Settings | Partially functional | [stage-3-settings.md](stage-3-settings.md) |
| 4 | Header and rocks | Fully functional by source | [stage-4-header-rocks.md](stage-4-header-rocks.md) |
| 5 | Timing | Fully functional by source | [stage-5-timing.md](stage-5-timing.md) |
| 6 | Settlement | Fully functional by source | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V32-01 (Low)** — `harvest_field` (`field-work.ts:382-390`) advertises five combine settings in prose but declares no `inputSchema`; `validateToolArgs` passes when schema is undefined, so Ajv structural validation is absent (handler bounds-checks remain).
2. **V32-02 (Low, verified guard)** — two loss calculators coexist (`combineLossFromSettings` at completion; `combineRotorLossPct`/`crackedGrainDockPct` at Night), but `combineLossApplied` (`crop-completion.ts:2217`, `machinery-system.ts:1277`) prevents double application. Guard verified, not a defect.

## Now-fixed / re-verified fixed items

- **V32-03 — FIXED (re-verified).** Prior "header mismatch loss is only live behind caller acknowledgement, and the rejection displays `mismatchLossPct`" claim no longer holds in full: the rejection response at `registry-work-order-harvest.ts:239-250` now returns only `fieldId`, `headerId`, `cropId` and `detail` — the misleading projected-loss field is gone. The priced loss still requires explicit `mismatchOverride:true`, which is a correct priced-risk decision, not an advertised capability dead.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
