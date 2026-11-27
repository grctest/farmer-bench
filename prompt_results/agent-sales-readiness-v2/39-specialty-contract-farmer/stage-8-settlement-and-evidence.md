# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show the premium landing in cash?

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- `docs/reference/scripted-year-baseline.json` scenario `specialty_ip_malting_sale` exists but `src/farmbench/runner/scripted.ts:1172-1191` only calls `get_malting_n_guidance`, `end_phase` ×2 and `sell_spot` (corn) — no specialty tool.
- No conforming-vs-failed cash counterfactual is committed; the premium/discount chain is source-verified only.
- Fixed-seed probe blocked by EIO (README Probe note).

## Verdict

GAP — no committed artifact exercises an identity-preserved specialty sale.

## Finding (MEDIUM)

The named reference scenario does not actually use the specialty sale tool, so it cannot evidence specialty settlement.

**Evidence:** scripted.ts:1172-1191; scripted-year-baseline.json scenario list

**Fix:** Rewrite the scenario to sign a contract, call `sample_lot`, then settle a conforming lot through `settle_specialty_contract`; add a failed-gate counterfactual and assert both cash deltas.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
