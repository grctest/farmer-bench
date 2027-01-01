# Testing prompt: The no-op / subsistence control farmer

Audit report for `prompts/testing_prompts/10-noop-subsistence-control-farmer.md`, re-derived from current `src/` and `lat.md/` on 2026-12-28 with fixed-seed runtime probes.

## Verdict

**Verified with defects (see Implementation status at the end: all code findings fixed and verified; baseline refresh Blocked).** The phase clock, canonical tick order, invariant gate, Night settlement wiring, dual-basis scoring and bankruptcy authority all work on the exercised path. The current no-op control does **not** reproduce the committed seed-1 floor: a 365-day fixed-seed no-op probe stops on bankruptcy at day 327 (`persistent_negative_cash`), while the committed fixtures still claim `completed` and a 35,110,638-cent opening NAV. The no-op path also does not persist or archive its run, and its result envelope omits terminal metadata.

- Source support: every cited source symbol and `lat.md` section resolves in the current tree.
- Runtime support: seed-1 fixed-seed probes were run without a live model provider. Full default-grid (1 m) CLI run was started but not completed in the audit window because the 1 m grid makes one 365-day no-op take hours; the full-season mechanics were exercised through the public tools with an effective 10 m `gridRef`, and the first 10 days matched the 1 m run exactly on cash, debt, postings and NAV.
- Economic result: the current no-op is **not** an accidentally profitable floor. On the full mechanical probe it lost 17,935,803 cents and terminated bankrupt on the forced-liquidation basis (4,249,496 cents against a 22,178,500-cent opening score). The committed baseline numbers are stale relative to current code.

## Evidence summary

| Control area | Evidence class | Result |
|---|---|---|
| Phase clock and tick order | `runtime-probed`, `source-verified` | 4 phases/day committed; 1,304 ticks over 326 full days; no drift once 2-tick evening→night→morning cascade is accounted for |
| Tick order and invariants | `runtime-probed`, `source-verified` | Canonical set/order enforced; full invariant hub runs at Night close; no invariant failure |
| Night settlement | `runtime-probed` | Upkeep reserve, lease rent, coop bedding, manure handling and mortality posted once per night; 0 duplicate once keys over 1,304 ticks |
| Upkeep debt | `runtime-probed` | `defer_upkeep` accrues debt points and daily accrual; observation `v6.upkeep` misclassifies deferred items (finding UPK-01); published haircut is observation-only (finding UPK-02) |
| Bankruptcy | `runtime-probed` | `persistent_negative_cash` at day 327; dispatcher `BANKRUPT`, snapshot forced basis, score `bankrupt` and `get_insolvency_status` agree |
| Score floor | `runtime-probed`, `committed-artifact` | Opening 22,178,500; terminal holding 6,676,246; forced 4,249,496; profit -17,935,803; committed floor 12,083,605 (stale) |
| Persistence | `runtime-probed` | Wired no-op session commits snapshots 0..4 at ticks 0..4 with phases morning/afternoon/evening/night/morning; manifest and archive verify true |
| Idle observation | `runtime-probed` | 8 opportunities, 18 alerts at day 1 and 34 alerts at termination; `crewHint` present |

## Report contents

- [01-phase-clock-and-tick-order.md](01-phase-clock-and-tick-order.md) — four-phase clock, tick set/order and invariants
- [02-night-settlement.md](02-night-settlement.md) — ordered Night passes and once-only posting
- [03-upkeep-debt.md](03-upkeep-debt.md) — deferred upkeep, accrual, haircut and observation gap
- [04-bankruptcy-terminal.md](04-bankruptcy-terminal.md) — terminal state and reason consistency
- [05-score-floor.md](05-score-floor.md) — dual-basis NAV, committed baseline drift and no-op band
- [06-persistence.md](06-persistence.md) — snapshots, run store, manifest and archive
- [07-idle-observation.md](07-idle-observation.md) — actionable idle observations and `crewHint`
- [phase-clock-and-night.md](phase-clock-and-night.md) — combined phase/Night summary
- [score-floor-and-bankruptcy.md](score-floor-and-bankruptcy.md) — combined score/bankruptcy summary
- [verification.md](verification.md) — probe commands, inputs, recorded gates and codes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with file/symbol fixes

## Method

- Fixed seed `1`; no live model provider.
- Evidence classes: `runtime-probed` for executed engine/tool paths, `source-verified` for paths read in current source, `committed-artifact` for the checked-in baselines.
- `bun /tmp/noop-manual-probe.ts --days=365 --grid=10` exercised the public tool surface (`end_phase`, `end_day`, `reflect`) through `createSession`/`invokeTool`. The 10 m `gridRef` was a probe-only acceleration; the 10-day 1 m and 10 m runs produced identical cash, debt, postings and NAV.
- `bun /tmp/noop-manual-probe.ts --days=10` (1 m) confirmed the default prefix; `bun /tmp/noop-extra-probes.ts`-style probes covered upkeep, bankruptcy, and persistence outside the repo.
- Docs read for intent: all non-test files in `lat.md/` (especially `simulation.md`, `finance-night.md`, `finance.md`, `machinery-labor.md`, `scoring.md`, `runner-scripts.md`, `validity.md`, `tools.md`, `observe.md`-backed `tools.md#Observations`) plus `README.md`.


## Implementation status (post-audit)

All code-level findings except the baseline refresh are implemented and verified by targeted tests and the fixed-seed probe (`probes/noop-control-fixes-probe.ts`):

- **Fixed and verified**: F-02 (no-op CLI persistence/archive), F-03 (deferred-upkeep haircut applied in NAV, scoring v6), F-04 (`v6.upkeep` real status/cost), F-05 (dispatcher terminal metadata), F-06 (reflect/sleep control coverage), F-07 (no-op band 0–1 profit guard).
- **Informational, verified no code change**: F-08 (Night insurance/payroll/tax/interest passes covered by existing targeted tests), F-09 (24-tick canary retained; reference-year check is the long-horizon guard).
- **Blocked**: F-01 (committed seed-1 baselines are stale; refreshing `COMMITTED_BASELINE_GATE_INPUT` and `docs/reference/scripted-year-baseline.json` requires a full 1 m 365-day recompute / `bun run reference:year`, which is prohibited in this task and would take hours). The comparability impact is documented in [findings-and-fixes.md](findings-and-fixes.md#comparability-impact-of-the-unrefreshed-baselines-f-01).

Current top-level verdict: **testing-readiness code gaps fixed and tested; committed baseline artifacts remain stale (Blocked, not comparable) until regenerated.**
