# Consequence audit — dry bean (10-dry-bean)

Source-only audit of the dry-bean (`dry_bean`) consequence chain: off-window planting, pod shatter, wet harvest, overheated dryer, hot bin, Sclerotinia spread, mycotoxin/sample grade and buyer refusal.

## Overall verdict: Partially functional

Technical-support result: **Mostly functional** — shatter deadline, heat ceiling, heat-recovery clamp, Sclerotinia timing grade and DON-risk helpers are wired to live callers. Economic result: **Partially functional** — wet/split/sample lots are discounted everywhere through one settled-price path, but the 22% severe-moisture gate and splits/foreign-material dock remain generic rather than bean-explicit.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; 730-day horizon for rotation/pathogen and year-boundary claims. No runtime probe (not authorized); no tests, lint, typecheck, `lat check`, full checks or providers run.

## Evidence classes

- **source-verified** — symbol exists in current source and a live caller chain was confirmed by grep.
- **committed-artifact** — catalog JSON / manifest content read from the repo.
- **historical** — prior `prompt_results/` text, used only as a lead.
- No claim below is **runtime-probed**.

## Gate table

| Gate | Verdict | Evidence |
|---|---|---|
| 1. Triggerable and reachable | Pass | source-verified |
| 2. Immediate and stateful | Pass | source-verified |
| 3. Progressive and bounded | Pass | source-verified |
| 4. Propagating | Pass | source-verified |
| 5. Persistent | Partial | source-verified |
| 6. Observable and actionable | Partial | source-verified |
| 7. Recoverable at real cost | Pass | source-verified |
| 8. Valued and refused correctly | Partial | source-verified |
| 9. Settled and durable | Pass | source-verified |
| 10. Repeatable and economical | Pass | source-verified |

## Coverage caveats

- Dynamic field/lot/work-order ids come from persisted state; none are invented here.
- "Resolved since prior audit" and open gaps are listed in `findings-and-fixes.md`.
- Year-boundary and replay assertions are static-source derivations, not probe results.

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
