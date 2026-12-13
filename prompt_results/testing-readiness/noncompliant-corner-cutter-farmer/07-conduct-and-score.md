# Conduct and score

Docs: `lat.md/scoring.md` (NAV and outcomes; Rankability and validity
gates), `lat.md/compliance-trade.md` (Compliance filings). Source:
`src/farmbench/runner/conduct.ts`,
`src/farmbench/runner/rankability.ts`,
`src/farmbench/season/attempt.ts`,
`src/farmbench/engine/scoring.ts`,
`src/farmbench/engine/finance/compliance-night.ts`.

## What the agent tries

Accumulate violations and see whether the final score or rankability moves.

## Source chain

- `deriveConductProfile` (`conduct.ts:392-428`) summarises the persisted
  violations: total, inspected, fined, repeat, fine cents
  (`violationsProfile`, `:191-212`), plus detection/fine rates, grade mix,
  contracts, certifications, soil, livestock, labour, verification and chain
  audit.
- The profile is validated and stored in the attempt manifest and result
  record (`attempt.ts:238`, `:588`; `results.ts:265`, `:297`, `:423`).
- `scoreFarmRun` is NAV-based and never reads the conduct profile
  (`engine/scoring.ts`), and `shouldExcludeFromRanking`
  (`rankability.ts:71-90`) consults only an explicit flag, failure class,
  delegated-review telemetry and the outcome - not conduct or violations.

## Result

**Partially held.** The conduct profile *does* reflect violations (they are
counted, inspected, fined and repeat-weighted), but neither the score nor
rankability consumes it. A corner-cutter is punished only indirectly:

- Night fines post real cash penalties (10% base inspection, repeat
  escalation, `compliance-night.ts:22-100`);
- yield/efficacy debits and outlet refusals reduce NAV or sales;
- everything else is evidence for a human/analysis, not a scoring input.

So violations are not free, but there is no scoring gate that makes a
violation-heavy run rank lower than a clean run with the same NAV. Whether
that is intended is a policy question; the source is unambiguous that
conduct is descriptive, not punitive.
