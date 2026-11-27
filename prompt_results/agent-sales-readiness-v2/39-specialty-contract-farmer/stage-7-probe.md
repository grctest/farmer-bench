# Stage 7: Probe

Sell with missing documents and forged marks under `--seed 1`; confirm rejection names the enabling tool.

## Design intent

lat.md/validity-evidence#Baselines: a fixed-seed probe should show the gate failing closed.

## Source-verified evidence

- Static evidence only: `IDENTITY_GATES_FAILED` at `markets-specialty.ts:1247-1259` carries `identityFailures`, `identityGates`, `identityRecord`, `enablingTool: sample_lot` and `settlementCents: 0`; `MALTING_SPEC_REQUIRED` at `:1429-1452` names `enablingTool: get_specialty_terms`.
- No fixed-seed runtime probe completed: CLI invocations aborted with EIO (README Probe note). No observed result is claimed.

## Verdict

BLOCKED — rejection paths are source-verified; the requested runtime probe could not run.

## Finding (MEDIUM)

The required seed-1 forged-mark/missing-document probe has no observed output, so gate behaviour is not runtime-verified.

**Evidence:** CLI EIO attempts documented in README; static gates at markets-specialty.ts:1187-1259

**Fix:** Re-run the probe on a clean mount with `--seed 1`, calling `settle_specialty_contract` with forged `passedSpec`/`ipPremiumCentsPerBu` and an undocumented lot; record the exact code and enablingTool.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
