# The co-op patronage farmer — agentic readiness audit

Fixed-seed (`--seed 1`) audit of FarmBench's co-op patronage sales tech tree
over a 365-day crop year, under the lens *half cash, half equity, with a NAV
haircut, capital calls and a failure write-down*.

- Prompt: `prompts/sales-prompts/37-coop-patronage-farmer.md`
- Re-derived from current source and live dispatcher probes on 2026-12-29.
- Evidence classes: `source-verified` (file/symbol chain) and
  `runtime-probed` (fixed-seed `--seed 1` dispatcher output in `run/`).

## Verdict

**Core loop works end-to-end** — with **one high-severity membership-gating
defect** and minor observability gaps.

The suspected dead/advisory seam (`patronageSplitCents` / `coopEquityValueCents`
being advisory-only) **does not exist**. Both helpers are live:

- `src/farmbench/engine/finance/transfers-night.ts#patronageNight` calls
  `patronageSplitCents(totalPatronage, PATRONAGE_CASH_PCT)`.
- `src/farmbench/engine/scoring.ts` binds `coopEquity` NAV to
  `coopEquityValueCents(state.extendedSystems?.coop?.equityCents ?? 0)`.

A fixed-seed 365-day dispatcher run showed real cash, real equity, a real NAV
haircut, a real day-44 capital call settlement, and a real failure write-down
(see `run/probe-coop-season.output.txt`).

The material defect: after a co-op failure or departure, membership-mutating
tools still gate on `coop !== undefined`, not `coopMembershipActive(state)`, so
a failed/departed member can still deliver to the co-op and re-earn patronage
(`run/probe-coop-gating.output.txt`). See `findings-and-fixes.md`.

## Evidence summary

| Stage | Result | Evidence |
|---|---|---|
| 1. Orientation | Pass, minor gap | `get_observation` exposes membership/equity/patronage due; `get_coop_status` omits patronage due |
| 2. Split | Pass | 25,000c patronage posted 12,500c cash + 12,500c equity |
| 3. NAV haircut | Pass | 100,000c equity → 85,000c NAV bucket; 122,500c → 104,125c; failure → 0 |
| 4. Night posting | Pass | `patronageNight` called by `createFinanceSystem`; taxable income +25,000c |
| 5. Capital calls | Pass | Day-30 issue (10,000c), day-44 settle (cash −10,000c, equity +10,000c) |
| 6. Failure | Pass (core) / gap (gating) | Write-down posts 122,500c loss, wipes equity, lowers NAV; post-failure delivery still allowed |
| 7. Tools | Pass | 9 co-op tools reachable through the dispatcher; caller prices rejected |
| 8. Settlement & evidence | Pass | Value lands in cash, equity, NAV and taxable income |

## Report contents

- [verification.md](verification.md) — method, probe preconditions and evidence classes
- [01-orientation.md](01-orientation.md) — observation and finance reads
- [02-split.md](02-split.md) — `patronageSplitCents` cash/equity split
- [03-nav-haircut.md](03-nav-haircut.md) — `coopEquityValueCents` in scoring
- [04-night-posting.md](04-night-posting.md) — `patronageNight` on the finance night path
- [05-capital-calls.md](05-capital-calls.md) — `settleDueCoopCapitalCalls` and call tools
- [06-failure.md](06-failure.md) — `writeDownCoopFailure` and membership gating
- [07-tools.md](07-tools.md) — tool exposure and caller-supplied price rejection
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed year synthesis
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- `run/` — fixed-seed probe scripts and captured outputs (evidence)
