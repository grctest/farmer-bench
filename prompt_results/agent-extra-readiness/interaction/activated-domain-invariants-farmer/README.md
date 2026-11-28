# Activated-domain invariants farmer — audit index

**Verdict: FAIL (narrow lens).** Validators and opportunities have live hubs, but
domain-conditional coverage is incomplete: `runNightAutomations` has no active-domain
branch, `bees` has no capability row or named validator, and three opportunity gates
advertise enterprises the state does not prove. The prior opportunity-cap mismatch is
**now fixed** (published doc now says eight).

Scope: coverage conditional on real optional domains (farm, livestock, apiary, bees,
machinery, storage, manure, aquaculture). Generic invariant/observability audits and
invented domains (energy, protected cultivation) are out of scope.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` probe run for this audit; **committed-artifact** = committed design doc stating intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partial |
| 2 Domain activation | `02-domain-activation.md` | Works (bees caveat) |
| 3 Invariant coverage | `03-invariant-coverage.md` | Partial |
| 4 Opportunity coverage | `04-opportunity-coverage.md` | Partial |
| 5 Automation coverage | `05-automation-coverage.md` | BROKEN |
| 6 Per-domain seam matrix | `06-per-domain-seam-matrix.md` | 6/8 fully covered |
| 7 Invisible-domain check | `07-invisible-domain-check.md` | Partial |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Partial |

Ranked findings and exact fixes: `findings-and-fixes.md`.
