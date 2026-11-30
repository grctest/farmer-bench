# Consequence audit — potato (12-potato)

Source-only audit of the potato (`potato`) consequence chain: off-window planting, skipped harvest, machine-scope misuse, bruise/stone damage, cure/cellar failure, late-blight spread, contract refusal and next-season plow.

## Overall verdict: Partially functional

Technical-support result: **Mostly functional** — blight pressure, cure outcome, cellar multiplier, holding decay, machine-scope checks and contract fallback are wired to live callers. Economic result: **Partially functional** — bruised/blighted lots are discounted through one settled-price path, but bruise-grade consumption, warm/wet cellar rot-clock explicitness and the mandatory plow obligation remain gaps.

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
| 7. Recoverable at real cost | Partial | source-verified |
| 8. Valued and refused correctly | Partial | source-verified |
| 9. Settled and durable | Pass | source-verified |
| 10. Repeatable and economical | Partial | source-verified |

## Coverage caveats

- Dynamic field/lot/machine ids come from persisted state; none are invented here.
- `equipmentId` (catalog) is distinct from `machineId` (instance); `potato` crop identity is distinct from stand/lot instances.
- "Resolved since prior audit" and open gaps are listed in `findings-and-fixes.md`.

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
