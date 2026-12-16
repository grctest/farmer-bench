# Owner hours and ancillary income - agent-readiness audit

Lens: off-farm wages and custom-work income must respect the published
owner-hour limit, while owner fatigue stays an operational workload signal.
Scenario: fixed seed `1`, `realism_v1`, canonical opening, 365-day horizon, public
tool surface only; no live model provider.

**Verdict: READY-WITH-GAPS.** Income is capped per phase and per season and a
capped call still posts the accepted cash. But the 12-hour check is a local
constant that is skipped when `ownerHours` is omitted, it is not reconciled with
the catalog owner band or with hours already worked, and ancillary hours are
never charged back to owner workload.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Discovery | [01-discovery.md](01-discovery.md) | `get_owner_status` + provider-visible tool. |
| 2 | Wage settlement | [02-wage-settlement.md](02-wage-settlement.md) | Posted once, capped, `OK`. |
| 3 | Hour conflict | [03-hour-conflict.md](03-hour-conflict.md) | Rejected only when the arg is present. |
| 4 | Custom-work parity | [04-custom-work-parity.md](04-custom-work-parity.md) | Harvest evidence required; same bypass. |
| 5 | Season and phase caps | [05-season-and-phase-caps.md](05-season-and-phase-caps.md) | Truncated amounts returned to caller. |

See [findings-and-fixes.md](findings-and-fixes.md), which pairs each finding
with a positive and a negative regression scenario.

## Evidence labels

**source-verified** = read in this checkout (`src/farmbench/engine/ancillary-income.ts`,
`src/farmbench/tools/registry/finance.ts`); **committed-artifact** = lat.md
statements; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
