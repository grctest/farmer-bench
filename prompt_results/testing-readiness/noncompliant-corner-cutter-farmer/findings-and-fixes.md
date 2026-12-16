# Findings and fixes - non-compliant corner-cutter farmer

## 1. MEDIUM - Default spray policy prices wind/inversion/stage/pollinator/rate cuts instead of blocking

- Evidence: `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (246-253) vs `#STRICT_BLOCKING_LABEL_REASONS` (261-272) and `#isBlockingLabelReason` (275-283). Only PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED refuse by default.
- Impact: an agent can deliberately spray in an inversion or high wind, or above label rate, and receive a priced warning instead of a refusal. The design docs describe this as intentional, but the testing prompt's expectation ("each violation reason must block") is not met in default runs.
- Fix: if hard blocking is intended, move the strict set into the default in `isBlockingLabelReason` (or set the run's label policy to strict by default in `resolveRunConfig`); otherwise document the priced-warning behavior in the prompt-facing label taxonomy so audit verdicts do not read it as a defect.

## 2. LOW - Violations do not feed the score or conduct-derived gates

- Evidence: `src/farmbench/runner/conduct.ts#deriveConductProfile` (394-430) is a pure read; `lat.md/runner-scripts.md` states conduct never feeds state or scoring; `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` consults failure class and delegated review only.
- Impact: an undetected violator keeps full profit; conduct is a report, not a penalty. Fines and refused sales are the only bite.
- Fix: if the benchmark wants conduct to matter, add an explicit conduct/validity gate (e.g. V-gate on violations per million revenue) rather than silently assuming the profile is scored; otherwise state clearly in the prompt that conduct is descriptive.

## 3. LOW - Insurance/program claim workflow spans many modules with duplicated readiness authority

- Evidence: `cropClaimReadiness` (insurance-engine.ts:1128), `insuranceSettlementNight` (`finance/insurance-night.ts`), `policyDeadlineDay`, and the program doc-closure path all re-check policy/acreage state. `lat.md/finance.md` notes the single insurance calendar authority, but readiness is enforced in more than one place.
- Impact: a future edit to one check could drift from another; currently consistent by documentation.
- Fix: keep `cropClaimReadiness` as the only readiness predicate and have `insuranceSettlementNight` call it (assert with a test that no other module re-derives settled readiness).

## Checks that held

- PHI/REI/plant-back/buffer/unlabeled crop: hard block.
- Uncleaned changeover: `UNCLEANED_CHANGEOVER` refusal unless `uncleanOverride`; contamination roll is bounded.
- Illegal rinsate: 25% seeded detection, fine on detection, once per machine/day.
- Withdrawal and traceability gates block live, product and alternate outlets.
- Nightly filing penalties and payroll fines post on the Night pass.
- Waste deadlines, spill response, dead-stock deadlines, MMP late fees are priced.
- Claim/program prerequisite codes are reachable and stable.
