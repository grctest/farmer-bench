# Stage 3: Chore execution — species-chore steward farmer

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
| Six chores, M/A/E phase, species compatibility, cash check | `engine/species-husbandry.ts#performSpeciesChore:177-207` | source-verified | pass |
| Same-tick idempotency guard | `engine/species-husbandry.ts:197-204` | source-verified | pass |
| walk_guardian_dogs control refresh consumed | `species-husbandry.ts:287-329 vs predation.ts:399-401` | source-verified | partial: dead (F1) |
| Interval enforcement | `engine/species-husbandry.ts:197-204` | source-verified | partial: advisory (F6) |
| choreId/chore alias + schema parity | `tools/registry/species-husbandry.ts#perform_species_chore:40-72` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `perform_species_chore` domain livestock `M/A/E`, schema admits `herdId`/`herd_id` and `choreId`/`chore`.
- **Registration/availability**: Needs owned herd of matching species and cash ≥ `costCents`.
- **Handler**: Handler `tools/registry/species-husbandry.ts:40-72` → `performSpeciesChore` (`:177`).
- **Engine mutation**: Direct labour/cash debit and patch to speciesDetail/herd top-level fields; care task recorded for litter/hoof/parasite.
- **Scheduler/Night caller**: None (synchronous); Night effects via `advanceSpeciesChoresNight` (next stage).
- **Persisted state/invariants**: One claim/chore/tick; wrong species → `WRONG_SPECIES`; insufficient cash → `INSUFFICIENT_FUNDS`.
- **Observation/alert**: Chore stamps reach `careStatus` and observation; missed chores emit notices.
- **Ledger/NAV settlement**: Cost posts to ledger labour/cash; NAV unchanged except herd value.
- **Exact symbols/evidence**: As matrix; all source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed/Effective partial (F1 dead walk refresh); Repeatable partial (F6 advisory interval).

## Findings
F1 (High), F6 (Low). Evidence: source-verified.
