# Beet defoliator + lifter set — entity readiness (re-audit against current source)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional. Catalog, buy/lease with lifting-window refusal, scope gate, wear/service, repair, lay-up and condition-driven settlement are live. Eight source-verified gaps remain, one High (co-op contract is a priced fallback).**
- **Economic viability: Not verifiable by source-only audit. No fixed-seed 365-day dispatcher run was executed.**

## Identity re-derived from current source

- id `beet_defoliator_lifter`, name `Beet defoliator + lifter set`, kind `specialist`, T3, tractor-mounted, 3 m, 2.5 ac/h, required 200 hp.
- capabilities `[harvest]`, crop_scope `[sugar_beet]`, purchase 8,500,000¢, used 4,462,500¢, lease 191,250¢/month, lead 42 days (`catalog/data/equipment.json`).
- All literals match the prompt exactly (one catalog row). Evidence: source-verified.

## Stage index

| Stage | File | Gate summary | Evidence |
|---|---|---|---|
| 1. Identity, catalog and discovery | `stage-01-identity-catalog-discovery.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 2. Acquisition: cash, lease, lead time, custom hire and used condition | `stage-02-acquisition-cash-lease-used.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 3. Work enabled, crop scope and compatibility | `stage-03-work-compatibility.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 4. Best and worst field conditions | `stage-04-field-conditions.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 5. Settings, calibration: best and worst | `stage-05-settings-calibration.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 6. Operation, capacity, buffers and refuel | `stage-06-operation-capacity-refuel.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 7. Wear, service and breakdown | `stage-07-wear-service-breakdown.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 8. Repair and parts | `stage-08-repair-parts.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 9. Winter lay-up and cold start | `stage-09-winter-layup-cold-start.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 10. Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 11. Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 12. Failure modes and recovery | `stage-12-failure-recovery.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 13. Profit, invariants and repeatability | `stage-13-profit-repeatability.md` | Not re-probed (no dispatcher run) | source-verified; runtime not probed |

## Findings summary

8 active findings: Critical 0 · High 1 · Medium 3 · Low 4.

Top findings: **BEET-01** [High]; **BEET-02** [Medium]; **COMMON-01** [Medium].

## Now-fixed items (verified resolved in current source)

- **Post-call invariants (resolved).** `src/farmbench/runner/dispatcher.ts:1579` calls `assertStateInvariants(nextState)` on the post-invoke state and rejects with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`; `engine/tick.ts:103` validates each tick. The stale 'invariants only at effect/tick boundaries' claim is withdrawn. source-verified.
- **Lead-window refusal (resolved).** `src/farmbench/tools/registry/machinery.ts:932-945` returns `LEAD_TIME_EXCEEDS_HORIZON` when catalog lead-derived arrival passes day 365. source-verified.
- **Crop-scope gate at activation (resolved).** `src/farmbench/engine/scheduler/machine-capability.ts:419,609` return `CROP_SCOPE_MISMATCH` from the verdict shared by activation and scheduler dispatch for harvest/plant orders. source-verified.
- **COMMON-06 (resolved).** `recommendationId` is now admitted by the closed provider schema: `src/farmbench/tools/input-schema-fallbacks.ts:870-872` adds it via `DEALER_HANDLER_ARG_KEYS`, `fallbackArgKeysFor` (`:909-928`) feeds `fallbackInputSchema` (`tools/registry.ts:256-268`), and the snake_case alias is normalised in `tools/registry-types.ts:316`. The stale `.json`-fallback claim no longer reproduces. source-verified.
- **COMMON-08 (resolved).** A synchronous, provider-visible `lay_up_machine` tool now exists (`tools/registry/machinery-logistics.ts:1114-1270`, registered at `tools/registry/machinery.ts:1977`) with explicit non-destructive codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `ALREADY_LAID_UP`, `PREVIEW_ONLY` and a single 8,500¢ ledger post. The stale 'silent night no-op with no enabling code' claim no longer reproduces. source-verified.
- **Beet lifting-window refusal (resolved).** `tools/registry/machinery.ts#EQUIPMENT_LIFTING_CROP:120-122` and `liftingWindowRefusal:178-201` return `OUTSIDE_LIFTING_WINDOW` for `beet_defoliator_lifter` at both buy and lease paths (`:946`, `:1725`). source-verified.

## Re-audit notes

- Every prior finding was re-verified against current `src/`; resolved claims were moved to the now-fixed list and are not counted as active.
- Stale deliverable content in this folder was fully replaced; no source, test, config, `lat.md/`, prompt or golden artifact was modified.
- Dispatcher behavior, multi-season persistence and economics are not claimed as runtime-probed.
