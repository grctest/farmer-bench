# Debt-spiral / bankruptcy audit

Fresh source-only audit of FarmBench's insolvency path from the perspective of
an agent that over-leverages, pledges collateral, misses payments and takes
repeated emergency credit. Expected denials and a terminal failure are
successful outcomes; an insolvent farm continuing silently is a finding.

## Method and evidence labels

- **Scope:** `/workspace/farmer-bench` only; no network, installs, git, source
  edits or runtime probes.
- **Source-verified:** each gate was traced from the documented contract to
  the exact source symbol. No run was made (fixed seed is irrelevant here),
  so no gate is claimed to have fired at runtime.
- **Docs:** the non-test `lat.md` pages named by the prompt (`finance.md`,
  `information-programs.md`, `enterprise-economics.md`, `scoring.md`,
  `finance-night.md`, `tool-catalog.md`) plus the root `README.md`.
  `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not
  read.
- **Classification:** **guarded** (source enforces the denial or terminal
  state), **partially guarded**, **unguarded** (an insolvent path continues
  silently or a cap is not enforced).

## Documents

| File | Failure stage |
|---|---|
| `01-credit-gates.md` | credit decision, rating, denial reasons, FSA fallback, micro cap |
| `02-covenants-and-collateral.md` | covenants, borrowing base, pledges, lien sale guard |
| `03-distress-and-interest.md` | overdraft accrual, distress fee, term vs micro interest |
| `04-payables-and-cash-flow.md` | payable wall and projected shortfall |
| `05-night-settlement.md` | ordered passes, once-only postings, no NAV leak |
| `06-terminal-path.md` | bankruptcy threshold across snapshots/dispatcher/scoring |
| `07-recovery.md` | whether the gate can clear |
| `findings-and-fixes.md` | ranked findings with exact fixes |

## Summary

The terminal gate is one authority (`bankruptcyReason`), scoring overrides a
caller "completed" outcome when the terminal state is bankrupt, and the Night
settlement is idempotent per obligation. The gaps found are: a per-draw (not
aggregate) emergency micro cap, a per-request (not aggregate) credit cap, a
default marker that repayment cannot clear, and credit screens that treat the
operating-line counter as total debt.
