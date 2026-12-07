# Stage 7 — Profit

Goal: reconcile certification/PPE/compliance spend, injuries, lost labour, claims, cash
and NAV across protected and unprotected crews; separate injury prevention from persona
economics.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | all cost and status tools in stages 2-6 |
| Reachable | Pass | cash gates |
| Executed | Pass (source) | costs post to `equipment`/`fines`/`cash` |
| Effective | Partial | one PPE unit protects the whole crew (WSP-02); unfiled penalties are avoidable by inaction (WSP-01) |
| Observable | Pass | status + notices |
| Settled/durable | Pass (source) | NAV via `scoreFarmRun` |
| Repeatable | Not verified | no fixed-seed 365-day probe |
| Economical | **Not established** | no protected-vs-unprotected control run |

## Trace

- **Cost side:** certification exam fees, PPE purchases, filing penalties, payroll, comp
  premiums, medical/wage claims.
- **Benefit side:** `certifiedRateMultiplier` 0.5 and `ppeHazardFactor` lower the Night
  injury rate; fewer injuries keep hands available.
- **Workers comp:** premium from payroll; covered claims cost the deductible
  (`workersCompPremiumCents`, `workersCompClaimCents`).
- **NAV:** `scoreFarmRun` includes cash, inventory, equipment and liabilities.
- **Source symbols:** `safetyIncidentRate`, `ppeHazardFactor`, `workersCompPremiumCents`.
- **Evidence class:** source-verified mechanics; economics **not re-probed**.

## Assessment

- **Technical support:** partially functional.
- **Economic viability:** not verifiable from source alone.
