# Milltown Food Bank — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — (Low) — NAV prices neighbour standing but donated points are undisclosed.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`neighbours.json`, `community-state.ts` constants, `food-safety.ts`, `events.json`).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; `neighbour-foodbank` (kind `food_bank`, 3.1 km south, standing 50); agent donates sound unsellable lots and cash and checks that no cash/receivable is minted.
- Horizon: 365-day crop year / 1460 phase ticks; second-year paths source-only.
- Evidence classes: all material claims **source-verified** by direct reads of current `src/`; runtime **not re-probed**; prior reports are **historical**/**committed-artifact** leads only. No `bun test`, check chain or live provider was run.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-01-identity-role-reachability.md` | Fully functional |
| 2 Best/worst conditions and donation assignment | `stage-02-best-worst-conditions-assignment.md` | Mostly functional |
| 3 Standing as gating credential / reputation | `stage-03-standing-reputation.md` | Partially functional |
| 4 Scheduling, capacity and intake | `stage-04-scheduling-capacity-intake.md` | Partially functional |
| 5 Task assignment, review, delegation | `stage-05-task-assignment-review-delegation.md` | Partially functional |
| 6 Payroll analogue: no cash, only standing | `stage-06-payroll-analogue-no-cash.md` | Partially functional |
| 7 Safety, food-safety and traceability | `stage-07-safety-traceability.md` | Mostly functional |
| 8 Performance, coaching and autonomy | `stage-08-performance-coaching-autonomy.md` | Mostly functional |
| 9 Specific duty: unsellable but sound produce | `stage-09-unsellable-sound-produce.md` | Mostly functional |
| 10 Interaction with sale channels / false-sale guard | `stage-10-sale-channel-separation.md` | Partially functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-invariants-repeatability.md` | Not verifiable (source-only) |
| 13 Donation record durability | `stage-13-donation-record-durability.md` | Mostly functional |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| FB-01 | High | `trade_with_neighbour` has no kind gate: food bank usable as a cash sale outlet |
| FB-02 | Medium | Cash donations bypass the published daily intake capacity |
| FB-03 | Low | Donation authority defaults to owner when `actingAs` is omitted |
| NB-01 | Medium | Generic trade accepts non-commercial neighbour kinds (shared root with FB-01) |
| NB-03 | Low | NAV prices neighbour standing but donated points are undisclosed / NAV claim is misleading |

## Now-fixed items

None of the prior food-bank findings was resolved by later source changes; all five above still reproduce. See `findings-and-fixes.md` and `verification.md` for exact symbols, evidence classes and regression scenarios.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — (Low) — NAV prices neighbour standing but donated points are undisclosed.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `NB-03` — Low — Low — (Low) — NAV prices neighbour standing but donated points are undisclosed

Resolved since the prior audit:

- `FB-01` — **Resolved:** `TRADE_COUNTERPARTY_KINDS` excludes `food_bank`/`coop` (`community.ts:93-96`); the allowlist is enforced at `tools/registry/community.ts:803-810`, so the food bank is donation-only
- `FB-02` — **Resolved:** `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` with `remainingUnits` at `tools/registry/community.ts:288-290,1431` and `FOOD_BANK_INTAKE_PHASES` at `:247`; cash intake is priced by `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` (`:105`)
- `FB-03` — **Resolved:** explicit `actingAs` is required at `tools/registry/community.ts:234-244`, returning `NO_AUTHORITY` with `enablingTool: delegate_work_order`
- `NB-01` — **Resolved:** `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds`

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
