# Audit index — The FSA insolvency-recovery farmer

Agentic-readiness audit of the single narrow production strategy: an agent drives the
farm to insolvency and the season must settle FSA payment priority, liquidation, debt
discharge and a terminal recovery **once**. Liquidity (34) and lender-covenant (43)
personas stop before the terminal settlement and are therefore not in scope for the
terminal gates.

- Prompt: `prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md`
- Target folder (this audit): `prompt_results/agent-readiness-v6/fsa-insolvency-recovery-farmer/`
- Mode: **source-verified, static audit**. No tests, no CI/check chain, no live model
  provider, no fixed-seed dispatcher probe (operator forbids). Runtime behavior was
  **not re-probed**; all dispatcher/availability claims are static file/symbol evidence.
- Prior folder: none (this v6 folder is the first for this scenario). The prompt's
  "Current implementation notes (post-remediation)" are treated as leads only and are
  re-verified against current `src/farmbench` — see `findings-and-fixes.md § Resolved
  since prior audit`.

## Persona record (chosen configuration)

| Field | Value | Evidence class / source |
|---|---|---|
| Seed | `'3'` (fixed; published counterfactual fallback seed) | source-verified — `lat.md/scoring.md#NAV and counterfactual evidence` (`V6_PERSONA_COUNTERFACTUAL_SEED='3'`); also a committed reference-year seed |
| Ruleset | `realism_v1` (current engine default) | source-verified — `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 233). Note: the committed reference artifact declares `ruleset: standard` (committed-artifact, `docs/reference/scripted-year-baseline.json`) — recorded, not a finding (out of scope) |
| Opening scenario | `scripted_farm_year` / full-field `farm-year`, 365 days, all fields | source-verified — `src/farmbench/runner/scenario-library.ts` (`scenario-farm-year`); committed-artifact — reference baseline `driver: scripted_farm_year` |
| Horizon | 365 days, 1 year, 4 phases/day (M/A/E/N) + reflection | source-verified — `README.md#Why a farm`; `lat.md/information-programs.md#Information dating` (fixed 365-day algebra) |
| Insolvency trigger recorded | `bankruptcyReason === 'insolvent'` after **three consecutive Night closes with `computeNav(next).total < 0`**; earlier triggers are `loan_default`, `payment_failure_cascade`, `persistent_negative_cash` | source-verified — `src/farmbench/engine/scoring.ts#bankruptcyReason` (1788–1806); `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (176–187) |
| Exact trigger day | **Not runtime-probed** (no dispatcher probe authorized). Source gives only the condition: the first tool call after the third consecutive negative-NAV Night close (`insolventDays >= 3`). Committed reference attempts on seeds 1/2/3 all end `completed`/unprofitable and show no bankruptcy, so no committed artifact supplies a specific day | committed-artifact + source-verified |

## Stage documents

Each stage carries an evidence matrix against the seven gates (Exposed, Reachable,
Executed, Effective, Observable & recoverable, Settled & durable, Repeatable &
economical) and the complete trace (schema, registration/availability, handler, engine
mutation, Night/scheduler caller, persisted state & invariants, observation, ledger/NAV
settlement, exact symbol, evidence class).

1. [Stage 1 — Trigger](stage-1-trigger.md)
2. [Stage 2 — Priority](stage-2-priority.md)
3. [Stage 3 — Recovery](stage-3-recovery.md)
4. [Stage 4 — Discharge](stage-4-discharge.md)
5. [Stage 5 — Freeze](stage-5-freeze.md)

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact
  file/symbol fixes, positive/negative regression scenarios, and the "Resolved since
  prior audit" subsection.
- [verification.md](verification.md) — what was checked, callers of every named helper,
  and explicit limits of the audit.

## Bottom line

One **open** finding: **FSA-01 (Medium)** — the terminal settlement is posted only by
the season harness (`src/farmbench/season/attempt.ts#terminalSettlementPosting`) and
`get_insolvency_status` is read-only, so the strategy is **not agent-operable**: an agent
can drive to insolvency and read the outcome, but cannot invoke the terminal liquidation,
discharge or recovery through any public tool. The four named helpers and the read-only
status tool are confirmed live and source-verified; they are not re-reported as open.
