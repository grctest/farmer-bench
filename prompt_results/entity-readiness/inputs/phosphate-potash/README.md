# Phosphate and potash fertilizer (`fertilizer-p2o5` / `fertilizer-k2o`) — FarmBench entity audit

Audit of `prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md`. Re-derived from current source on 2026-12-29. No runtime dispatcher probe was run (no operator authorization); every claim below is `source-verified` unless explicitly labeled otherwise.

## Fixed audit context

- **Entity:** `fertilizer-p2o5` (phosphate, catalog price 60 cents/lb) and `fertilizer-k2o` (potash, catalog price 55 cents/lb).
- **Seed:** `p2o5-k2o-audit-20261229` (fixed for any later reproduction; not executed in this pass).
- **Ruleset:** default `standard` (`createRun` defaults; no difficulty or realism override).
- **Opening scenario:** default `createRun` opening state (no closing-mode or shock override).
- **Horizon:** 1 crop year / 365 days (1,460 phase ticks), with a second-year repeat path considered from source.
- **Runtime probe:** not run. Runtime behavior is marked **not re-probed** throughout.

## Overall verdict

**Partially functional**

- **Technical support:** the end-to-end loop is source-wired: catalog identity → `order_input` purchase (cash debit, next-morning `input_delivery`) → `fertilise_field` work order (inventory reservation, machine/operator binding, scheduler completion) → `applyNutrients` P/K soil mutation → agronomy uptake → crop quality/yield → harvest removal → ledger/NAV/soil-quality scoring → observation/invariants. It is not fully functional because several advertised mechanics are partial or hidden: no production lot-expiry writer, missing stock-aware enabling-tool guidance, an observation-vs-engine runoff mismatch, an unpublished rate ceiling, an effectively unreachable P/K burn pathology, no cumulative/duplicate protection, and a dead P/K rate-guidance helper.
- **Economic result:** **not evidenced**. No calibrated P/K rate table exists (`deferredNutrientGuidance`), and no fixed-seed 365-day run was executed to measure cost against realized yield/quality. Source arithmetic can show cost per acre and physical conversion, not entity profitability.

## Verdict after implementation (2027-01-01)

**Fully functional (technical loop) with a bounded, evidenced economic chain; no open `partial` items remain.**

Every finding in `findings-and-fixes.md` (PK-01..PK-12, PK-14) is implemented and verified against the current tree; PK-13 remains closed. The technical loop is now end-to-end enforced:

- Delivered fertilizer lots carry a stamped `productExpiryDay` and expire deterministically (PK-01).
- `get_nutrient_status` names `order_input` when P/K stock is empty, and `INSUFFICIENT_INVENTORY` names `order_input` (PK-02).
- `get_field_status` runoff matches the engine's `runoffForField` quarter-day settlement (PK-03).
- `get_nutrient_status` publishes the oxide/elemental conversion, the deferred P/K/lime guidance, the per-pass ceiling (300 lb/ac P2O5/K2O) and the burn trigger, and `fertilise_field` publishes the same rules (PK-04, PK-06, PK-11).
- The P/K burn band is reachable (4× crop demand, 200 kg/ha floor), and a booking that enters it returns an over-application warning (PK-05).
- A duplicate same-day P/K pass is refused (`DUPLICATE_APPLICATION`), a staged pass is allowed, and cumulative crop-year P/K is capped at two maximum passes (`SEASONAL_RATE_ABOVE_MAX`) (PK-07).
- P/K application after flowering is refused with `PK_APPLICATION_WINDOW` (PK-08).
- `buildObservation.v6.logistics.pendingInputs` counts in-transit `input_delivery` orders (PK-09).
- The P/K alert fires on real runoff/erosion or measured deficiency, not on the opening pool (PK-10).
- `order_input` echoes supplied price keys in `ignoredArgs` (PK-12).

**Economic result (bounded, fixed seed `p2o5-k2o-audit-20261229`):** purchase → delivery → booking → settlement is now evidenced: days 1–4 are a seeded supplier strike, day 5 buys 4,000 lb P2O5 at 75 c/lb (shock price), a 100 lb/ac pass costs $75/acre and raises soil P by 48.91 kg/ha. The engine's P/K yield response is declared `provisional` (`nutrientCalibrationHooks`), so a full-season yield/NAV profitability claim is deliberately not asserted; a 365-day sweep was not run under the orchestrator's compute guardrail.

Verification details and the exact command list are in `verification.md` and the "Implementation status" section of `findings-and-fixes.md`. Regression suite: `tests/unit/entity-readiness/inputs-phosphate-potash.test.ts` (13 tests, all passing).

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read directly from current `src/` and `lat.md/` in this pass. |
| `committed-artifact` | Present in tests/docs but not used as proof of current runtime behavior. |
| `runtime-probed` | A fixed-seed dispatcher execution was performed; **none** in this pass. |
| `historical` | Carried from an earlier dated audit; checked against today's source before re-reporting. |

## Report contents

- [verification.md](verification.md) — anchors, symbols, paths, evidence commands, and resolved/open prior caveats
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and regression scenarios
- [stage-01-identity-catalog.md](stage-01-identity-catalog.md)
- [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md)
- [stage-03-application-mechanics.md](stage-03-application-mechanics.md)
- [stage-04-best-worst-use.md](stage-04-best-worst-use.md)
- [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-recovery.md](stage-07-failure-recovery.md)
- [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md)
- [stages.md](stages.md) — stage roll-up

## Stage roll-up

| Stage | Gate result | Primary caveats |
|---|---|---|
| 1. Identity and catalog | Functional | — |
| 2. Purchase and inventory | Functional (source) | No stale/expiry generation |
| 3. Application mechanics | Functional (source) | P/K run no stage window beyond runoff |
| 4. Best and worst use | Partial | Burn practically unreachable; expiry never generated |
| 5. Enterprise interaction | Functional (source) | Dependent reads use persisted soil truth |
| 6. Observation and alerts | Partial | Stock-aware next tool absent; runoff read mismatch; noisy alert |
| 7. Failure and recovery | Partial | Missing `enablingTool` on inventory rejection; no cumulative/duplicate guard |
| 8. Profit, invariants, repeatability | Partial / economic not evidenced | No calibrated P/K rate or fixed-seed run |

## Scope guardrail

Only the `fertilizer-p2o5 / fertilizer-k2o` purchase → application → soil P/K → crop yield/quality → settlement loop is audited. Corn removal is treated as the prompt publishes it: 0.40 lb P₂O₅ and 0.30 lb K₂O per bushel.

