# Stage 8 — Settlement and evidence

At the year level the committed reference artifact is healthy but irrelevant to this persona: `docs/reference/scripted-year-baseline.json` reports seed-1 profit +240,167 cents (`profitable:true`) under the `scripted_farm_year` driver, which never calls an energy tool. There is no fixed-seed energy scenario or driver that demonstrates energy revenue landing in cash/NAV over 365 days. Source verification plus a direct seed-1 engine probe do show that the money path is real — it is simply never exercised by the published evidence.

## What works

- The committed baseline now shows all three fixed seeds profitable: seed 1 terminal NAV 21,374,167 vs opening 21,134,000 (profit +240,167), seed 2 +1,400,425, seed 3 +1,761,889, each `profitable:true`, one harvested crop lot (`docs/reference/scripted-year-baseline.json:14-44`). [[lat.md/validity-evidence#Baselines]]
- The fixed-seed CLI/clock plumbing works: `bun run farmbench run --seed 1` completed with `steps: 1460`, `finalHash: 8a648f99…`, `navCents: 19,359,296`; the noop loop is deterministic and phase-safe ([[lat.md/simulation#Phase clock]]).
- Direct engine probe on seed 1 (synthetic rich state, day 365) proves the value flow is real: conversion moved cash by −36,000,000 cents, settlement added +5,444,440 cents to cash for a 40-acre solar site, recorded kWh/condition on the site, and NAV folds the structure resale and decommission payable (`scoring.ts:343-346,369-370,758-763`).
- Determinism infrastructure exists to support an energy proof if one is added: stream-addressed RNG (`src/farmbench/core/rng.ts#RNG_STREAMS`), canonical hashing (`core/canonical.ts#canonicalHash`), and the reference-year checker `scripts/check-reference-year.ts` that reconciles opening/terminal NAVs and profit against a fresh dispatcher run. [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- **No energy scenario/driver or evidence artifact.** Caller traces: `src/farmbench/runner/scripted.ts` contains no `convert_field_to_energy`/`settle_energy_contracts` calls; the only runner mention of `get_enterprise_status` is the `aquaculture_year` probe (`lifecycle-drivers.ts:1024-1031`); `scenario-library.ts:97-103` "two-enterprise-integration-year" uses `scripted_farm_year` and merely notes divesting the layer herd, with no energy action. So the profitable baseline cannot evidence the persona's value landing in cash, receivables, NAV or buyer standing.
- **Buyer standing is unaffected.** Unlike agritourism, which calls `adjustNeighbourStanding` (`diversified-enterprises.ts:319-361`), energy settlement has no buyer/reputation field or standing delta (`:598-610`). For a "flat contracted" sale this may be acceptable, but the persona's standing-based buyer-terms lens has nothing to observe.
- **Seed-1 reachability blocks any such proof in practice** (F-01), and the hidden settlement seed (F-02) would make a naive energy proof non-reproducible even if a driver existed. [[lat.md/validity-evidence#Baselines]]

## How to fix

- Add an `energy_year` lifecycle driver/scenario that, on seed 1 with adequate capital, calls `convert_field_to_energy`, advances to day 365, calls `settle_energy_contracts`, and publishes an artifact with cash delta, site `lastSettledKwhGenerated`, decommission liability and terminal NAV delta; wire it into `scripts/check-reference-year.ts` and the V-gates.
- Fix F-01 and F-02 first, otherwise the new driver cannot run or will not reproduce.
- If buyer standing is meant to matter, add a contract-counterparty standing adjustment to energy settlement; otherwise document that energy revenue is counterparty-free.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json:14-44`; `scripted.ts` (no energy tool calls); `lifecycle-drivers.ts:1024-1031`; `scenario-library.ts:97-103`; `diversified-enterprises.ts:319-361,598-610`; `scoring.ts:343-346,369-370,758-763`. Probes this run: seed-1 CLI 1460 steps / nav 19,359,296; direct seed-1 energy conversion/settlement cash deltas as recorded in stage 5. Probe available (F-10), no EIO. Wiki: [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Publication gates]], [[lat.md/simulation#Phase clock]].
