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

