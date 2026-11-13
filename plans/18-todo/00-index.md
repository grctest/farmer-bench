# 18-Todo Split — Index (2026-11-12)

Forward-looking work breakdown derived from [18-programming-todo-plan.md](../18-programming-todo-plan.md)
(ledger + history) and [18-partial-audit.md](../18-partial-audit.md) (evidence).
**Superseded / duplicate ledger rows were dropped, not carried over.**
Remaining items with identical scope were merged into single best-concept entries — one row per task, no increments.

## The two lanes

| Lane | File | Rule |
| --- | --- | --- |
| **A. External-review queue (code-complete, do not code)** | [10-external-review-queue.md](10-external-review-queue.md) | Provisional/calibration-gated items. NO code changes except review-driven ones. Promoting any of these to Complete requires the M13-10 domain review, not more engineering. |
| **B. Needs coding (parallel-agent chunks)** | 21–27 below | Each chunk is an independent workstream a single agent can own end-to-end. |

Why the split: review-gated items must never sit beside coding items, or agents will "finish" them with code and misrepresent milestone gates.

## Coding chunks (disjoint file ownership — the parallelization contract)

| Chunk | Owns (exclusive) | Must NOT touch |
| --- | --- | --- |
| [21-agronomy-calibration.md](21-agronomy-calibration.md) | `engine/agronomy.ts`, `phenology.ts`, `soil*.ts`, `nutrient-*.ts`, `yield.ts`, `pests.ts`, `application-constraints.ts`, `harvest-moisture.ts`, `weather.ts`, `crop-completion.ts`, `timing-curves*`, `catalog/data/crops/*`, `grain-handling.json` | `events.ts` catalog (use 25's procedure), golden fixtures (use 26's refresh procedure) |
| [22-livestock-bees.md](22-livestock-bees.md) | `engine/livestock*.ts`, `dairy-operations.ts`, `bees.ts`, `apiary-*.ts`, `grazing.ts`, `housing*.ts`, `breeding*.ts`, `health*.ts` (livestock), `nutrition*.ts`, `processing*.ts`, `registry-livestock*.ts`, `registry/animal-care.ts`, `registry/housing.ts`, `registry-livestock-bees.ts`, `catalog/data/animals/*` | `finance-system.ts` (24), `scheduler/*` (23) |
| [23-scheduler-labour.md](23-scheduler-labour.md) | `engine/scheduler/*`, `labor*.ts`, `wellbeing-system.ts`, `upkeep.ts`, `household-system.ts`, `commercial-helpers.ts` (canonical home for shared simplifications), `carry-over.ts`, `tools/registry/scheduler.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/labor.ts` | `finance-system.ts` except via 24, `events.ts` catalog |
| [24-finance-credit.md](24-finance-credit.md) | `engine/finance-system.ts` (Night orchestration — exclusive owner), `finance.ts`, `credit.ts`, `lender.ts`, `leases*.ts`, `insurance*.ts`, `tax.ts`, `property-tax.ts`, `compliance.ts`, `coop*.ts`, `programs.ts`, `fsa.ts`, `engine/scoring.ts`, `registry/finance.ts`, `registry/insurance.ts`, `registry/leases.ts`, `season/*` | `market-system.ts` (25), `scheduler/*` (23) |
| [25-markets-logistics.md](25-markets-logistics.md) | `engine/market-system.ts`, `markets.ts`, `market-channels.ts`, `marketing-contracts.ts`, `input-market.ts`, `elevator.ts`, `drying.ts`, `storage-logistics.ts`, `logistics*.ts`, `safety*.ts`, `waste-system.ts`, `info-network.ts`, `transaction-friction.ts`, `specialty-contracts.ts`, `ancillary-income.ts`, `registry/markets*.ts`, `registry/inputs.ts`, `registry/storage.ts`, `registry/logistics*.ts` | `finance-system.ts` (24), `events.ts` catalog additions (propose, 24/26 review) |
| [26-scoring-validity.md](26-scoring-validity.md) | `validity/*`, `runner/results.ts`, `runner/timeline.ts`, `runner/personas.ts`, `runner/conduct.ts`, `runner/scenario-library.ts`, `runner/play.ts`, `replay-*.ts`, `narrative.ts`, `methodology*.ts`, `cli.ts`, `scripts/*`, `tests/golden/*` (refresh procedure owner), `docs/reference` generator | catalog values (propose to 21/22/24), engine behavior (no mechanic changes here) |
| [27-platform.md](27-platform.md) | `core/*`, `clock*`, `state/*`, `invariants*`, `persistence/*`, `run-manager*`, `tools/registry.ts`, `tools/dry-run.ts`, `runner/dispatcher.ts`, `runner/session*.ts`, `observe.ts`, `memory.ts`, `providers/*`, `settings*`, `.github/workflows/*`, `scripts/checklist-audit.ts`, `scripts/docs_tools.ts` | domain mechanics (no behavior changes here) |

