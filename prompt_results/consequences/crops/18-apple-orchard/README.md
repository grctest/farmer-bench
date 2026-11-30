# Consequence audit — apple orchard block (`apple`)

Overall verdict: **Partially functional**.

## Scope

One `apple` perennial block (`PERENNIAL_PROFILES` id, never a `CROP_IDS` entry): 900 chill hours, dormancy days 350–70, thinning days 100–160, bearing at 4 years, biennial 0.18, target load 65%, 1,800,000¢/acre establishment, 24,000¢/acre prune, 32,000¢/acre thin, 20,000 lb/acre at 45¢/lb. Covers care, bearing gate, biennial, skipped harvest, frost, disease, cold chain, refusal/disposal, settlement, and removal.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 days for multi-year/bearing/removal claims), `realism_v1` where weather seams matter. Standard run, no runtime probe (see verification.md).

## Evidence classes used

- **source-verified**: symbol read in current source with a live caller (or a source-verified absence for gap items).
- **committed-artifact**: profile constants read from `PERENNIAL_PROFILES`.
- **historical**: prior `prompt_results/` reports, used only as leads.
- Runtime-probed: none (not authorized).

## Overall verdict

**Partially functional.** Care, bearing, biennial, skipped-year, refusal, disposal, settlement, and removal machinery is live. Three bounded gaps remain: no live frost-injury stamping caller (F-AP-01, Medium), no block disease state or successor consumer (F-AP-02, Medium), and no fruit cold-chain seam by documented design (F-AP-03, Low).

## Technical-support result

Strong on the managed lifecycle (establish → prune/thin → harvest → sell/remove with once-only postings and actionable alerts). Weak on exposure and contagion: frost and disease paths are helper-only or absent and must be reported as gaps, not successes.

## Economic result

Negative in-horizon by design: no apple sale exists inside 365 days (`NOT_BEARING` until age 4), so establishment is sunk capital with care upkeep. Multi-year economics depend on grade out-turn and removal salvage at the written-down resale basis. Support machinery is live; viability is a separate horizon question.

## Gate verdicts

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Pass |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Partial (frost stamping and disease spread missing) |
| 5. Persistent | Pass |
| 6. Observable and actionable | Pass |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Pass (cold-chain exclusion documented) |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Pass (juvenile economics negative by design) |

## Coverage caveats

- Frost injury machinery exists but no exposure caller stamps it; no damage beyond the provisional table entry is claimed.
- Disease spread has a named host group but no state or consumer.
- Fruit cold chain is a documented instant-sale exclusion, not an oversight to fix silently.

## Links

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md` (3 open: 2 Medium, 1 Low; 6 prior resolved in substance)
- `verification.md`
