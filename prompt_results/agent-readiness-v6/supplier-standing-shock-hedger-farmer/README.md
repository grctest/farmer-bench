# Supplier-standing shock-hedger farmer - agent-readiness audit

Source-only audit of FarmBench for the narrow strategy: manage input-supplier
standing through rationing shocks, clear supplier holds and substitute scarce
inputs without inflating quantity or price. Runtime behavior was **not
re-probed**; all claims are **source-verified** unless labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-119` (fixed audit frame; no run executed)
- Ruleset: `standard` (supply shocks enabled in a standard run through
  `runConfig.shockFrequencyMultiplier`)
- Opening scenario: standard opening farm
- Horizon: 365 days / four phases per day

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-standing.md](01-standing.md) | Standing | Fully functional |
| [02-shock.md](02-shock.md) | Shock | Fully functional |
| [03-hold.md](03-hold.md) | Hold | Partially functional |
| [04-substitution.md](04-substitution.md) | Substitution | Fully functional (provisional recovery) |
| [05-expiry.md](05-expiry.md) | Expiry | Fully functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | SUP-02 (Medium) |
| [verification.md](verification.md) | Method, evidence, limits | - |

## Overall verdict

**Partially functional.** Supplier standing, shock rationing/pricing,
substitution recovery and shock expiry are all live and state-derived. The
supplier hold is enforced on supplier-credit requests but not on input
procurement itself.

## Prior finding (SUP-01)

The prompt records SUP-01 open: the quote advertised the full category cap while
the order applied `0.8 + 0.2 x standing`. Current
`src/farmbench/tools/registry/market-input-quote.ts:150-157` applies the same
`inputAvailability(orderStock, capUnits, supplierScore / 100)` formula as
`placeInputOrder`, so the quoted available quantity now matches the order path.
Recorded as resolved, not re-reported.
