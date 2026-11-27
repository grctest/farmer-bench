# Grain dry-down and moisture farmer — agent readiness v6 (source-only)

A current-source audit of the moisture-management tech tree through the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — harvest moisture, drying batches, aeration/equilibrium, wet-holding shrink and sale moisture gates are wired, but drying cost/capacity are caller-controlled with no fuel posting and Night limit-order fills bypass severe-moisture rejection.
- **Economic viability:** Not verifiable — no fixed-seed 365-day moisture season was run; avoided shrink/dockage is not measured.

## Scope

The seven stages of prompts/31-drydown-moisture-farmer.md §3: orientation, cut timing, drying, aeration/equilibrium, wet-grain risk, sale and profit. Bin capital, elevator choice, contracts and processing are excluded except where a moisture decision changes them.

## Method and evidence

- Read the assigned prompt in full, the non-test `lat.md/` implementation map, root `README.md` and `CHANGELOG.md`, then traced current `src/` source only. Prior `agent-readiness*/` reports were consulted, where available, only after current-source analysis and only as leads; no v1–v5 verdict was copied as authority.
- No `bun test`, full check chain, CLI command, script, runtime probe, or live provider was run. Dispatcher/schema success is **not** claimed; a source-only audit can establish a defect or impossibility but cannot prove runtime success.
- Evidence labels: source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.
- Audit frame recorded in every document: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.
- Concurrent-remediation caveat: a parallel session was editing source under consolidated plan A1–A16. Planned fixes were treated as pending unless already visible in this snapshot; a finding mapped to an action ID may be closed later. Re-check live source before claiming any item remains open.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Cut timing | Partially functional | [stage-2-cut-timing.md](stage-2-cut-timing.md) |
| 3 | Drying | Not functional | [stage-3-drying.md](stage-3-drying.md) |
| 4 | Aeration and equilibrium | Partially functional | [stage-4-aeration-equilibrium.md](stage-4-aeration-equilibrium.md) |
| 5 | Wet-grain risk | Partially functional | [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V31-01 (High)** — src/farmbench/tools/registry/storage.ts#resolveDryer; src/farmbench/tools/registry/storage.ts#manage_storage; src/farmbench/engine/drying.ts#estimateDrying
- **V31-02 (Medium)** — src/farmbench/engine/market-system.ts#settleLimitOrdersNight; src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries; src/farmbench/tools/registry/logistics.ts#settle_elevator; src/farmbench/engine/elevator.ts#elevatorMoistureDisposition
- **V31-03 (Low)** — src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity; src/farmbench/engine/drying.ts#dryerBatchFuelGallons; src/farmbench/tools/registry/storage.ts#aerateGrainLot

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
