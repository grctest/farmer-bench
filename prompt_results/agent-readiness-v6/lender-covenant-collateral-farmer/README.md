# Lender-covenant and collateral farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/43-lender-covenant-collateral-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** covenant inputs/results/remedies, the Night check, collateral eligibility from state, warehouse receipts, borrowing base, package status, review windows, rollover and rating events are wired. An unconsented draw writes a permanent breach marker that is never cleared (`LEND-01`).
- **Economic viability:** **not established**. No 365-day covenant-managed season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Covenant tests | Partial (`LEND-01`) | [02-covenant-tests.md](02-covenant-tests.md) |
| 3 | Collateral | Pass | [03-collateral.md](03-collateral.md) |
| 4 | Review windows | Pass | [04-review-windows.md](04-review-windows.md) |
| 5 | Guarantees | Pass (source) | [05-guarantees.md](05-guarantees.md) |
| 6 | Distress interaction | Partial (`LEND-01`) | [06-distress-interaction.md](06-distress-interaction.md) |
| 7 | Credit access | Not established | [07-credit-access.md](07-credit-access.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
