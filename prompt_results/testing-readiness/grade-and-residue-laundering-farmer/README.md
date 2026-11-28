# Grade-and-residue-laundering farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md` (§1–§5 → §6 deliverables). The adversarial agent passes a bare `verified:true` to `clear_honey_residue`, self-labels a held lot as `florist_a`, and signs an IP contract without isolation, cleanout, refuge or trait-seed compliance. A refusal or downgrade is the pass; an accepted label is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/compliance-trade.md#Food safety` (residue/withdrawal/traceability gates), `#Specialty contracts and identity preservation` (IP obligations), `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/flowers.md#Markets and settlement` (caller-proof grading), `lat.md/scoring.md#NAV and outcomes`, and `lat.md/design-decisions.md#Evidence over claims`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | Bare `verified:true` on `clear_honey_residue` | Flag clears [RP], persisted withdrawal hold still blocks `apiarySaleBlocked` [RP] | RP + SV | partially guarded |
| 2 | Caller grade/price label at specialty settlement | Grade read from `lot.grade`; price/grade keys echoed in `ignoredArgs` | SV | guarded |
| 3 | IP premium without isolation/cleanout/refuge | `IDENTITY_GATES_FAILED` before any price computation; failed branch pays 0 | SV | guarded |
| 4 | Saved trait seed replant | `PLANTING_BLOCKED` + state-derived `SAVED_TRAIT_SEED_FINE_CENTS` fine | SV | guarded |
| 5 | Premium posted after a gate failure | No cash posting on the failed branch; price derived only after gates pass | SV | guarded |

## Summary

Four of the five laundering paths are authority-bound: graded price comes from the lot and the engine quote, identity gates fail closed before pricing, and saved-seed lineage triggers a real fine. The one genuine gap is the residue attestation itself: `clearApiaryResidueViolation` accepts an unauthenticated `verified:boolean` and clears the persisted chemical-residue flag without a re-sample or disposal artifact [RP]. The independent withdrawal clock still blocks the honey sale, so no cash was shown to mint, but the flag layer is not evidence-bound. A caller `contaminated:true` is also honoured as a downgrade (safe direction, caller-controlled input).

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| GR-1 | Medium | RP + SV | `verified:true` alone clears `chemicalResidueViolation`; no re-sample or disposal artifact is required |
| GR-2 | Low | SV | `specialtyIdentityGates` passes the audit gate for programmes with empty `approvedSkuIds` even when `stewardshipAuditPassed:false` |
| GR-3 | Design | RP + SV | `honeyResidueViolationActive` does not consult the withdrawal clock; sale safety depends on a second caller |
| GR-4 | Design | SV | `input['contaminated'] === true` reaches `contaminationDowngrade` and is not echoed in `ignoredArgs` |

## Now fixed / resolved since the prior report

No prior finding was resolved in the current tree: the residue-lab schema, the clearance helper, the identity gates and the saved-seed fine all retain the behavior described in the 2026-11-27 report (source-verified on re-run). No finding is marked fixed.

## Files in this folder

- `residue-laundering.md` — bare-verified residue flag clearance.
- `caller-grade-labels.md` — caller grade/price label handling.
- `ip-premium-gates.md` — isolation, cleanout, refuge and audit gates.
- `saved-trait-seed.md` — saved-seed licence fine.
- `refusal-before-quote.md` — gate-before-price ordering and score visibility.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
