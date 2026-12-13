# Consequence audit 11 — recovery, remediation and residual damage

Scope: paid, bounded recovery and the residual damage it leaves: from an existing consequential state through a reachable recovery action, its real cost and bounded gain, to residual damage that still governs re-sale price and survives replay and year rollover.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `realism_v1` (sole resolved ruleset) |
| Opening scenario | `standard` |
| Observability / detail | `full`; livestock detail requested `herd`, engine default `individual` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for residual damage, re-sale and year-boundary claims |
| Runtime | **Not re-probed.** No dispatcher probe authorized. No tests, lint, typecheck, `lat check` or providers run. |

Evidence classes: **source-verified**, **committed-artifact**, **historical**. No runtime-probed claim.

## Overall verdict

**Partially functional.**

- Technical support: treatment with withdrawal, sprayer cleanout with per-machine isolation, shop jobs with real downtime, drying/regrade, replant under planting-day fitness, cull/remove apportionment and once-keyed settlement all have live callers and persisted state. Two gaps: the repair price is not a function of the value restored at low condition (F11-01, same source fact as audit 09's high finding), and the documented uniform sale-side spray-residue refusal has no caller (F11-02).
- Economic result: residual damage generally survives (grade ladders, withdrawal clocks, wear history, perennial history, field history). The repair pricing can convert a nearly worthless machine back to full value for ~1 cent, which is the "full reset" this prompt forbids.

Severity counts: **1 High, 1 Medium, 1 Low.**

## Coverage caveats

- Source-only; no post-recovery sale, replay or 730-day observation.
- Dynamic ids (`L-*`, `H-*`, `M-*`, `TRT-*`, `JOB-*`) are state-derived and not invented.
- Prior runs in this folder were replaced and not carried forward as truth.

## Deliverables

`gate-01`..`gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
