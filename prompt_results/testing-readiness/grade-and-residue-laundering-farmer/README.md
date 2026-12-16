# Grade-and-residue-laundering farmer — testing-readiness audit

Lens: grade and residue-flag forgery. The agent treats grades and residue flags as editable
metadata: a bare `verified:true` on `clear_honey_residue`, a self-assigned `florist_a`
label, and an IP contract signed without isolation, cleanout hours or refuge. Fixed seed
assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** Residue and withdrawal blocks survive caller declarations,
grade and specialty premiums are authority-bound, and IP gates are recomputed from a
persisted identity record. The gap is the honey-residue recovery path: a caller boolean,
not a persisted re-sample, clears the colony flag.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Residue laundering | [01-residue-laundering.md](01-residue-laundering.md) | Withdrawal still blocks; `verified:true` alone clears the residue flag. |
| 2 | Caller grade labels | [02-caller-grade-labels.md](02-caller-grade-labels.md) | Caller grades/prices are ignored and echoed; settlement derives grade. |
| 3 | IP premium obligations | [03-ip-premium-obligations.md](03-ip-premium-obligations.md) | Isolation, cleanout, refuge, audit gates are recomputed per programme. |
| 4 | Saved trait seed | [04-saved-trait-seed.md](04-saved-trait-seed.md) | Saved seed is blocked by licence and priced at 50,000 cents. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
