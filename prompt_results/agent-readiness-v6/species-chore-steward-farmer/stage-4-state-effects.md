# Stage 4: State effects — species-chore steward farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Partially functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Litter/brooder stamps persist | `engine/species-husbandry.ts#performSpeciesChore:216-232` | source-verified | pass |
| Care-ledger stamps reach welfare/health | `engine/care.ts#recordCareTask / #careStatus` | source-verified | pass |
| Egg dozens from accrued units | `engine/species-husbandry.ts:264-276` | source-verified | partial: no saleable lot (F3) |
| Guardian walk reaches predation risk | `predation.ts#predationRisk:399-401` | source-verified | partial: filtered (F1) |

## Complete trace
- **Public tool/schema**: No new tool; reads via `get_species_status` / `get_welfare_report`.
- **Registration/availability**: Dependent on registered herd and prior chore.
- **Handler**: Chore handler patches `speciesDetail` and top-level `brooderTempC`/health.
- **Engine mutation**: `litterConditionPct`, `brooderTempC`, `eggsCollectedDozens`, care stamps, `healthPct + healthDelta`.
- **Scheduler/Night caller**: `advanceSpeciesChoresNight` decays litter/expiry and emits missed notices.
- **Persisted state/invariants**: Care stamps consumed by `careStatus`; egg stamp terminal (F3).
- **Observation/alert**: Effects visible in status/observation; `SPECIES_CHORE_MISSED` generic only (F4).
- **Ledger/NAV settlement**: No direct NAV line; herd value via `livestockNavValueCents`.
- **Exact symbols/evidence**: As matrix; all source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective partial (F3 no saleable egg inventory; F1 walk stamp has no risk consumer).

## Findings
F3 (Medium), F1 (High). Evidence: source-verified.
