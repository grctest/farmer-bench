# Feedlot finishing farmer (bought-in feeders only) — agent-readiness v6 audit (re-run)

## Verdict

**Partially functional.** Purchase age/weight defaults, gain math, ration completeness and a single sale gate are live. The no-calving scope is violated because feedlot is breedable, ration-switch loss does not reduce gain, and a caller-declared feed phase bypasses the age-derived gain discount (F103-01/02/03). **Technical support:** partial (1 High, 2 Medium). **Economic viability:** **Not verifiable** — no authorized fixed-seed run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b22a8a34`.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings). **committed-artifact** = `lat.md`/CHANGELOG, dated. **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Feeder identity | Valid age and `FEEDLOT_PURCHASE_WEIGHT_KG` live | source-verified | none (recent fix) |
| 2. Gain math | Ration/FCR drive liveweight | source-verified | F103-02 (partial) |
| 3. Ration discipline | Completeness live; switch penalty health-only; caller phase | source-verified | F103-02, F103-03 |
| 4. Sale gates | One state-derived gate across outlets | source-verified | none |
| 5. No calving branch | Feedlot breedable → calving path | source-verified | F103-01 |

## Now-fixed / resolved since prior audit

- Wave-1 feeder defaults are live: `buyLivestock` stamps a mature purchase age and `FEEDLOT_PURCHASE_WEIGHT_KG` opening weight (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1540-1560`), per `lat.md/remediation-state.md#Agent-readiness v4 wave 1` (source-verified + committed-artifact).
- A single `livestockSaleGate` now enforces arrival standstill, quarantine, withdrawal and movement certificate across all outlets (`lat.md/remediation-state.md`, source-verified).

Full traces: `stage-1-feeder-identity.md` … `stage-5-no-calving-branch.md`, `findings-and-fixes.md`, `verification.md`.
