# Stage 3 — Standing and effect

## Claim under audit

Do `DEFAULT_REPUTATION_SCORE=50`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation` change real processor price/terms from persisted standing rather than a caller label?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109` | source-verified | `0.95 + score/1000` → 50=1.000, 0=0.950, 100=1.050 |
| `reputation.ts#reputationTermsMultiplier:112-114` | source-verified | `0.9 + score/500` → 50=1.000, 0=0.900, 100=1.100 (arithmetic) |
| `reputation.ts#adjustReputation:199-242` | source-verified | bounded, deterministic, state-backed, rejects empty id / non-finite delta |
| `buyer-standing.ts#getBuyerStanding:81-126` | source-verified | blends reputation + delivery standing + `regulatorComplianceFactor`; returns price/terms multipliers |
| `markets.ts:1268-1271,1344-1346` | source-verified | processor price multiplier applied to welfare/transport-adjusted payout |
| `markets.ts:1425-1426` | source-verified | `processorStandingScore` and `processorStandingPriceMultiplier` returned in `data` |
| Live terms callers | source-verified | `buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524`, `logistics.ts:1929` |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `send_to_processing` uses persisted score | standing gate at `:1065` | `welfareAdjustedPayoutCents = base × priceMultiplier` (`:1345`) | sale-time, not Night | score lives in `state.reputation` | score/multiplier in sale `data` | receivable at adjusted amount | `reputation.ts#reputationPriceMultiplier`, `markets.ts:1345` | source-verified |
| Terms | no processor term consumer | n/a | none at processor outlet | n/a | n/a | n/a | n/a | `reputation.ts#reputationTermsMultiplier` | source-verified (absent at outlet) |

Caller cannot pass a score/band/multiplier; `ignoredArgs` (`:1273-1287`) rejects caller price marks. Standing is read from state via `getBuyerStanding`, never from caller input.

## Verdict

**Partially functional (source).** Price effect is real; term effect is absent at this outlet. Raises **P-03 (Medium)** and **P-04 (High, see stage 5)**. Runtime not re-probed.

## Regression scenarios

Positive: a processor score of 0 yields a lower payout than score 50 for the same herd. Negative: a forged `priceMultiplier` argument changes the payout; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
