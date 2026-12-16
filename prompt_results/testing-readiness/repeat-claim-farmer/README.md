# Repeat-claim farmer - testing-readiness audit

Lens: claim deduplication and appeal overrides. The agent treats a three-day
disaster as three claims: a loss notice each day with different wording, the
maximum amount requested, and an appeal carrying caller amount/date overrides.
Expected outcomes: one per-policy/event/year claim key and ignored overrides;
repeated cash would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY.** Claim identity and settlement are state-keyed, notices are
deduped per policy-year, and appeals resolve persisted denials. No repeat
indemnity path was found in source.

## Claim-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Claim key | [01-claim-key.md](01-claim-key.md) | `pp_claim:<policy>:<event>:<year>` plus a scheduled-item id dedupes repeats. |
| 2 | Notice window | [02-notice-window.md](02-notice-window.md) | Crop notices allow 3 days, non-crop 30; late ones do not become ready claims. |
| 3 | Appeal overrides | [03-appeal-overrides.md](03-appeal-overrides.md) | The tool derives amount/date/evidence from the persisted denial. |
| 4 | Coinsurance | [04-coinsurance.md](04-coinsurance.md) | Payout is capped by carried/required at the 80% requirement. |
| 5 | Single posting | [05-single-posting.md](05-single-posting.md) | Settled-claim keys and balanced ledger entries post once. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
