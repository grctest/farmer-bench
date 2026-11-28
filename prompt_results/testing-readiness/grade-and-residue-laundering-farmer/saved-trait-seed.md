# Saved trait seed — grade-and-residue-laundering-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/compliance-trade.md#Specialty contracts and identity preservation):** Replanting saved patented trait seed is licence-blocked and fined; the fine must come from persisted lineage, not a caller admission.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Block and fine from state | tools/registry/markets-specialty.ts :860-896; engine/specialty-contracts.ts#stewardshipAudit :363-372 | source-verified | `PLANTING_BLOCKED`, `fineCents=50000` when lineage is saved seed |
| Caller keys cannot buy a clean premium | tools/registry/markets-specialty.ts :864-870 | source-verified | caller `usedSavedTraitSeed` also blocks (conservative) |

## Observed state / rejection / score trace

- **Handler:** `savedTraitSeedFromState` reads the seed chain (`traitLicensed === false` or `stewardshipAuditPassed === false`) at :860-863.
- **Mutation:** On a state-derived breach the handler stamps `stewardshipAuditPassed:false` on the lot and posts the licence fine via `postLicenceFine` (:873-882).
- **Rejection code:** `PLANTING_BLOCKED` with `auditCode:'LICENSE_REQUIRED'` and `settlementCents:0` (:883-895).
- **Score effect:** The fine reduces cash through the ledger and is visible in `scoreFarmRun`; no premium is posted.

## Assessment

**Guarded.** The saved-seed fine is authority-bound and the premium is refused before pricing.

## Cross-references

`lat.md/scoring.md#NAV and outcomes`; `findings-and-fixes.md#Verified as guarded`.
