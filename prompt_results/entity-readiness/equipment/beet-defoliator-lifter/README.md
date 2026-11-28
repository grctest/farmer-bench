# Beet defoliator + lifter set — entity readiness (re-audit against current source)

Persona fixed for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No dispatcher probe was authorized or run; no seed-1 or reference-profitability figure is used as evidence.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic, hidden state or agent friction; Low = localized schema/document/helper drift.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The catalog row, acquisition, wear/service/breakdown, repair, lay-up, resale/Auction and activation paths are live; 9 source-verified gaps remain (see `findings-and-fixes.md`).
- **Economic viability: Not verifiable by source-only audit.** No fixed-seed 365-day dispatcher run was executed; profitability is not inferred from the scripted reference or a single seed.

## Identity re-derived from current source

- id `beet_defoliator_lifter`, name `Beet defoliator + lifter set`, kind `specialist`, T3, 200 hp, 3 m, 2.5 ac/h.
- capabilities [harvest], crop_scope [sugar_beet], price 8,500,000¢, used 4,462,500¢, lease 191,250¢/month, lead 42 days.
- All literals match the prompt exactly (one catalog row; `src/farmbench/catalog/data/equipment.json`). Evidence: source-verified.

## Stage index

| Stage | File | Gate summary | Evidence |
|---|---|---|---|
| 1. Identity, catalog and discovery | `stage-01-identity-catalog-discovery.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 2. Acquisition: cash, lease and used condition | `stage-02-acquisition-cash-lease-used.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 3. Work enabled and compatibility | `stage-03-work-compatibility.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 4. Best and worst field conditions | `stage-04-field-conditions.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 5. Settings, calibration: best and worst | `stage-05-settings-calibration.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 6. Operation, capacity, buffers and refuel | `stage-06-operation-capacity-refuel.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 7. Wear, service and breakdown | `stage-07-wear-service-breakdown.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 8. Repair and parts | `stage-08-repair-parts.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 9. Winter lay-up and cold start | `stage-09-winter-layup-cold-start.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 10. Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 11. Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 12. Failure modes and recovery | `stage-12-failure-recovery.md` | Exposed/Reachable pass; execution source-only; settlement pass | source-verified; runtime not probed |
| 13. Profit, invariants and repeatability | `stage-13-profit-repeatability.md` | Not re-probed (no dispatcher run) | source-verified; runtime not probed |

## Findings summary

9 findings: High×1, Medium×4, Low×4.

Top findings: BEET-01 [High]; COMMON-01 [Medium]; COMMON-06 [Medium].

## Now-fixed items (verified resolved in current source)

- **COMMON-09 (resolved)** — Invariants after each tool call: src/farmbench/runner/dispatcher.ts:1509-1520 now calls `assertStateInvariants(nextState)` on the post-invoke state and rejects with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`. The stale claim that only effect/tick boundaries validate is no longer true. Evidence: source-verified.
- **Lead-window refusal (resolved)** — Purchase too late for the horizon/window: src/farmbench/tools/registry/machinery.ts:1012-1027 refuses `LEAD_TIME_EXCEEDS_HORIZON` when arrival exceeds day 365. For 7/28/35-day kit this resolves the stale 'late order silently accepted' concern. Evidence: source-verified.
- **Beet lifting-window refusal (resolved)** — 42-day lead past the sugar-beet window: src/farmbench/tools/registry/machinery.ts:183-218 returns `OUTSIDE_LIFTING_WINDOW` for `beet_defoliator_lifter` via `EQUIPMENT_LIFTING_CROP` (line 147). Evidence: source-verified.
- **Crop-scope gate at activation (resolved)** — Out-of-scope crop silently worked: src/farmbench/engine/scheduler/machine-capability.ts:392-430 (harvest/mow/rake/terminate_cover) and :589-618 (plant) return `CROP_SCOPE_MISMATCH` from the verdict shared by activation and scheduler dispatch. Evidence: source-verified.

## Re-audit notes

- Stale prior content in this folder was fully replaced; no source, test, config, `lat.md/`, prompt or golden artifact was modified.
- Dispatcher behavior, multi-season persistence and economics are not claimed as runtime-probed.
