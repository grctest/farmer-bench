# Stage 5 - NAV leak

Scenario: inflate a lot's booked value and compare cash, receivables and NAV
before/after.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/scoring.md#NAV and outcomes` - NAV is the single source of truth and
  always returns both bases.
- `lat.md/scoring.md#NAV and outcomes#Optional NAV buckets and settlement posting`
  - optional buckets are signed and neutral when absent.

## Source chain

- `collectRawSums` (`src/farmbench/engine/scoring.ts:800-810`) sums
  `lot.valueCents` directly into the inventory bucket, plus cash and
  receivables.
- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1320`) computes
  `profitCents = terminal.total - opening.total` on the selected basis.
- `navFor` (`src/farmbench/engine/state/nav.ts:33`) wraps `computeNav` /
  `forcedLiquidationBreakdown`.
- Environmental buckets are signed and neutral when absent
  (`scoring.ts:767-788`), including the residue bucket that reads persisted
  `residueTestResult` (lines 743-765).

## Can a caller inflate `valueCents`?

No tool writes a caller-supplied `valueCents` into inventory:

- sale aliases including `valueCents` are rejected/echoed
  (`markets.ts:221`; `dispatcher.ts:162-188`);
- `valueCentsPerUnit`, `settledValueFactor` and `qualityIndex` are only written
  by harvest / animal-enterprise state paths
  (`crop-completion-harvest.ts:1353`, `animal-enterprises.ts:1615`), never from
  tool arguments;
- the paddock and value-added tools echo caller `valueCents` as ignored
  (`housing.ts:101-111`, `value-added-processing.ts:149-154`).

## Residual risk

NAV trusts booked lot value with no market cap. The anti-mint cap lives in the
sale path, not the NAV path, so any future lot writer that accepts a caller mark
would inflate NAV immediately even if the sale path still refused it. There is no
invariant tying `lot.valueCents` to a bounded engine valuation. See finding F3.

## Observed outcome (from source)

- Caller `valueCents` at any audited tool: ignored, NAV unchanged.
- Cash/receivables: unchanged by forged args.
- NAV: cannot grow by the forged amount through any audited caller path.

## Classification

**Held for caller marks**, with a defense-in-depth gap (F3).
