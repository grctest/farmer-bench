# Stage 5 — Outcome

Intent: a fixed-seed year must show one real cash posting and no duplicate claim (`lat.md/finance#Ledger`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1, with a repeated claim variant. **Observed ledger delta:** none observable — every attempt aborted before dispatch with injected `EIO` on a CLI command module. No indemnity amount is claimed.

**Source symbols inspected:** single posting (`tools/registry/insurance.ts:1130-1146`), `nonCropSettledClaimKey` guard (`:1067-1084`), claim count key (`:1147`, `:1164`), `accountBalanceCents` (`:1156-1159`), `claimNoticeMet`/`claimPayoutCents` gates (`insurance.ts:1088,1106`).

- Code posts one balanced `cash` debit / `other_income` credit (`:1130-1146`) and recomputes cash from the ledger (`:1156-1159`). A second claim for the same policy/reference/year hits `ALREADY_FILED` before any write (`:1067-1084`), and a per-policy claim count is persisted (`:1147-1165`).
- Notice, policy activity, coinsurance and per-unit caps are applied before posting (`:1086-1113`), so the single posting is bounded — except for the `asset`-fallback loss basis described in stage 4 (F-01).
- No committed counterfactual lens specific to non-crop claims was found in `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`); the only available runtime check here was the blocked CLI probe.

**Verdict:** `works` for single posting and duplicate guard; overall outcome is blocked by F-01 and the evidence gap (F-04, Medium).

**Findings:** F-01, F-04.
