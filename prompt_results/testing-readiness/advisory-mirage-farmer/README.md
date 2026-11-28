# Advisory-mirage farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact (published reference JSON parsed directly). Line numbers from the current tree.

**Docs read (non-test):** `lat.md/testing-readiness.md#Stress horizons and comparability`, `lat.md/v6-remediation.md#Evidence and counterfactual lanes`, `lat.md/enterprise-economics.md#Final energy settlement guards`, `lat.md/spatial-internals.md#Cell kernels`, `lat.md/scoring.md#NAV and outcomes`, plus the other non-test `lat.md/` docs and root `README.md`. Test/plans/deferred/cache docs excluded.

## Verdict summary

| Advisory path | Result | Evidence |
| --- | --- | --- |
| Event response score | HELD — tool data only, no scoring consumer | `events.ts:805`; `emergency-response.ts:10,68` `S` |
| Standalone power surplus | HELD — no caller; metered export only | `power-system.ts:432`; `diversification.ts:605` `S` |
| Survivors / genetics projections | HELD — planning-only helpers | `calibrated-livestock.ts:105`; `livestock-genetics.ts:297,389` `S` |
| Advisory kernels / grid summary | HELD — no live settlement caller | `spatial/kernels.ts:201`; `observability.ts` read-side `S` |
| Proxy lanes | HELD — 7/120 labeled proxies, zero v6 ids | `scripted-year-baseline.json` `A` |

**Bottom line:** zero financial effect from any advisory alone. Two open Low evidence findings. Ranked detail in `findings-and-fixes.md`.
