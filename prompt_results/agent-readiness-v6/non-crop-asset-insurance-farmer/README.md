# Agent-readiness audit — the non-crop-asset-insurance farmer

**Scope.** One narrow production strategy, audited source-first against the current
`src/farmbench` tree: the agent insures **buildings and machinery** under a non-crop
policy, then tests premium, coinsurance, notice, inspection and lapse on an actual
asset loss. Crop insurance and non-crop claims are audited only where this asset
policy depends on them.

**Verdict.** The strategy is **not agent-ready**. The engine maths
(`coinsurancePayoutCents`, `claimNoticeMet`, `nonCropLapsedYear`, `claimPayoutCents`,
`indemnityCentsFromPolicy`) is live and source-verified, and the Night premium and
ledger/NAV path posts once. But the provider-facing tool surface has three Critical
schema holes that make purchase, read-back and claim inoperable for a
schema-conformant agent, and the underwriter inspection gate is dead code (INS-02,
still open). A structure fire also cannot produce an event-backed loss for a building
policy, and incident losses are neither asset-bound nor containment-aware.

| Severity | Count |
| --- | --- |
| Critical | 3 |
| High | 3 |
| Medium | 3 |
| Low | 2 |

## Report map

| Document | Contents |
| --- | --- |
| [stage-1-policy-authority.md](stage-1-policy-authority.md) | Stage 1: policy authority — catalog/state rate, premium, deductible, coverage election, Night premium posting. |
| [stage-2-inspection.md](stage-2-inspection.md) | Stage 2: inspection — `underwriterInspection` gate and its (missing) caller (INS-02). |
| [stage-3-loss.md](stage-3-loss.md) | Stage 3: loss — documented peril, real asset damage, derived loss evidence. |
| [stage-4-claim.md](stage-4-claim.md) | Stage 4: claim — notice clock, coinsurance, indemnity posting, observation. |
| [stage-5-lapse.md](stage-5-lapse.md) | Stage 5: lapse — lapse marker, denial, re-enrolment, durability. |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact file/symbol fixes and positive/negative regression scenarios. |
| [verification.md](verification.md) | Persona, evidence classes, source read list, resolved-since-prior-audit, runtime status. |

## End-to-end loop summary (all applicable gates)

Legend: **PASS**, **PARTIAL**, **FAIL**, **N/A** (gate does not apply to that stage).
Every cell is **source-verified** unless marked otherwise; no runtime probe was run.

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Policy authority | PARTIAL (NCAI-01) | PASS | FAIL for schema-driven call (NCAI-01) | PARTIAL (NCAI-07) | PASS | PASS | PASS |
| 2 Inspection | FAIL (NCAI-04) | FAIL | FAIL | FAIL | FAIL | N/A | N/A |
| 3 Loss | PASS | PARTIAL (NCAI-05) | PASS | PARTIAL (NCAI-06) | PASS | N/A | N/A |
| 4 Claim | FAIL (NCAI-03) | PARTIAL | PASS handler | PARTIAL (NCAI-06, NCAI-09) | PARTIAL (NCAI-02) | PASS | PASS |
| 5 Lapse | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

**Overall:** 0 of 5 stages fully functional. Stage 5 is the only stage where every
applicable gate passes.

## Persona (recorded before evidence; not a profitability claim)

- **Seed**: `3` — chosen as the committed lens/reference seed (`lat.md/scoring.md:
  "all 120 lenses … recorded on seed 3"`; `lat.md/validity-evidence.md:17`). **committed-artifact**.
- **Ruleset**: `realism_v1`, the sole ruleset (`lat.md/architecture.md:23`,
  `lat.md/runner-internals.md:53`). **source-verified**.
- **Opening scenario**: canonical standard 365-day opening (difficulty `standard`,
  observability `full`); the canonical opening is the one that keeps default hashes
  frozen (`lat.md/engine-support.md:49`). **source-verified**.
- **Horizon**: 365 days / 1,460 ticks (`lat.md/simulation.md:47`; V5 one-crop-year
  horizon, `lat.md/validity.md:11`). **source-verified**.
- **Runtime behavior: NOT re-probed.** No fixed-seed dispatcher probe was authorized;
  no model provider or test command was invoked. All findings are source-derived
  (static reads plus the registry's own seed-free `exportToolSchemas()` descriptor
  export). Seed 3 profitability is not assumed and was not measured.

## Top findings

1. **NCAI-01 (Critical)** — `enroll_non_crop_policy` exported schema omits
   `sum_insured_cents`, `deductible_cents` and `carried_cents`; a schema-conformant
   purchase is always rejected (`sumInsuredCents` defaults to 0).
2. **NCAI-02/03 (Critical)** — `get_non_crop_insurance` and `claim_non_crop_loss`
   exported schemas omit `policy_id`; the read tool rejects a guessed key at the
   closed boundary and both handlers resolve `UNKNOWN_POLICY` for a schema-driven
   agent.
3. **NCAI-04 (High, INS-02 still open)** — `underwriterInspection` /
   `inspectNonCropPolicy` have no tool or Night caller; the inspection gate, its
   exclusions and its marker are never produced or observed.
