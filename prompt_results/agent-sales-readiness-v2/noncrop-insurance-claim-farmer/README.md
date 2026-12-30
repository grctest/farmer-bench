# The noncrop-insurance-claim farmer

Audit of FarmBench for agentic readiness under one narrow lens: non-crop
(structure / equipment / other asset) insurance — policy encode/decode, the 80%
coinsurance requirement, the 30-day claim-notice rule, and a bounded indemnity.

Audited against `prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md` on
2026-12-30, re-derived from the current `src/` and `lat.md/` tree.

## Verdict

**Partially enforceable — gates are live, observability is incomplete, and the
named coinsurance helper is not on the live payout path.**

The core mechanics are real: encode/decode round-trips, `claimNoticeMet` enforces
the 30-day window from persisted evidence, coinsurance maths is applied in
`coinsurancePayoutCents` inside `claimPayoutCents`, event-backed losses flow
through `eventLossCents` / `eventMagnitude`, and a claim posts one balanced
`cash`/`other_income` ledger entry with a settled-key replay guard.

What an AI agent cannot yet rely on:

- `get_insurance_status` does not expose the 30-day notice window, the
  claim-time deadline, or a computed coverage share / penalty factor.
- `coinsurancePenaltyFactor` and `nonCropPolicyStatus` are dead from the tool
  layer; the live path recomputes the ratio inside `coinsurancePayoutCents`.
- Structure (`barn_fire`) cover has no event path — only `breakdown` and `fire`
  events carry a `targetMachineId`, and always to a machine.
- The non-crop renewal deadline alert names `enroll_non_crop_policy` (which
  refuses an existing policy with `ALREADY_FILED`) instead of
  `renew_non_crop_policy`.
- Incident-backed non-crop cover is agent-asserted: `open_incident` has no asset
  binding and no cost, and an incident still pays the full documented loss while
  the Night ledger loss is reduced by containment.

## Evidence classes used

- `source-verified` — read from the current tree, line-anchored.
- `runtime-probed` — exercised against a fixed seed with a bounded (few-tick)
  probe, not a full 365-day Season.

## Stage reports

| Stage | Document | Result |
|---|---|---|
| 1. Policy integrity | [stage-1-policy-integrity.md](stage-1-policy-integrity.md) | Partial — round-trip OK, status gaps |
| 2. Coinsurance | [stage-2-coinsurance.md](stage-2-coinsurance.md) | Math live; helper not on payout path |
| 3. Notice window | [stage-3-notice-window.md](stage-3-notice-window.md) | Enforced from persisted loss day |
| 4. Bounded recovery | [stage-4-bounded-recovery.md](stage-4-bounded-recovery.md) | Event path bounded; incident path is playbook-bound |
| 5. Outcome | [stage-5-outcome.md](stage-5-outcome.md) | One cash posting, no duplicate claim |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with
  exact file/symbol fixes.
- [verification.md](verification.md) — anchor resolution and probe record.

## Source of truth

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/information-programs.md#Insurance`
- `lat.md/finance-night.md#Insurance and payroll`
- `lat.md/events-markets.md#Event magnitude and breadth`
- `lat.md/finance.md#Ledger`
- `lat.md/tool-catalog.md#Money and risk`
- `src/farmbench/engine/non-crop-insurance.ts`
- `src/farmbench/engine/events-breadth.ts`
- `src/farmbench/tools/registry/insurance.ts`
- `src/farmbench/tools/registry/observe.ts`

