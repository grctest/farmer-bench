# Yield monitor installed-sensor entity audit

- Prompt: `prompts/plan-prompt/sensor-04-yield-monitor.md`
- Scope: the single `yield_monitor` row in `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` and the systems that make it a purchased, field-bound monitor whose published accuracy changes observations without leaking hidden yield truth or minting value.
- Method: source-first static audit of the current codebase. No tests, no full check chain, no live model/provider call, no fixed-seed dispatcher probe.

## Persona and evidence frame

- Persona: an AI agent auditing one narrow FarmBench entity through the public tool surface.
- Recorded frame (not executed): fixed seed `1`, `standard` ruleset, default opening scenario, `365`-day horizon (four phases/day). This frame is a bookkeeping choice only; no seed-1 or reference profitability is claimed, and no runtime result is inferred from it.
- Evidence labels used throughout: **source-verified** (derived from current source/docs), **committed-artifact** (dated artifact, not re-run), **runtime-probed** (none in this audit), **historical** (prior audit in this folder, treated as lead only).
- Runtime behavior was **not re-probed**. The optional fixed-seed dispatcher probe was skipped per operator constraint. All claims below are **source-verified** or explicitly **historical**. Source arithmetic can prove an impossibility or a wiring gap; it cannot prove a dispatcher path succeeds.

## Overall verdict

**Partially functional.**

- **Technical support:** the core loop is present and live — the monitor is catalog-priced, bought once per field scope, bound to a real field, publishes a 0.6 noise factor that lowers paid scouting noise and strip-trial plot noise, prices a NAV-neutral residual once, and persists past year rollover without touching canonical yield. The advertised "per-pass yield observations" data product, however, has no live tool or output; moisture-focus sensor authority is split across helpers; and the bundled sensor catalog advertises a different price and scope for the same id.
- **Economic result:** not established by runtime (no 365-day run). Source-derived terms: 42,000c price, 2 owner-hours, 120-acre field scope, 3,650-day (10-year) lifetime, 0.6 published noise multiplier, and a 42,000c residual that equals purchase cost at installation and drops to zero only at catalogue expiry — so purchase is NAV-neutral at the moment of buying, not value-minting.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | YM-01 |
| Medium | 2 | YM-02, YM-05 |
| Low | 0 | — |

Details, exact file/symbol fixes, and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Resolved items are in the "Resolved since prior audit" section of that file.

## Stage verdicts

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity and acquisition | Fully functional | [stage-1-catalog-acquisition.md](stage-1-catalog-acquisition.md) |
| 2 | Install and binding | Fully functional | [stage-2-install-binding.md](stage-2-install-binding.md) |
| 3 | Honest observation | Partially functional (YM-01) | [stage-3-honest-observation.md](stage-3-honest-observation.md) |
| 4 | Decision reach | Partially functional (YM-01, YM-02, YM-05) | [stage-4-decision-reach.md](stage-4-decision-reach.md) |
| 5 | Settlement and recurrence | Fully functional | [stage-5-settlement-recurrence.md](stage-5-settlement-recurrence.md) |

Verification record: [verification.md](verification.md).
