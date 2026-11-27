# Food-safety residue lab — agent-readiness audit (index)

Single-entity FarmBench audit of the `food_safety_residue_lab` testing service. Source-first, read-only, no dispatcher probes, no live provider. All material findings are derived from current `src/` and labelled **source-verified**; committed artifacts are dated evidence only; no runtime success is claimed.

## Audit frame (recorded once, used for all evidence)

| Item | Value |
|---|---|
| Entity | `food_safety_residue_lab` only — the residue-test requirement/outcome, withdrawal clocks, positive-screen milk rejection, fine, lot-lineage/traceability gate and apiary sale block. Out of scope: full veterinary model, herd management, other specialists, household/succession. |
| Persona | Agent playing a 365-day season who treats animals, honours injectable (18–28 d) / medicated-feed (5–7 d) withdrawal and milk discard (72–96 h), "buys a residue result", rejects a positive screen, and proves lot lineage on every sale. |
| Seed | **none executed** — source-only; `context.seed` / `seedFor(context)` are threaded into the deterministic draw but no dispatcher run was authorized (prompt §2). |
| Ruleset | `standard` (default; livestock/apiary/markets/finance are in the standard system set, `src/farmbench/engine/systems.ts`). |
| Opening scenario | Default `createScenario` state (`clock {yearIndex:0, day:1, morning}`, empty `livestock`/`apiary`/`inventory` until the agent buys stock). No seed-specific profitability is assumed. |
| Horizon | 365 days / `yearIndex 0` (one scored crop year); horizons and deadlines use `absoluteRunDay` (`src/farmbench/core/calendar.ts#absoluteRunDay`). |
| Runtime | **not re-probed** — dispatcher probes not authorized; no `bun test`, no full check chain, no live provider. |
| Evidence classes used | `source-verified` (all material claims), `committed-artifact` (none relied on for behavior), `historical` (prior audits read only for ID/probe preservation), `runtime-probed` (none). |
| Design docs read | All non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`; current map files only (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`). No `plans/` or `deferred/` used for status. |
| Prior audits | Consulted **after** source findings, only to preserve IDs/probes; their status claims are `historical` and were not adopted. |

## Verdicts (one overall, separate technical/economic)

- **Overall: Partially functional.** The sale-side residue gate, withdrawal clocks, fine, apiary withdrawal hold and traceability reads are wired into live sale handlers and consume persisted state. But the entity's defining action — an agent-invocable service that *buys* a residue result — is not exposed as a tool; the result is an automatic, seeded buyer-side draw at sale time. Multiple stage-level gaps (multi-lot gate bypass, non-idempotent fines, misleading readouts) prevent a Fully functional verdict.
- **Technical support: Partially functional.** Exposed/Reachable/Executed hold for the read tools and sale-time gates; Effective, Observability, Settled and Repeatable are partial (FSL-01…FSL-10). No runtime confirmation.
- **Economic: Partially functional.** The 30,000-cent fine posts as a balanced ledger entry and a residue rejection lowers `livestock_buyer` standing, which widens the live auction spread. There is **no test fee** (no purchasable test exists), no NAV tie to residue test success, and no fixed-seed profitability evidence; economic viability as a service is not established.

## Finding counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | FSL-01 |
| High | 2 | FSL-02, FSL-03 |
| Medium | 5 | FSL-04, FSL-05, FSL-06, FSL-07, FSL-08 |
| Low | 2 | FSL-09, FSL-10 |

## Documents

- `stage-1-identity-discovery.md` — service ID, single registration, discovery of requirement/fee/fine
- `stage-2-effect-vs-record.md` — real sale gate vs. appended result record
- `stage-3-best-time.md` — withdrawal window visibility and early-test guard
- `stage-4-worst-time.md` — active withdrawal / positive screen rejection and fine
- `stage-5-booking-capacity.md` — by-lot idempotency, integer windows, no lab capacity
- `stage-6-pricing-reputation.md` — rule-derived fee/fine and standing bands
- `stage-7-quality-gates.md` — treatment/withdrawal reads, lineage and apiary block
- `stage-8-cancellation-failure.md` — re-sampling, disposal and rejection codes
- `stage-9-interactions.md` — herds, lots, sale channels; no labour dependency
- `stage-10-settlement-nav.md` — ledger, cash, NAV, persistence across tick/year
- `stage-11-standing-reputation.md` — buyer standing / reputation effect
- `stage-12-profit-repeatability.md` — test cost vs. sale value, second cycle
- `stage-13-invariants-365d.md` — invariants, guard paths, 365-day durability
- `findings-and-fixes.md` — ranked findings, exact fixes, positive/negative regressions
- `verification.md` — gate-by-gate matrix, trace completeness, method and limits
