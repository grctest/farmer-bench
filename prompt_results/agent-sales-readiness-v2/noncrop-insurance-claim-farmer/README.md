# The noncrop-insurance-claim farmer

Audit of FarmBench for agentic readiness under one narrow lens: non-crop
(structure / equipment / other asset) insurance — policy encode/decode, the 80%
coinsurance requirement, the 30-day claim-notice rule, and a bounded indemnity.

Audited against `prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md` on
2026-12-30, re-derived from the current `src/` and `lat.md/` tree.

## Verdict

**Fully enforceable — all audited gates are live, status is observable, the
coinsurance helper is on the payout path, and every finding F1–F10 is
implemented and verified.**

Remediation on 2026-12-31 closed every gap the original audit found. The core
mechanics remain real: encode/decode round-trips, `claimNoticeMet` enforces the
30-day window from persisted evidence, `coinsurancePenaltyFactor` now drives the
live `coinsurancePayoutCents` path, event-backed losses flow through
`eventLossCents` / `eventMagnitude`, and a claim posts one balanced
`cash`/`other_income` ledger entry with a settled-key replay guard. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)
for the per-finding implementation table and
[verification.md](verification.md#post-implementation-verification-2026-12-31)
for the exact checks run.

The original audit gaps below are retained as history; each is now closed:

- `get_insurance_status` now publishes `coinsurancePct`, `penaltyFactor`,
  `requiredCents`, `claimNoticeDays`, `openLosses[]` and `nextClaimDeadlineDay`.
- `coinsurancePenaltyFactor` and `nonCropPolicyStatus` are live from the tool
  layer; the payout path calls the helper.
- Structure cover resolves through event `damagedAssetIds` /
  `damageWriteDownCents`, and incident claims require a bound asset write-down.
- The non-crop renewal deadline alert names `renew_non_crop_policy`.
- Incident documented loss uses the same deadline/containment formula as the
  Night ledger loss and cannot be claimed before the response deadline.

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

