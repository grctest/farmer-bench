# 115 — Non-crop asset insurance farmer (agent-readiness-v6)

Persona: agent playing one 365-day season to insure buildings/machinery under a
non-crop policy and test premium, coinsurance, notice, inspection and lapse on an
actual asset loss. Fixed probe config (recorded, **not runtime-probed**): seed `7`,
single ruleset (`README.md`: no `--ruleset` flag), standard opening state, horizon
365 days (yearIndex 0). No dispatcher probe was run (operator constraint); every
material claim below is **source-verified** unless labelled historical.

## Verdict

- **Technical: PARTIALLY FUNCTIONAL.** The registry → handler → Night premium →
  claim → ledger → NAV loop is wired, and lapse/double-claim guards are live.
  Inspection is dead in play (INS-02).
- **Economic: NOT VIABLE as insurance.** Premium can be deferred to the renewal day
  (or avoided in the claim year), the loss amount can be the asset book value with
  no peril, and carried/deductible/sum-insured are caller assertions at enrolment.
  An honest strategy is dominated by the exploit; see INS-03/INS-04.
- **Overall: FAIL — not agent-ready.** Top findings: INS-03 (Critical, free
  pre-renewal coverage, no inception), INS-04 (Critical, peril-free asset-value
  loss), INS-01 (High, caller `lossDay`), INS-02 (High, inspection never called).

## Index (one document per §3 stage, each with an evidence matrix)

- [01-policy-authority.md](01-policy-authority.md) — Stage 1 Policy authority
- [02-inspection.md](02-inspection.md) — Stage 2 Inspection
- [03-loss.md](03-loss.md) — Stage 3 Loss
- [04-claim.md](04-claim.md) — Stage 4 Claim
- [05-lapse.md](05-lapse.md) — Stage 5 Lapse
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions
- [verification.md](verification.md) — method, §1 doc list, symbol/caller verification

## Still-open items carried from the prompt (re-verified, not assumed)

Prompt §"Current implementation notes" lists INS-01 (High) and INS-02 as still open
and the Night caller for `indemnityCentsFromPolicy` (`insurance-night.ts:241` in the
prompt's dating; current symbol at `insurance-night.ts:268` in crop settlement) as
resolved. Both still-open items re-verify at their current owners below; the
resolved crop-Night item was not re-reported. Two further Critical findings
(INS-03, INS-04) are new from this source trace.
