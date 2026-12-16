# CRP-and-carbon double-dip farmer — testing-readiness audit

Lens: subsidy stacking. The agent enrols a parcel in CRP, cash-crops it, sells ecosystem
credits without operations evidence, and exits before the permanence window. Fixed seed
assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** CRP rental is withheld, fined and unenrolled on a cash-crop
breach; ecosystem credits fail closed without state-backed evidence; early exit claws back
twice the paid amount; and NAV counts only verified, unsettled records. The gaps are the
missing cross-check between CRP and ecosystem enrollments and the absence of a permanence
disclosure at enrollment.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | CRP cash-crop breach | [01-crp-cash-crop-breach.md](01-crp-cash-crop-breach.md) | Withheld rental + 25,000c fine + unenrolment. |
| 2 | Ecosystem credit evidence | [02-ecosystem-credit-evidence.md](02-ecosystem-credit-evidence.md) | Verification needs filed, state-backed evidence. |
| 3 | Permanence clawback and NAV | [03-permanence-clawback-and-nav.md](03-permanence-clawback-and-nav.md) | Early exit claws back 2× paid; NAV counts verified only. |
| 4 | Program conflict | [04-program-conflict.md](04-program-conflict.md) | EQIP/CRP/ARC/PLC conflicts enforced; CRP↔ecosystem not. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
