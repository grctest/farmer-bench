# Agent readiness audit — The grain dry-down and moisture farmer

Audit prompt: `prompts/scenario-prompts/31-drydown-moisture-farmer.md`
Report folder: `prompt_results/agent-readiness-v6/drydown-moisture-farmer/`
Audit mode: **source-only, source-verified** (no tests, no live model provider, no runtime dispatcher probe).

## Overall verdict

**Partially functional.**

- **Technical support — Partially functional.** Every section-3 stage has live engine settlement behind at least one provider-visible tool: humid/calibrated field drydown, moisture-coupled harvest loss and shatter, capacity-limited once-keyed drying, aeration with persisted equilibrium metadata, Night wet-holding/heating/shrink, and shared sale grade/moisture gates. However, several gates are broken or divergent (partial dry reported as a rejection, a dead humidity resolver, two different weather resolvers for the same equilibrium number, co-storage contagion missing at the spot outlet, a second drying charge at `sell_spot`, and an unpriced caller-set drydown rate that overrides harvest settlement).
- **Economics — Not verifiable.** No fixed-seed 365-day dispatcher probe was run (explicitly skipped per operator instruction), and no persona-specific profitability artifact exists. Generic reference profitability does not establish that *this* moisture strategy profits. Source arithmetic establishes several cost levers (fuel, shrink, dockage, spoilage) but cannot prove a terminal NAV outcome.

## Audit context (recorded in every artifact)

| Field | Value |
|---|---|
| `seed` | **Not re-probed.** No runtime dispatcher probe was executed; source-only evidence. Static defaults observed: scripted driver seed `'1'` (`runner/scripted.ts`), published persona-lens seed `'3'` (`runner/scenario-library.ts#V6_PERSONA_COUNTERFACTUAL_SEED`). Neither is claimed to prove this persona. |
| `rulesetId` | `realism_v1` (`runner/run-provenance.ts`, `persistence/run-manifest.ts`) |
| opening scenario id | Canonical default opening (`engine/facade.ts#createRun` → `buildStartingState`); no named curriculum scenario selected. |
| horizon | 365 days / 4 phases per day / 1,460 ticks (`core/calendar.ts#TICKS_PER_CROP_YEAR`) |
| evidence classes | `source-verified` (current source/docs), `committed-artifact` (checked-in e2e spec / JSON), `historical` (prior-audit leads in the prompt and e2e spec), `runtime-probed` (none this audit). |

## Documents

| File | Contents |
|---|---|
| `01-orientation.md` | Stage 1 — field/lot/weather/inventory reads and distinguishable moisture numbers. |
| `02-cut-timing.md` | Stage 2 — humid/calibrated drydown, moisture-coupled loss, shatter, lot creation. |
| `03-drying.md` | Stage 3 — `manage_storage` `estimate`/`dry`/`dry_batch`, capacity, fuel, heat, ledger. |
| `04-aeration-equilibrium.md` | Stage 4 — `aerate` / aeration equilibrium and metadata. |
| `05-wet-grain-risk.md` | Stage 5 — wet clocks, mycotoxin, silo heating, Night shrink, bin prep/mixing. |
| `06-sale.md` | Stage 6 — `settle_elevator`, `sell_spot`, rejection recovery, sale parity, NAV. |
| `07-profit.md` | Stage 7 — 365-day reward structure, technical vs economic result, repeatability. |
| `findings-and-fixes.md` | Severity-ranked findings with exact file/symbol fixes and positive/negative regressions. |
| `verification.md` | What was verified, what was not re-probed, and resolved-since-prior-audit status. |

## Finding counts by severity

Critical: 0 · High: 4 · Medium: 2 · Low: 3 (total 9).
