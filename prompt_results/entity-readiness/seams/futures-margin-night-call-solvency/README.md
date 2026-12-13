# Futures margin -> Night call -> solvency seam audit

Prompt: `prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md`

Seam: a futures position marked each Night, a maintenance floor that triggers a
margin call, and the resulting margin asset and payable reaching cash, credit
and NAV exactly once.

- Fixed evidence setup: seed **42**, current ruleset, opening scenario
  "standard diversified farm", horizon **365 days**.
- Runtime behaviour: **not re-probed** (no dispatcher probe authorised).
- Evidence classes: **source-verified** only; **historical** where a prior
  caveat is re-checked.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** Entry price, mark, floor and the
  settlement entries are engine-derived; the Night order settles expiry, marks,
  then enforces; the settlement posting is balanced on gain, loss and
  loss-beyond-margin (payable) branches; and NAV counts the posted margin once.
  But the cure deadline is day-scoped and breaks across the year boundary, the
  agent-facing position readout computes a different floor from the one
  enforced (and names the wrong enabling tool while hiding the deadline), and a
  call left over after a market recovery liquidates immediately on the next
  breach.
- **Economic result: Not demonstrated.** The margin deposit is a real cash
  transfer and losses beyond margin become a payable rather than minted cash,
  but no seeded run measures the hedge outcome.

## Index

| Document | Section-3 stage |
|---|---|
| [stage-1-position-authority.md](stage-1-position-authority.md) | 1. Position authority |
| [stage-2-night-mark.md](stage-2-night-mark.md) | 2. Night mark |
| [stage-3-floor.md](stage-3-floor.md) | 3. Floor |
| [stage-4-top-up.md](stage-4-top-up.md) | 4. Top-up |
| [stage-5-solvency-nav.md](stage-5-solvency-nav.md) | 5. Solvency and NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 0 - Medium 3 - Low 3. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Position authority | pass | pass | pass | pass | pass | pass | functional |
| 2 Night mark | pass | pass | pass | pass | pass | pass | functional |
| 3 Floor | pass | pass | pass | pass | **fail** | pass | partially functional |
| 4 Top-up | pass | pass | pass | partial | pass | pass | partially functional |
| 5 Solvency and NAV | pass | pass | pass | pass | partial | pass | functional (Low drift) |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Initial margin | 8% of engine notional | `markets.ts:1174-1178`, `market-system.ts` mark |
| Maintenance margin | 6% of mark notional x standing factor | `market-system.ts:1247-1256` |
| Cure window | 3 days | `market-system.ts:1259`, `:1392-1394` |
| Floor standing | neutral 50 gives factor 1 | `market-system.ts:1253-1255` |
| Settlement entries | balanced, payable for loss beyond margin | `market-system.ts:1197-1239` |
| Margin asset in NAV | `margin` ledger account, once | `market-system.ts:1486-1490`, `scoring.ts:851` |
| Deadline scope | day only, no year arithmetic | `market-system.ts:1392-1394`, `:1381-1383` |
