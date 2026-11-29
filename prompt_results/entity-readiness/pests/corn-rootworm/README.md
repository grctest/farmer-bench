# FarmBench individual-entity audit — `corn_rootworm` (Corn rootworm)

Full rewrite against current source (HEAD `b170effb`; `agronomy.ts` mtime 2026-11-28 18:50). Every claimed gap was re-derived from `src/`; resolved items excluded from the open count.

| Field | Value | Evidence class |
|---|---|---|
| Entity | `corn_rootworm` — insect, hosts corn/corn_early, 10/30 °C, 550 degree-days, no leaf-wetness requirement, 2,600¢/ac control, 0.75 efficacy, 25% max loss (`pests.ts:99-112`) | source-verified |
| Seed / ruleset / opening | 1001 / `standard` / canonical `buildStartingState` | analytical frame, not runtime |
| Horizon | 365 days / 1 crop year (second year by source arithmetic only) | source-verified |
| Runtime | **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider | not re-probed |

Persona (analytical): seed 1001, ruleset `standard`, canonical opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim; **runtime-probed = none**. A helper with no live caller is **not** an implemented loop; runtime success is never inferred from source-only wiring.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: partially supported** — profile, scouting, tool exposure, label gates, live pressure/resistance wiring, ledger and invariants are live; the entity-specific degree-day band, treatment cost and maximum loss remain advisory-only.
- **Economic results: not verifiable (source-only)** — no fixed-seed run was authorized and no entity-specific profitability figure is claimed.

Findings: **5 open (3 High, 2 Medium); several resolved.** Top: V-02 (2,600¢/ac cost advisory), V-05 (25% loss not settled), V-01 (stale advisory premise).

## Documents

Stages 1–11 (`stage-01-identity-profile.md` … `stage-11-profit-repeatability.md`), `findings-and-fixes.md`, `verification.md`. Each stage carries an evidence matrix, complete trace and runtime-probe status.

## Resolved / now-fixed items

- **Profile-authoritative settlement and alerts are live:** `pestLossBand` → `pestSettlementEconomics` (`pests.ts:423-442`) → `crop-completion-harvest.ts:1075`; `pestTreatmentDecision` → `pestObservationAlerts` (`pests.ts:389`) → `observe-views.ts:2693`; `projectResistanceTrajectory` → `agronomy.ts:332-338`; `economicThresholdPressure` → `wildlife.ts:318` — **source-verified** and **committed-artifact** (`CHANGELOG.md`).
- **Live pressure is now profile-aware:** `pestPressureComponents` (`agronomy.ts:536-553`) selects only the profile's guild and zeroes pressure outside `susceptibleStages` — **source-verified** (recent hardening; the degree-day band itself remains advisory, V-03).
- **`profileForCropState`** (`pests.ts:264-311`) is the single first-match authority, excludes provisional profiles, honours stages and uses insertion order — **source-verified**.
- **Beneficial/wildlife paths live:** `cropRelevantBeneficialSuppression` (`agronomy.ts:451`, `field-work.ts:1380`), `wildlifeFieldFactor` (`agronomy.ts:1153`) — **source-verified**.

Source-first: non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read before re-deriving findings; prior packs preserved IDs only.
