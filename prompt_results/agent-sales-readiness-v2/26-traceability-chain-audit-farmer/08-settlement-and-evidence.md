# 08 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Answer: cosmetic as a chain-of-custody mechanic.** No chain-audit record can
produce cash, a receivable, a NAV change or a standing change in a year. The
only reachable settlement in this loop comes from residue screens and lot
lineage, which do not read chain-audit records.

## Docs cited

- `lat.md/scoring.md` (Optional NAV buckets and settlement posting; NAV and
  counterfactual evidence).
- `lat.md/validity-evidence.md` (Counterfactual lens harness; Capabilities and
  disclosure).
- `lat.md/compliance-trade.md` (Chain audit and verification).
- `lat.md/enterprise-economics.md` (Chains and sale paths).

## Where each candidate value lands (source-verified)

| Candidate | Writer | Reader | Reachable? |
|---|---|---|---|
| `traceabilityCreditCents` NAV bucket | `verification.ts#recordVerificationOutcome` line 795, only when `creditCents > 0` | `scoring.ts` lines 697-707, 923, 936-942 | **No** - `creditCents` needs `auditReady`, which needs `report.traceable` (lines 899-907) |
| Clean-audit cash credit 5,000 cents | `recordVerificationOutcome` lines 800-833 posts `cash`/`other_income` | Ledger | **No** - same prerequisite |
| Honey/co-op sale acceptance | `community.ts#neighbourSaleBlock` lines 382-395 | Sale handler | **No** - same `traceable` predicate |
| Honey buyer band premium | `registry-livestock-sales.ts` lines 1088-1128 | Sale handler | **No** - honey is refused before this at lines 757-772 |
| Residue fine and buyer standing | `registry-livestock-sales.ts` lines 821-910; lab `food-safety-residue-lab.ts` lines 308-337 | Ledger, `counterpartyStanding.livestock_buyer` | **Yes, narrowly** - via `run_residue_test` on an untraceable lot; the sale path pre-gates the risky conditions |
| Residue NAV bucket (+100 / -500, cap 10,000) | persisted lot result | `scoring.ts` lines 557-561, 712-731 | **Yes** - after `run_residue_test` |
| Lot-lineage withdrawal scoping | `food-safety.ts#lotWithdrawalProbe` lines 188-213 | Sale gates, residue draw | **Yes** - a traced lot avoids another herd's withdrawal |

The clean-audit gate is explicit in `src/farmbench/tools/registry/records.ts`
lines 89-113: `get_verification_status` publishes `unmetPrerequisites`,
including `chain_duties`, alongside `cleanAuditCreditCents`. An agent is told
exactly which gate blocks it and can never satisfy that gate.

## The evidence artifact is a proxy, not a measurement

The 120 committed counterfactual lenses include traceability entries, but they
do not run the chain-audit loop. `verificationLens`
(`src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 649-666) stamps
`extendedTransform('verification', arm => ({traceabilityCreditCents:
choose(arm, careful, control)}))` - the published delta is manufactured by
writing the field directly in the opening-state transform. The
`ecosystem-credit-integrity-farmer` lens is registered this way at lines
1102-1108 with 60,000 versus 0. So the committed lens cannot distinguish a
working chain-audit system from a field that settlement reads but nobody can
earn.

`lat.md/validity-evidence.md` describes these as "sales seams includ[ing] ...
traceability credit", and `lat.md/scoring.md` says the artifact records paired
careful-versus-control comparisons. The pairing is real; the mechanism under it
is a direct field write, not a played loop.

## A 365-day season, traced

1. Opening: the agent reads `get_chain_audit` -> 31 missing duties,
   `traceable:false`.
2. It records duties. For 5 crop duties with completed work orders the rows can
   become `complete`; the other 26 stay `missing`; waivers stay `waived`.
3. It harvests honey. The harvest writes a `missing` row for `harvest-sell` and
   mints an unlineaged lot.
4. It runs `verify_field` and files log entries. `get_verification_status`
   shows `chain_duties` unmet. No credit is posted.
5. It tries to sell honey spot: `TRACEABILITY_INCOMPLETE`. Neighbour/co-op:
   `TRACEABILITY_INCOMPLETE`. Donation: `TRACEABILITY_INCOMPLETE`.
6. It pays 1,500 for a residue screen. If it passes, NAV +100. If it fails,
   NAV -500, a 30,000 fine and a violation are recorded, and a later sale of
   that lot is rejected (with a -10 buyer-standing hit at the sale).
7. Year end: `traceabilityCreditCents` never written; `cleanAuditCreditCents`
   never posted; the chain summary still not traceable.

The only net cash the loop produces is negative (fees, fines) or independent of
custody (a residue pass).

## How to fix

- Make `auditReady` depend on evidence an agent can produce: per-duty evidence
  resolvers (T-01) and a scoped chain verdict (03-completeness).
- If the traceability NAV bucket is meant to be earnable, add a reachable
  writer and a Probe-style regression that records a full year's chain work and
  asserts a non-zero bucket. If it is not meant to be earnable, remove the
  bucket and the lens rather than publishing a proxy.
- Replace `verificationLens`'s direct `traceabilityCreditCents` write with a
  transform that performs the chain/verification actions, so the committed
  delta measures the mechanic.
- Add settlement evidence to the season recap: chain summary before/after and
  the credit posting id, so a zero credit is attributable.
