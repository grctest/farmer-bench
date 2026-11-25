# Mineral-and-copper-safety farmer — agent readiness v6

## Overall verdict

**Partially functional.** Mineral inventory, dosing, copper-toxicity consequences, withdrawal gates and feed hazards are wired to real state and cash. The precision-dosing premise is weakened because deficiency flags are caller-reported with no state-backed diagnosis and can be cleared for free, and the supplement handler accepts a caller-controlled cleared-flag list. Economic viability is **not verifiable** from source alone.

- Technical support: Partial — dosing/toxicity/withdrawal are live; the diagnosis and clearance seams trust caller labels.
- Economic result: Not verifiable — no fixed-seed 365-day run executed; committed artifacts carry no mineral band.

## Scope

One narrow strategy: identifying deficiencies, dosing balanced minerals, assessing copper risk and honouring withdrawal days over 365 days. Out of scope: energy rations, breeding, health programmes and marketing (prompt section 5).

## Method and evidence

Read `prompts/75-mineral-copper-safety-farmer.md` in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas/fallbacks → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior reports used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Balancing | Partially functional | [stage-2-balancing.md](stage-2-balancing.md) |
| 3 Deficiency evidence | Partially functional | [stage-3-deficiency-evidence.md](stage-3-deficiency-evidence.md) |
| 4 Copper assessment and consequence | Partially functional | [stage-4-copper-assessment-and-consequence.md](stage-4-copper-assessment-and-consequence.md) |
| 5 Withdrawal and sale gates | Partially functional | [stage-5-withdrawal-and-sale-gates.md](stage-5-withdrawal-and-sale-gates.md) |
| 6 Hazard and condition interplay | Partially functional | [stage-6-hazard-and-condition-interplay.md](stage-6-hazard-and-condition-interplay.md) |
| 7 Cost, profit and repeatability | Not verifiable | [stage-7-cost-profit-and-repeatability.md](stage-7-cost-profit-and-repeatability.md) |

## Top open issues

- **MN-01 (High):** `manage_livestock action=set_mineral_deficiencies` writes caller `deficiencyFlags` directly and an empty array clears all flags without any mineral purchase; flags cause real nightly health loss (`src/farmbench/tools/livestock/registry-livestock-followups.ts:690-701`).
- **MN-02 (Medium):** `manage_livestock action=minerals` accepts a caller `clearDeficiencies` array (default `['all']`), so flag clearance is caller-controlled even for a minimal dose (`registry-livestock-followups.ts:539-549`).
- **MN-03 (Low):** persona mineral/copper economics remain unresolved without a runtime counterfactual.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