Rules:
1. An agent works in exactly one chunk. Cross-chunk needs go in the chunk file as "needs from X", never as drive-by edits to X's files.
2. `bun test` on owned patterns must stay green; `tests/golden` must stay green (refresh only via 26's procedure, with CHANGELOG comparability entry).
3. Behavior changes update the asserting unit tests intentionally — never weaken an assertion to pass.
4. No new engine→engine duplicate paths: before wiring anything, `grep` for an existing wired equivalent (see the duplicate log in each chunk). One canonical helper per job; the other becomes a wrapper or is deleted with its tests.
5. Golden/no-op hashes move only for intended reasons (schema change, catalog hash). Anything else is a bug in your diff.

## Lane A vs B at a glance

- Lane A (10): calibration/provenance review, matrix conversion oversight, promotion votes. Human + domain-expert led.
- Lane B (21–27): everything with a code diff. Agent-parallelizable today.

## What this session already wired (2026-11-12, committed)

Dryer caps + `CAPACITY_EXCEEDED`, `enter_bin` gate, grain `move` action, prep-gated night-shrink decay + `SILO_HEATING` notice, `shouldDryOff`/`isWithdrawalComplete`/breeding gates/cull defaults/feed-term dairy yield/winter rations/feed-hazard/mineral write path/bee condemnation + standing/feed ETA/milk-gate unification, slip coupling/reserve dispatch/upkeep accrual/predicted-clear readout/resume telemetry + handover/truck slots/overdue notices/payroll posting/skills filter/household seam + injury + sick pay/real owner status/spray safety gate/`pay_payroll`, micro-loans/overdraft distress/covenants/lien guard/rollover/PP insurance/tax depreciation/expensing/underpayment/non-crop registry + premium + claims/co-op capital + departure + failure/crop-share settle + renewal/FSA day-215/terminal payout/compliance sweeps/FM extension/specialty docs + licence + slots/COD + ETA/waste tick/rumours/friction fees/buyer default/ancillary dominance + offers/exploit evidence/transcript plumbing/season seal. Deleted: `salePathSettlementCents`, `deferredPaymentDay`, `yearEndTaxSettlement` (all dead, zero callers).

## Status 2026-11-13 (re-audit — verified in tree + tests green)
Second wave landed since the wiring wave: per-crop maturity scale + golden curves + sweep, nutrient credit wiring,
RH schema + humidity drydown, stress weights + golden curves, pest loss-bands + resistance + labels (21); Jan-basis
timing fix (converted call sites, wheat special-case removed, cover_mix de-insured); graded tank-temp gate (22);
lifecycle property gate, overdue auto-cancel, distress signal set, pay_payroll dedup + Night auto-post revert (23);
gov product→loan mapping, lender standing band + guarantee, MMP penalties, tax forms/readouts, ARC writer, filing
audits in Night (24); appeal mirror, specialty docs/slots/restocking (25); M8-09/M9-06..13 ledger rows + evidence
wiring (checklist 65/65 tool+mechanic, nightly gate, metamorphic/baseline/exploit/performance in release path),
replay viewer + diff, season seal/content-hash, transcript export, pilot built, 3-crop driver + parity (26);
CI workflows restored (untracked), 28-register + findings (27). Personas gate flipped to pass. All duplicate-tool/
lint/tsc fallout from parallel sessions fixed and re-verified (T11 ×3, registry-schemas, scheduler-gate,
finance-credit test cast).

## Known failures routed to chunks (not regressions to hide)

- (None open. `conduct-probes` non-domination passes as of 2026-11-13 — keep as canary per 26-G.)
- `reference-drift` → regenerate via `bun run docs:tools` (gitignored artifact); green locally.
