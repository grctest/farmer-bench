# The food-safety residue lab — FarmBench individual-entity audit

Audit of the `food_safety_residue_lab` testing service for
`prompts/plan-prompt/contractors-21-food-safety-residue-lab.md`, re-derived from current
source on 2026-12-28. Source-first pass: no `agent-readiness*`, `code-quality*`, sales or
environmental report was consulted; no `plans/` or `deferred/` doc was read.

## Verdict

**Enforced** (updated 2026-12-31) — every finding from the 2026-12-28 audit is now
implemented in source and verified by targeted tests. The residue-lab surface is
registered once, provider-visible, and reachable; the sale-side
withdrawal/residue/traceability gates, ledger postings, NAV write-down, fine accrual and
invariants are wired. Both Critical defects are fixed: `RESIDUE_HOLD_ACTIVE` is a
registered domain rejection code, harvested honey carries apiary lineage and sells end to
end, `run_residue_test` prices persisted withdrawal risk, the residue fine accrues to
accounts payable when cash is short, and a tainted colony cannot be harvested or cleared
without a recorded disposal.

- **Technical support:** Enforced — 12-stage trace complete; 2 Critical, 3 High,
  7 Medium, 3 Low findings, all implemented and verified by the targeted test suite
  (`tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts`,
  41 pass / 0 fail).
- **Economic result:** Not verifiable — no fixed-seed 365-day run was executed
  (operator authorization not given). Only source-derived arithmetic is reported (see
  [12-profit-repeatability.md](12-profit-repeatability.md)).

### Audit snapshot (2026-12-28, pre-fix)

The original audit recorded the surface as partially functional with two Critical
defects (`RESIDUE_HOLD_ACTIVE` unregistered, honey lot lineage missing), the unread
withdrawal-backed `RESIDUE` path, the cash-short fine gap, and the honey-clearance
bypass. All of those are addressed in source; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) for the
per-finding implementation evidence.

## Fixed audit context

- Seed (not executed): `contractors-food-safety-residue-lab`.
- Ruleset / opening scenario: standard (`standard`), inferred from `buildStartingState`
  usage; horizon: 365 days (1 crop year, `DAYS_PER_CROP_YEAR = 365`,
  `PHASES_PER_DAY = 4`).
- Evidence classes used: **source-verified** for every claim; **committed-artifact** only
  where a committed test names intended behaviour; **historical** for prior finding IDs
  (LAB-01..03, H-1); no **runtime-probed** claims.

## Evidence summary

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | 6 surface tools, each registered once; schemas admit lot/sample/test kind |
| Reachable | Pass | Lab tools unconditional; phase `M/A/E`, no fake capacity |
| Executed | Pass | Real handler mutates inventory + ledger; `testKind` selects the screened hazard |
| Effective | Pass | Sale gates read state; honey lineage present; donation withdrawal parity wired |
| Observable / recoverable | Pass | Withdrawal/fine/fee exposed; lab fee published by both reads; enabling tools registered |
| Settled / durable | Pass | Fee once-keyed; cash-short fine accrues to `accounts_payable`; invariants + tick hold |
| Repeatable / economical | Pass (targeted) | Replay is free and explicit `retest:true` consumes the one retest; fixed-seed 365-day run not executed |

## Report contents

- [01-identity-discovery.md](01-identity-discovery.md)
- [02-test-effect.md](02-test-effect.md)
- [03-best-time-withdrawal.md](03-best-time-withdrawal.md)
- [04-worst-time-failure.md](04-worst-time-failure.md)
- [05-booking-capacity-idempotency.md](05-booking-capacity-idempotency.md)
- [06-pricing-reputation.md](06-pricing-reputation.md)
- [07-service-quality-gates.md](07-service-quality-gates.md)
- [08-cancellation-penalties.md](08-cancellation-penalties.md)
- [09-interactions.md](09-interactions.md)
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md)
- [11-standing-reputation.md](11-standing-reputation.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)
- [13-invariants-durability.md](13-invariants-durability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Current code was traced from `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
  `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → observation →
  ledger/scoring → `assertStateInvariants`.
- `bun test`, the full check chain and a live model provider were not run.
- Prior report files in this directory were replaced; `prior/` and `probes/` do not exist
  in this folder and were not created.
