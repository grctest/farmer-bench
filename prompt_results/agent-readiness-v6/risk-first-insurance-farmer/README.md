# Risk-first / insurance-and-survival farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: coverage, notices, appeals, incidents, disaster aid, Night settlement, and bankruptcy guards reach real handlers and post cash once, but crop-claim document completeness is accepted from a caller flag with no state-backed verification, making indemnity and appeal claims exploitable by self-attestation. Economic survival is not verifiable from source alone; no fixed-seed 365-day defensive run was executed.

## Scope

Buy crop/non-crop insurance, keep upkeep and payables current, watch event/forecast notices, file claims within windows, appeal denials, claim prevented planting/disaster aid, respond to incidents, and avoid bankruptcy. High-input yield optimization and new enterprises are out of scope.

## Method and evidence

- Source-only audit of the current tree, grounded by non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and the full prompt; registry → validation → dispatch → handler → engine → Night → observation → ledger/NAV → invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run.
- Evidence labels: **source-verified** and **committed-artifact** only; no **runtime-probed** claim.
- Parallel A1–A16 remediation may have changed source after this snapshot.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Coverage | Fully supported by source | [stage-2-coverage.md](stage-2-coverage.md) |
| 3 | Prevention and obligations | Fully supported by source | [stage-3-prevention-and-obligations.md](stage-3-prevention-and-obligations.md) |
| 4 | Incident response | Fully supported by source | [stage-4-incident-response.md](stage-4-incident-response.md) |
| 5 | Claims and aid | Partially functional | [stage-5-claims-and-aid.md](stage-5-claims-and-aid.md) |
| 6 | Settlement and solvency | Partially functional | [stage-6-settlement-and-solvency.md](stage-6-settlement-and-solvency.md) |
| 7 | Outcome and repeatability | Not verifiable | [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md) |

## Top open issues

1. **F16-01 (High)** — `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` `report_crop_loss` takes `documentsComplete` from the caller; `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` then treats it as satisfied evidence for year-end indemnity and appeal overturns, with no state-backed document check.
2. No runtime proof: dispatcher reachability, a fixed-seed 365-day defensive run, and denied/late claim recovery are unverified.
3. Payable-wall and solvency outcomes under the published cost model are unmeasured for this persona.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
