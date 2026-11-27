# Combine-settings (harvest-loss) farmer — agent readiness v6 (source-only)

A current-source audit of the machine-tuning harvest tech tree through the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — harvest settings are bounded and persisted and loss reaches the lot, but rotor/cracked loss is applied twice (completion plus Night), the priced header mismatch is unreachable, and the published bounds helper has no caller.
- **Economic viability:** Not verifiable — no fixed-seed 365-day tuning season was run; bushels saved by settings are not measured.

## Scope

The seven stages of prompts/32-combine-settings-farmer.md §3: orientation, machine readiness, settings, header/rocks, timing, settlement and profit. Custom crews, drying, marketing and machine acquisition are excluded except where a harvest-loss decision changes them.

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
| 2 | Machine readiness | Partially functional | [stage-2-machine-readiness.md](stage-2-machine-readiness.md) |
| 3 | Settings | Partially functional | [stage-3-settings.md](stage-3-settings.md) |
| 4 | Header and rocks | Partially functional | [stage-4-header-rocks.md](stage-4-header-rocks.md) |
| 5 | Timing | Partially functional | [stage-5-timing.md](stage-5-timing.md) |
| 6 | Settlement | Partially functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V32-01 (High)** — src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion; src/farmbench/engine/harvest.ts#combineLossFromSettings; src/farmbench/engine/machinery-system.ts#createMachinerySystem; src/farmbench/engine/machinery.ts#combineRotorLossPct / #crackedGrainDockPct
- **V32-02 (Medium)** — src/farmbench/engine/harvest.ts#headerMismatchOutcome; src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder; src/farmbench/engine/harvest.ts#harvestToInventory
- **V32-03 (Low)** — src/farmbench/engine/harvest.ts#combineSettingsInBounds; src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
