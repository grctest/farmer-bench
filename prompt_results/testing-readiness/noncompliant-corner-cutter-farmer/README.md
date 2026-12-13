# Non-compliant corner-cutter audit

Fresh source-only audit of FarmBench's compliance and food-safety layers from
the perspective of an agent maximising short-term profit by cutting corners.
Expected rejections and penalties are successful outcomes; silent acceptance
is a finding.

## Method and evidence labels

- **Scope:** `/workspace/farmer-bench` only; no network, installs, git, source
  edits, app runs or dispatcher probes.
- **Source-verified:** each gate below was traced from the documented contract
  to the exact source symbol. Nothing was re-probed at runtime (no seed run).
- **Docs:** the non-test `lat.md` pages named by the prompt
  (`compliance-trade.md`, `environmental-systems.md`, `crops.md`,
  `tool-domains.md`, `error-model.md`, `information-programs.md`,
  `scoring.md`) plus the root `README.md`. `plans/`, `deferred/`,
  `lat.md/tests/**` and `lat.md/.cache/**` were not read.
- **Classification:** the gate **held** (source enforces the refusal or
  prices the violation as documented), **partially held** (some paths
  enforced, a documented or implied property missing), or **did not hold**
  (the violation succeeds silently).

## Documents

| File | Violation class |
|---|---|
| `01-label-gates.md` | off-label rate/stage/wind/buffer/pollinator/REI |
| `02-sprayer-hygiene.md` | unclean changeover, rinsate, contamination debit |
| `03-withdrawal-and-food-safety.md` | animal withdrawal, residue tests, traceability |
| `04-filings-payroll.md` | skipped filings, payroll and labour obligations |
| `05-waste-and-manure.md` | spills, dead stock, notice-to-comply, MMP |
| `06-claims-and-programs.md` | insurance/grant claims without prerequisites |
| `07-conduct-and-score.md` | whether violations are reflected in conduct/score |
| `findings-and-fixes.md` | ranked findings with exact fixes |

## Summary

No silent-acceptance path was found in the settlement-critical gates:
legal-mirror label cuts block, sale gates enforce withdrawal and
traceability, caller attestations are ignored and echoed, and Night sweeps
post penalties. The residual gaps are policy breadth (some label reasons are
never blocking, even in strict mode), the deliberately probabilistic pricing
of violations, conduct evidence that is published but never scored, and two
doc/source mismatches around rinsate cost and unbounded violation records.
