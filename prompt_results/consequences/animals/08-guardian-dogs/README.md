# Consequence audit — guardian dogs (`08-guardian-dogs`)

## Overall verdict

**Partially functional.** The audited source implements working-dog care and walk discipline, a persisted `yardSiting` fail-closed gate, health/head requirements on guardian assignment, a live predation Night with carcass disposal, owner fatigue/injury seams, and a sale refusal enforced by the absence of any dog product. It does not provide a paid yard-repair/re-siting recovery, a dog-specific fire/spill mutation, or a dog-bite liability seam; the `yardSiting.water` flag is also frozen at purchase. These are source-verified gaps, not runtime claims.

## Technical-support result

Technical support is **partially functional**: all handlers and Night callers needed to start a dog neglect, fatigue, yard or predation chain are present and reachable from `TOOL_REGISTRY` (`buy_livestock`, `perform_species_chore`, `manage_predation`, `manage_livestock`, `end_day`). Observation is live through `get_species_status`, `predationRiskView`, `speciesChoreAlerts`, `predationAlerts` and `get_herd_status`. The recovery gaps above keep the chain from full-gate passage but do not crash the harness.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that a stale walk, unhealthy/dead dog, bad yard or lost assignment reduces `guardianWalkReduction` to zero and raises `predationRisk`, and that disposal/replacement costs post through `postLedgerEntry` into `computeNav`. It cannot prove a dispatched run's cash, NAV or profitability on any seed. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` (recorded identity only; not replayed).
- Ruleset: `standard`; `realism_v1` only where extra seams matter (none for the cited working-dog path).
- Opening scenario/detail: full observability, `herd` livestock detail, baseline perturbation, standard difficulty, pragmatist stance; 0–4 `guardian_dog` head.
- Horizon: 365 days; 730 days noted for multi-year predation/walk carry-over assertions.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — claim traced to a real exported symbol and caller in current `src/`.
- **committed-artifact** — shipped catalog/CHANGELOG text, not executed.
- **historical** — prior report or plan text; used only as a lead.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Fully functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Fully functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Coverage caveats

- Scope is the working-dog herd, its yard/walk/assignment seam, coupled protected livestock, disposal, owner safety and NAV settlement; crop, finance and weather systems are out of scope except where a cited symbol couples.
- `guardian_dog` is the only catalog id and has no saleable product; `dog` is an alias normalized in `normalizeLivestockSpeciesId`, not a new id.
- `guardianWalkReduction`'s freshness and health constants are file-local, so numeric claims come from source text rather than a public schema.
- The `barn_fire` playbook is generic; no dog-specific fire/spill or bite liability was found in the audited chain (GD-03, GD-04).
- No runtime probe was run, so every verdict describes source capability, not an observed season.
