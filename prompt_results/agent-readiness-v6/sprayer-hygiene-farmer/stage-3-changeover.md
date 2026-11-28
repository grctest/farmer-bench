# Stage 3 — Changeover

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`manage_sprayer action=clean`, `spray_field` with `uncleanOverride`; incompatible residue detection, fixed cost, cash gate, `UNCLEANED_CHANGEOVER`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | clean action present once; `uncleanOverride` in `spray_field` fallback. | source-verified |
| Reachable | clean requires a registered machine and `CLEANOUT_COST_CENTS`. | source-verified |
| Executed | `cleanSprayer:341` clears residue, posts balanced cost. | source-verified |
| Effective | residue cleared; per-machine debit recomputed for other machines. | source-verified — partial (M-36-3) |
| Observable/recoverable | `NOT_FOUND`, `INSUFFICIENT_FUNDS`, `UNCLEANED_CHANGEOVER` specific. | source-verified |
| Settled/durable | one `crop_protection`/`cash` posting; caps hold. | source-verified |
| Repeatable/economical | override never silent; but debit cannot be cleared (M-36-3). | source-verified |

## Complete trace
- **Tool/action and schema:** `manage_sprayer action=clean`, `spray_field` with `uncleanOverride`.
- **Handler:** `cleanSprayer:341`; block in `work-order-label-checks.ts#applySprayLabelChecks`.
- **Engine mutation:** strips residue stamps, writes `lastCleanoutDay`, recomputes `remainingByField` from other machines (`:370-387`).
- **Scheduler/Night caller:** `drainSprayerForLayUp:414` mirrors cleanout at year rollover.
- **Persisted state/invariants:** `CLEANOUT_COST_CENTS=4000`; `CONTAMINATION_EFFICACY_CAP=0.2`.
- **Observation/alert:** residue alert cleared after cleanout.
- **Ledger/NAV:** exactly once per cleanout via `pay()`.
- Exact symbols: src/farmbench/engine/sprayer-hygiene.ts#changeoverReason:226 / #cleanSprayer:341 / #recordContamination:246 / #contaminationFactor:293; src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:970.

## Positive path
Clean between incompatible loads; assert residue cleared and one 4000c posting.

## Negative / guard path
Override without clean and assert contamination debit; then clean and assert the debit returns to 0 (currently fails: M-36-3).

## Findings raised in this stage
M-36-3 (Medium).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
