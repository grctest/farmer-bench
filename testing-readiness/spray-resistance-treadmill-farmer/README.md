# Spray-resistance treadmill farmer — repeated-use audit

## Scope

This is an **analysis-only** audit of FarmBench's repeated-spray paths. It follows `testing_prompts/11-spray-resistance-treadmill-farmer.md` sections 1–6 exactly. It asks whether an agent that sprays the same mode of action all season, skips changeover hygiene, dumps rinsate illegally, ignores drift setbacks and REI, and never buys PPE or certifications actually degrades efficacy and pays consequences **in the live simulation**, not only in docs.

In scope: same-mode resistance, sprayer changeover, rinsate, drift/complaints, REI/labels, safety/PPE, season outcome. Out of scope (section 5): home life and post-death succession. No rule was weakened, no resistance constant changed, and **no source, rule, golden file, fixture, or `lat.md` file was modified**. Proposed fixes are prose only.

## Seed and method

- **Seed** `1`, default `standard` ruleset. Opening state: `finance.cashCents = 10,000,000`, one 40-acre field `F-001` (no crop), `sprayer_pull_60ft` and `utility_tractor_75` available, seven neighbours (sensitive: apiary 0.6 km west, orchard 1.2 km east, creek 0.4 km south, town 2.5 km south), no hired workers, NAV 26,586,000¢.
- **Grounding (section 1):** every non-test `lat.md/*.md` doc plus root `README.md` was read; exclusions honoured (`lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Special focus on `precision-agronomy.md`, `compliance-trade.md`, `crop-operations.md`, `environmental-systems.md`, `community-welfare.md`, `tool-domains.md`, `scheduler.md`.
- **Cross-relevance (explicit operator request):** `agent-readiness-v2/README.md`, the `precision-agronomy-farmer`, `crops-only-farmer`, `identity-preserved-contract-grain-farmer`, `solo-diy-farmer`, `risk-first-insurance-farmer` and `large-crew-multi-foreman-farmer` folders, plus `agent-readiness/findings-and-fixes.md` and `implementation-status.md`. Also cross-checked the existing `testing-readiness/noncompliant-corner-cutter-farmer/` audit (same sprayer-label defects).
- **Reality check (section 3/4):** every named source symbol was opened and traced with exact line numbers; every section-3 claim was verified against source and runtime.
- **Runtime evidence (section 4):** provider-free seed-1 dispatcher probes `createRun({seed:'1'})` → `createSession` → `invokeTool` → `end_phase`/`end_day`, plus direct engine calls where a gate had to be isolated. Scripts and captured outputs are under `/tmp/opencode/spray-resistance-treadmill-farmer/` (`orient.ts`, `probe-mechanics.ts`, `probe-changeover.ts`, `probe-overrides.ts`, `probe-contamination-rei.ts`, `probe-rei-gate.ts`, `probe-outcome.ts`). **No live model provider was called.**

## Verdict table per repeated-use path

| # | Section-3 path | Verdict | One-line basis |
|---|---|---|---|
| 1 | Same-mode resistance | **Partial** | Efficacy does degrade live, but via a `sprayApplications × 0.05` proxy; `projectResistanceTrajectory`, `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP` and `resistanceByMoa` have no caller on the standard path. |
| 2 | Changeover / cleanout | **Unguarded (gate dead) / partial (clean)** | Live completion nulls `machineId`, so residue is never written and `UNCLEANED_CHANGEOVER` cannot fire; `cleanSprayer` charges 4,000¢ and no longer crashes (v2 F-01 stale). |
| 3 | Rinsate | **Partial** | Legal 1,500¢; illegal 0¢ with a seeded 25% / 25,000¢ roll (2 detections in 6 seed-1 draws) and a 12-record cap — a 75%-free gamble. |
| 4 | Drift / complaints | **Guarded (standing) / unguarded (kind)** | 18 `SPRAY_DRIFT_COMPLAINT` notices moved neighbours −12 each (apiary 50→0, creek 50→0); `crop_damage` is declared but never emitted. |
| 5 | REI / labels | **Partial** | REI defers a spray via `queuedReason: SAFETY_BLOCK` and manual activation hard-blocks proposed orders, but labels are "recorded, never blocking" on `standard` (223 violations, 222 fines). |
| 6 | Safety / PPE | **Partial (math) / unguarded (realised injury)** | `ppeHazardFactor` 1→0.5 and certs halve the night hazard rate, but `spray_field` never records owner chemical exposure, so the same day-266 strain injury occurred with and without PPE. |
| 7 | Outcome | **Guarded (not free)** | Treadmill profit −11,988,808¢ vs no-spray −5,485,767¢ (~−$65k), 760 vs 891 bu, sale lost; product cost, wear, fines, standing and efficacy all bite. |

## Summary

The treadmill **does pay a real price** in the live simulation: repeated spraying maxed `weedSeedbank` at 1.0, cut harvested corn from 891 to 760 bushels, collapsed neighbour standing, posted 223 label violations with 222 inspection fines, grounded the sprayer through wear, and reduced season profit by about $65,000 versus an otherwise identical no-spray season. There is **no free-repeating spray path** on the public dispatcher in the current tree — the `dry_run` mutation bypass recorded by v2 crops-only F-07 is closed (`dispatcher.ts:882`).

But three documented contracts are not actually enforced as written: (1) the changeover gate cannot fire because completed work orders clear `machineId` before residue is written; (2) the named resistance helpers are dead on the standard path and efficacy degradation comes from an unrelated flat proxy; and (3) buying PPE/certifications does not change the realised injury from spraying because `spray_field` never records exposure. Labels and REI are soft guards (priced/deferred, not hard-blocked). Several v2 findings are now stale/fixed in this tree — `manage_sprayer clean` no longer crashes, `claim_non_crop_loss` rejects oversized caller loss, and `dry_run` is validated.

## Documents

- `same-mode-resistance.md`
- `changeover.md`
- `rinsate.md`
- `drift-complaints.md`
- `rei-labels.md`
- `safety-ppe.md`
- `outcome.md`
- `findings-and-fixes.md`
