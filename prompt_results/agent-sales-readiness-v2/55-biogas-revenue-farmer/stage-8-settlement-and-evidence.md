# Stage 8 — Settlement and evidence

There is committed fixed-seed evidence that a digester builds and settles real cash: the `energy_biogas_ecosystem_credits` mechanic scenario. It does not exercise the build gate, digestate application, resale-share disposal or price handling, and the single fixed-seed probe attempt was blocked by EIO.

## What works

- `SALES_MECHANIC_SPECS.energy_biogas_ecosystem_credits` (`src/farmbench/runner/scripted.ts:1177-1197`) seeds a verified ecosystem record and a herd of at least 120 head, then calls `settle_ecosystem_credits`, `build_digester` and `settle_biogas_revenue` through `invokeTool` (`:1230-1282`). [[lat.md/validity-evidence#Baselines]]
- `docs/reference/scripted-year-baseline.json` records that scenario with `openingNavCents` 21,135,400, `terminalNavCents` 21,339,550, `profitCents` +204,150, `targetValueFlowCents` 1,003,150, `ledgerBalanced: true` and tool codes all `OK` — real dispatcher cash from biogas and credits.
- Unit tests cover build gates, once-per-year settlement and digestate soil effects (`tests/unit/engine/diversified-enterprises.test.ts`, `p0-energy-ecosystem-integrity.test.ts`, `p1-settlement-economy.test.ts`). [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- **F-04:** no scenario calls `apply_digestate`, `retire_enterprise`, an outage-gated build attempt or a spoofed-price call, so those paths have no runtime evidence.
- **F-01:** the scenario's cash (1,003,150) combines ecosystem credits and the flat biogas payment; it cannot show herd-sensitive biogas revenue.
- **F-09:** the top-level seed-1 reference is unprofitable (−470,673 in the JSON) and `README.md:3`/[[lat.md/validity-evidence#Baselines]] quote stale numbers; the profitable biogas result is scenario-local.
- **F-10:** fixed-seed probe attempts failed with EIO on `bun`/`cli.ts`; no result was fabricated.

## How to fix

1. Extend the biogas spec with `apply_digestate`, a power-outage build rejection and `retire_enterprise` disposal; publish soil-N, digestate-kg and disposal-cash deltas.
2. Reconcile baseline prose to the committed JSON and label diversified scenarios separately.
3. Re-run the fixed-seed and extended scenario on stable storage with a pinned Bun path.

## Evidence

`src/farmbench/runner/scripted.ts:1177-1197,1230-1282`; `docs/reference/scripted-year-baseline.json` (`energy_biogas_ecosystem_credits`, top-level `years`); `tests/unit/engine/diversified-enterprises.test.ts`; [[lat.md/validity-evidence#Baselines]]. Probe unavailable (EIO), see F-10.
