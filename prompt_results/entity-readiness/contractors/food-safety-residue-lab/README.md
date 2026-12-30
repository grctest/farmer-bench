# The food-safety residue lab — FarmBench individual-entity audit

Audit of the `food_safety_residue_lab` testing service for
`prompts/plan-prompt/contractors-21-food-safety-residue-lab.md`, re-derived from current
source on 2026-12-28. Source-first pass: no `agent-readiness*`, `code-quality*`, sales or
environmental report was consulted; no `plans/` or `deferred/` doc was read.

## Verdict

**Partially functional** — the residue-lab surface exists once, is provider-visible, and
the sale-side withdrawal/residue/traceability gates, ledger postings, NAV write-down and
invariants are wired. Two Critical defects break the entity today: `RESIDUE_HOLD_ACTIVE`
is an unregistered tool result code (dispatcher converts it to `HARNESS_ERROR`), and a
harvested honey lot carries no lineage so every honey sale is rejected
`TRACEABILITY_INCOMPLETE`. The prompt's "H-1 resolved" note is contradicted by current
source (`run_residue_test` still hard-codes `withdrawalActive: false`).

- **Technical support:** Partially functional (12-stage trace complete; 2 Critical,
  3 High, 7 Medium, 3 Low findings).
- **Economic result:** Not verifiable — no fixed-seed 365-day run was executed
  (operator authorization not given). Only source-derived arithmetic is reported (see
  [12-profit-repeatability.md](12-profit-repeatability.md)).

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
| Executed | Partial | Real handler mutates inventory + ledger; `testKind` ignored by the draw |
| Effective | Partial | Sale gates read state; honey sales broken by lineage; donation parity gap |
| Observable / recoverable | Partial | Withdrawal/fine visible; lab fee undiscoverable; one phantom `enablingTool` |
| Settled / durable | Partial | Fee posts once; fine skipped when cash short; invariants + tick hold |
| Repeatable / economical | Not verifiable | Replay after a first failure re-rolls and re-charges |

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
