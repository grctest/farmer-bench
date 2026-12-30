# Score floor, bankruptcy, persistence and idle observation

Combined summary of [04-bankruptcy-terminal.md](04-bankruptcy-terminal.md), [05-score-floor.md](05-score-floor.md), [06-persistence.md](06-persistence.md) and [07-idle-observation.md](07-idle-observation.md).

## Bankruptcy and terminal state

The full-seed-1 no-op mechanics probe reached a terminal state at day 327 (tick 1,304) with `bankruptcyReason = persistent_negative_cash`. The four-way consistency probe (injected conditions) agreed across `bankruptcyReason`, `snapshot().navBasis`, dispatcher `end_phase` (`BANKRUPT`), `get_insolvency_status` and `scoreFarmRun().outcome`.

## Score floor

- Current opening score: 22,178,500 cents holding / 17,426,350 forced.
- Current no-op terminal: 6,676,246 holding / 4,249,496 forced; `outcome: bankrupt`; `profitCents: -17,935,803`.
- The committed fixture (`COMMITTED_BASELINE_GATE_INPUT`: 12,083,605, `completed`, and `docs/reference/scripted-year-baseline.json` opening 35,110,638) does not match the current engine; the no-op is not a positive score floor, and the committed floor is stale.
- The provisional no-op band (0.5–1.5) is not a strict floor and the current forced ratio is ~0.19, below its minimum.

## Persistence

When `createSession` is wired to a managed run store, a one-day no-op commits snapshots 0..4 and day logs for all four phases; manifest and archive verification pass. The default `farmbench run` no-op path does not create a store or archive (finding B-02).

## Idle observation

Day-1 idle observation has 18 alerts, 8 opportunities and a `crewHint`; terminal-day observation has 34 alerts, 8 opportunities and the same `crewHint`. The observation is actionable, not empty.

## Verdict

- Bankruptcy consistency: **pass**; full no-op reaches bankruptcy.
- Dual-basis scoring: **pass**.
- Committed score floor: **stale / not comparable**.
- Persistence: store/archive **pass when wired**; default no-op **not persisted**.
- Idle observation: **pass**.

