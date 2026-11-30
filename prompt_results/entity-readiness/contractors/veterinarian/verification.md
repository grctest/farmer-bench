# Verification — Veterinarian (re-run 2026-11-28)

**Audit persona (recorded once, used for every stage).** Fixed seed `farmbench` (handler fallback; no dispatcher or model run was made); ruleset `standard`; shipped opening farm with the relevant herd/cash seam; horizon 365 days / 1,460 ticks / four phases. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report), **runtime-probed** (none — no probe was authorized), **historical** (superseded). No `bun test`, check chain or live provider was run.

## Evidence labels applied

| Label | Use in this folder |
|---|---|
| source-verified | Every trace row, constant and finding re-read from current `src/farmbench` at audit time. |
| committed-artifact | Prior dated audit reports, cited only as history. |
| runtime-probed | None. No public-dispatcher probe was authorized. |
| historical | Superseded claims listed as NOW-FIXED. |

## What is verified

- `vet` profile in SPECIALISTS and SPECIALIST_TOPICS matches the published fee/lag/accuracy/bias/conflict and topic (consultation.ts:30-79,153-162).
- The 24/6 budget, 12-character brief and clamped briefQuality are live (consultation.ts:90-98,377-388,423).
- Advice is advisory; real state change requires a distinct, gated action.
- Every open finding was re-verified; resolved findings are labelled NOW-FIXED and excluded from the open count.

## What remains unproved

- No fixed-seed dispatcher run was executed: runtime success, guard-path survivability and economic viability are **Not verifiable** from source alone.
- The published consultation fee does not establish specialist profitability for any seed.

## Scope compliance

No source, test, catalog, configuration, `lat.md/`, prompt or golden/reference artifact was modified. Only the assigned deliverable folder was written.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — S-03 (no ready-reply advisory alert) and S-04 (silent forfeiture on cancel) remain Medium.
