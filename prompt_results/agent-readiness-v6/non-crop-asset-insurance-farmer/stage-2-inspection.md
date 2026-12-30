# Stage 2 — Inspection

**Gate:** `underwriterInspection` gates coverage on a real inspection with a
specific enabling tool.

**Verdict: Fail — dead engine code, no agent path** (`source-verified`,
still-open **INS-02**).

The inspection model exists only as pure helpers in the engine. No tool entry,
no Night caller, no persisted marker and no observation field connects it to a
policy. A policy can be purchased, billed and claimed without any inspection,
and no agent action can trigger one.

## Evidence matrix

| Gate / trace element | Evidence |
|---|---|
| Public tool | **none.** `insuranceToolEntries` (`src/farmbench/tools/registry/insurance.ts`) declares only `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss`. No inspection tool exists |
| Exact schema | **not applicable** — no registration means no provider schema |
| Registration / availability | `providerVisibleTools()` has no entry for inspection |
| Handler | **none** |
| Engine helpers | `underwriterInspection` (`src/farmbench/engine/non-crop-insurance.ts:291`), `nonCropInspectionKey` (`:315`), `inspectNonCropPolicy` (`:322`) |
| Engine mutation | none: `inspectNonCropPolicy` is a pure function returning `{ premiumUpliftPct, exclusions, renewalOffered, key }`; it never writes state |
| Scheduler / Night caller | **none.** `rg` finds `inspectNonCropPolicy` and `nonCropInspectionKey` only in tests; `underwriterInspection` only in tests and the public barrel |
| Persisted state / invariants | the `noncrop_inspection:<policyId>:<yearIndex>` marker is defined by `nonCropInspectionKey` but never written; no invariant covers it |
| Observation / alert | none; `get_insurance_status` does not expose inspection status or exclusions |
| Ledger / NAV settlement | none; an inspection would have to feed `renewalPremiumCents` / the renewal premium, which it does not |
| Exact source symbols | `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection`, `#inspectNonCropPolicy`, `#nonCropInspectionKey` |
| Evidence class | `source-verified` |
| Re-audit confirmation | **INS-02 confirmed still open** against the current tree; the named helpers have no production caller |

## What the helper would do

`underwriterInspection(upkeepDebtCents, recordsMissing)` returns:

- `premiumUpliftPct: 0.1` plus exclusion `NEGLIGENT_MAINTENANCE` when
  `upkeepDebtCents > 0`;
- `premiumUpliftPct: 0.2` plus exclusion `RECORDS_INADEQUATE` and
  `renewalOffered: false` when `recordsMissing`.

`inspectNonCropPolicy(state, policy)` derives `upkeepDebtCents` from the
insured machine's condition loss (only if the machine id equals the policy id)
and `recordsMissing` from a persisted
`noncrop_records_missing:<policyId>:<yearIndex>` marker — a marker that no
tool or Night pass writes.

None of these outputs feed the policy status (`get_insurance_status`),
the renewal premium (`settleDueNonCropPremiums` uses only the claim count), or
the claim payout.

## Verdict detail

- **Exposed: fail.** No tool.
- **Reachable: fail.** No action an agent can call.
- **Executed: fail.** No inspection record is persisted.
- **Effective: fail.** Coverage does not depend on an inspection.
- **Observable and recoverable: fail.** No status, notice or alert names an
  inspection or exclusion.
- **Settled and durable: n/a.**
- **Repeatable and economical: n/a.**

## Required fix (INS-02)

See [findings-and-fixes.md](findings-and-fixes.md) for the exact fix and two
regression scenarios. At a minimum, add an agent-callable inspection tool (or a
policy-status `action: 'inspect'` branch) that calls `inspectNonCropPolicy`,
persists the inspection marker, applies `premiumUpliftPct` and `exclusions` to
the renewal premium and coverage decision, and surfaces the result through
`get_insurance_status`. The current state is a helper-only shell and is not an
implemented loop.

