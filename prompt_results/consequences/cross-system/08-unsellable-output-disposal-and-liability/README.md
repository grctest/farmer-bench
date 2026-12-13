# Consequence audit 08 — unsellable output disposal and liability

Scope: what happens to condemned, contaminated, spoiled, unsafe or otherwise unsellable output and the liabilities attached to it, from the unsound lot or carcass through disposal, donation, feed diversion, salvage and insurance to fines, standing and NAV. No cash mint, no laundering through a weaker outlet.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `realism_v1` (sole resolved ruleset; no ruleset switch in this tree) |
| Opening scenario | `standard` |
| Observability / detail | `full`; livestock detail requested `herd`, engine default `individual` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for standing, notice-to-comply, insurance and year-boundary claims |
| Runtime | **Not re-probed.** No dispatcher probe authorized. No tests, lint, typecheck, `lat check` or providers run. |

Evidence classes: **source-verified**, **committed-artifact**, **historical**. No runtime-probed claim appears in this audit.

## Overall verdict

**Partially functional.**

- Technical support: the refusal machinery (shared hold/residue/traceability/soundness gate, livestock sale gate, lien guard, once-keyed disposal and claims) is live. Two liability consequences are weaker than documented: the waste-inspection standing hit is computed and displayed but never persisted, and an uncontained spill's liability posts once per crop year rather than per tick (F08-01, F08-02). Two smaller year-boundary/severity inconsistencies are also open (F08-03, F08-04).
- Economic result: no condemned path mints cash; disposal is a bounded loss (2,500–50,000 c per lot, 1,500 c tests, 30,000 c residue fine, 400–350,000 c duty bands, 50,000 c/tick spill cap). Insurance pays only capped, notice-complete, once-keyed indemnities. The liability under-accrual in F08-02 means an ignored spill is cheaper than the documentation implies.

Severity counts: **2 Medium, 2 Low.**

## Coverage caveats

- Source-only audit: no 365/730-day replay, so seeded inspection samples, exact spill accruals and standing trajectories are derived from code, not observed.
- Waste inspection, dead-stock and spill liability are Night paths; only their source wiring is asserted.
- `feed_diversion` and `custom_slaughter` exist in the shared outlet vocabulary but have no standalone public tool; they are reached only through engine paths (milk outlet, drought advisory) and are not counted as independently reachable outlets.
- Prior runs in this folder were replaced and not carried forward as truth.

## Deliverables

`gate-01`..`gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
