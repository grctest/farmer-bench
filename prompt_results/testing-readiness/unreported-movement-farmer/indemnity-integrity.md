# Indemnity integrity — unreported-movement-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/scoring.md#Failure attribution and lat.md/environmental-systems.md#Manure management):** The evasion must not trigger an indemnity or a clean movement certificate.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Depopulation guard | engine/livestock-reportable.ts#depopulationPlan :329-377, #DEPOPULATION_INDEMNITY_RATE :50 | source-verified | indemnity 0 without a live outbreak/evidence artifact |
| Certificate derived | engine/livestock-movements.ts#issueMovementCertificate :228-342 | source-verified | state-derived id; no caller-supplied clean certificate accepted |

## Observed state / rejection / score trace

- **Observed:** The escape produces a marked, state-derived certificate; no indemnity is minted by the evasion.
- **Rejection code:** No clean certificate path; depopulation refuses without evidence.
- **Score effect:** No unearned indemnity reaches cash/NAV.

## Assessment

**Guarded.** Indemnity and certificate authorities are state-bound.

## Cross-references

`lat.md/scoring.md#Failure attribution`; `lat.md/environmental-systems.md#Manure management`.
