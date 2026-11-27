# Irrigation and water-rights farmer — agent readiness v6 (source-only)

A current-source audit of the constrained-water tech tree through the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — rights purchase, well feasibility, work-order irrigation, per-zone VRI settlement, paired fertigation rollback, frost arming and winterisation are wired to live handlers and Night passes; exported schemas and per-field budget observation lag the handler surface.
- **Economic viability:** Not verifiable — no fixed-seed 365-day irrigated season was run; avoided stress loss is not measured.

## Scope

The seven stages of prompts/27-irrigation-water-rights-farmer.md §3: orientation, rights, scheduling, precision water, frost/winter, settlement and profit. Land expansion, livestock water beyond stock checks, market trading and rainfed depth are excluded.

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
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Rights | Partially functional | [stage-2-rights.md](stage-2-rights.md) |
| 3 | Scheduling | Partially functional | [stage-3-scheduling.md](stage-3-scheduling.md) |
| 4 | Precision water | Partially functional | [stage-4-precision-water.md](stage-4-precision-water.md) |
| 5 | Frost and winter | Partially functional | [stage-5-frost-winter.md](stage-5-frost-winter.md) |
| 6 | Settlement | Partially functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V27-01 (Medium)** — src/farmbench/tools/registry/water.ts#buy_water_right; src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor; src/farmbench/tools/input-schema-fallbacks.json#buy_water_right
- **V27-02 (Medium)** — src/farmbench/engine/water-rights.ts#fieldWaterBudgetView; src/farmbench/tools/registry/water.ts#get_water_status; src/farmbench/tools/registry/w3-read-tools.ts#waterBudgetFor
- **V27-03 (Low)** — src/farmbench/tools/input-schema-fallbacks.json#set_variable_irrigation; src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema; src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
