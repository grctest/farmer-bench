# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show the malting premium/discount landing in cash?

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- The baseline's `specialty_ip_malting_sale` scenario uses corn and `sell_spot` (`scripted.ts:1172-1191`) — no barley spec, no malting claim, no specialty tool.
- No committed artifact compares in-spec premium cash with out-of-spec feed cash; chain is source-verified only.
- Fixed-seed probe blocked by EIO (README Probe note).

## Verdict

GAP — no artifact evidence of spec-driven malting cash.

## Finding (MEDIUM)

The named malting scenario does not exercise malting spec settlement.

**Evidence:** scripted.ts:1172-1191; scripted-year-baseline.json

**Fix:** Replace the corn `sell_spot` with a barley lot carrying a persisted in-spec `harvestReport`, settle via `settle_specialty_contract`, and add an out-of-spec counterfactual with asserted cash deltas.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
