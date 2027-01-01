# 07 — Profit

## Persona intent checked here

Reconcile certification, PPE, compliance, injury, claim, cash and NAV effects; decide whether spending on prevention is economically rational for a 365-day season and keep technical/economic verdicts separate.

## Money paths in current source

| Spend / gain | Engine symbol | Ledger accounts |
|---|---|---|
| Certification exam (6,000c per attempt, pass or fail) | `engine/workforce.ts#attemptCertification` (1180) | debit `professional_fees`, credit `cash` |
| Training (125c) | `engine/labour-management.ts#trainWorker` via `labor-training.ts` | debit `professional_fees`, credit `cash` |
| PPE purchase (cost per unit, integer quantity) | `engine/labour-compliance.ts#buyPPE` (487) | debit `equipment` (asset), credit `cash` |
| Safety inspection booking (5,000c) | `tools/registry/labor.ts` (2209) | debit `insurance`, credit `cash` |
| Late filing penalty (immediate and Night follow-up) | `labour-compliance.ts#fileLabourFiling`, `#advanceLabourComplianceNight` | debit `fines`, credit `cash` |
| Safety incident (5,000c; unpaid amount to AP) | `engine/safety.ts#recordSafetyIncident` (159) | debit `professional_fees`, credit `cash`/`accounts_payable` |
| Payroll + 6 % covered comp premium | `tools/registry/labor-payroll.ts` (19), `workersCompPremiumCents` | debit `labor`/`insurance`, credit `cash` |
| Injury comp claim (deductible or full) | `engine/labor-system.ts` (1050–1095), `workersCompClaimCents` | debit `insurance`, credit `cash` |
| Lost labour | `WorkerInjuryState.daysRemaining` (2 minor / 4 serious) removes the hand from `workerAvailable`; wages remain payable | no separate posting (opportunity cost) |

## Source-derived hazard arithmetic (not a run)

- `safetyIncidentRate(uncertified, 0.0002, fatigue 0)` = 0.0002; `certified` = 0.0001. `rollInjury` additionally requires `hoursWorked >= 8`.
- `ergonomicInjuryRate(12 h, fatigue 0, ppe 1, uncertified)` = `min(0.002, 6 * 0.00008)` = 0.00048; certified = 0.00036; at full strong-PPE coverage (0.2, certified) ≈ 0.000072.
- A worker scheduled 8 h/day every day has roughly `(0.0002 + 0.00016) * 365 ≈ 0.13` expected injuries/year; at 12 h/day ≈ `(0.0002 + 0.00048) * 365 ≈ 0.25`.
- Covered comp claim farm cost is capped at the 5,000c deductible (`workersCompFarmCostCents`), so expected covered claim cost for a two-hand 12 h crew is roughly `0.5 * 5,000 ≈ 2,500c/year`, while certifying two spray hands costs `12,000c` (two exams at 6,000c with ≤70 % pass probability, expected higher) plus 6,500c for one `applicator_respirator` (which does not cover both hands) plus 12,000c for a `fall_harness` if bins are used.
- Conclusion (source arithmetic only): prevention **does not pay back from avoided covered comp claims alone**; it is economically justified only if the crew is uncovered (`workersCompFarmCostCents` returns the full claim: minor 15,000 + wages), or through avoided lost labour/churn. This is the core "economic viability" caveat for the persona.

## NAV and settlement

- NAV is computed in `engine/scoring.ts#scoreFarmRun`: cash and asset schedules, ledger receivables/prepaids, and ledger liabilities (`accounts_payable`, `taxes_payable`). The `equipment` ledger account used for PPE is **not** a NAV bucket, so PPE cost reduces NAV immediately and never recovers (consumable accounting).
- Comp claims, fines, professional fees and insurance premiums reduce cash (and therefore NAV) at posting time. Unpaid incident cost lands in `accounts_payable`, which is deducted at the terminal assessment.
- `ledger` is balanced on every posting (`assertLedgerBalanced` via `assertStateInvariants`), and `finance.cashCents` is recomputed from the ledger by each tool.

## Evidence matrix

| Claim | Exact symbol | Evidence class |
|---|---|---|
| All certification/PPE/claim spend paths post balanced entries | `engine/ledger.ts#postLedgerEntry`; callers above | source-verified |
| PPE is capitalized to `equipment`, which NAV does not include | `engine/labour-compliance.ts#buyPPE`; `engine/scoring.ts` | source-verified |
| Comp claim farm share is deductible-or-full | `engine/labour-management.ts#workersCompFarmCostCents` | source-verified |
| Hazard base rates and strain cap | `engine/safety-system.ts#safetyIncidentRate` (6), `#ergonomicInjuryRate` (21) | source-verified |
| Injury removes a hand for 2/4 days while wages remain payable | `engine/labor-system.ts#rollInjury` (246), `engine/labor.ts#workerAvailable` (518) | source-verified |
| Safety levers are advertised in observations | `engine/profit-opportunities.ts` (404–417) | source-verified |

## Stage assessment

- **Technical**: partially functional (see F-01..F-08); money paths are live and balanced.
- **Economic**: **not verified** — no fixed-seed 365-day run. Source arithmetic suggests the protective investment is not self-financing on covered comp costs alone, which is a persona-level economic risk rather than a source defect.

## Post-remediation status (2026-12-31)

The Technical assessment above is the pre-remediation snapshot. All F-01..F-08 defects are implemented and verified; the money paths and NAV treatment described above were re-verified unchanged, and the Economic verdict remains "not verified" (no season run was authorised).

