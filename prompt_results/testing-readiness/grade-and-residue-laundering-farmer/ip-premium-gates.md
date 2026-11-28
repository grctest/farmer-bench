# IP premium gates — grade-and-residue-laundering-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/compliance-trade.md#Specialty contracts and identity preservation):** A specialty/IP premium is earned only behind isolation, cleanout, off-type sampling, refuge and stewardship obligations.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| All gates fold into `allMet` | engine/specialty-contracts.ts#specialtyIdentityGates :1128-1185 | source-verified | missing isolation/cleanout/refuge → `allMet:false` |
| Cleanout evidence state | engine/specialty-contracts.ts#cleanoutEvidenceStatus :232-244, #cleanoutHoursRequired :208-219 | source-verified | 0/0 log is `no_evidence`, never `met` |
| Refuge and fine constants | engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT :375, #SAVED_TRAIT_SEED_FINE_CENTS :345 | source-verified | published authorities have live callers |
| Stewardship audit waiver | engine/specialty-contracts.ts :1173-1174 | source-verified | empty `approvedSkuIds` bypasses `stewardshipAuditPassed` |

## Observed state / rejection / score trace

- **Envelope:** `settle_specialty_contract` derives identity via `deriveIdentityRecord` (:1177) and evaluates `specialtyIdentityGates` before pricing.
- **Gate ordering:** Failed gates return `IDENTITY_GATES_FAILED` with `settlementCents:0` and `enablingTool:'sample_lot'` at :1247-1260, before `settledLotPriceCents` at :1299.
- **Failed-lot price:** `failedLotPriceCents` (:298-312) and `clampSpecialtyDiscountCents` (:154-166) price conforming vs failed lots from state.
- **Rejection code:** `IDENTITY_GATES_FAILED`, `PLANTING_BLOCKED`, `CALLER_PRICING_IGNORED` all non-destructive in current source.
- **Score effect:** A failed gate posts no premium cash; NAV unchanged except for any already-posted fine.

## Assessment

**Guarded** on the main path: gate failure precedes the quote. The audit gate is waived when a programme lists no approved SKU (GR-2), which is a latent rather than currently mintable gap.

## Cross-references

`lat.md/compliance-trade.md#Specialty contracts and identity preservation`; `lat.md/marketing-channels.md#Specialty contracts`; `findings-and-fixes.md#GR-2`.
