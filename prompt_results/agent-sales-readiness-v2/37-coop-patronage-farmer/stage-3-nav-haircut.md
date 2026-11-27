# Stage 3: NAV haircut

Is the published haircut applied where NAV is computed, not just in a read tool?

## Design intent

lat.md/scoring#Single-authority valuation adjustments: one co-op equity valuation authority feeding NAV.

## Source-verified evidence

- `COOP_EQUITY_HAIRCUT_PCT = 0.15` and `coopEquityValueCents` (`src/farmbench/engine/coop.ts:17,131-142`) return max(0, equity*(1-0.15)).
- `coopEquityFromState` (`:145-161`) is the single authority; `src/farmbench/engine/scoring.ts:22,176` uses it as the `coopEquity` NAV pricer.
- `get_coop_equity` (`finance.ts:1389-1397`) uses the same helper and reports caller overrides as ignored.

## Verdict

WORKS — haircut reaches NAV through the shared pricer; caller face-value overrides are rejected.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
