# Stage 11 — Standing and reputation

**Stage verdict: Pass (explicitly standing-neutral).** The lawyer is absent from the counterparty graph, never writes reputation or buyer standing, and cannot move any band. The neutrality is structural, and the registry description says so; **LAW-19 (Low)** records that this is not surfaced in `status` and that `counterpartyKind('lawyer')` is `unknown`.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | `COUNTERPARTY` has no lawyer key (nor does the starting reputation graph seed one) | source-verified | `reputation.ts#COUNTERPARTY` :16-40; `createReputationState` :518-526; `scenario.ts:811-815` |
| 2 | No lawyer booking, reply or cancellation calls `adjustReputation`; only vet, agronomist and nutritionist do | source-verified | consultation.ts:548-580, 761-786, 1605-1639 |
| 3 | `counterpartyKind('lawyer')` returns `unknown` | source-verified | negotiation.ts:32-67 |
| 4 | No lawyer path writes buyer standing or the blacklist | source-verified | `buyer-standing.ts` writes only through `recordBuyerSale` :243-253; no consultation read/write |
| 5 | The reputation bands (`trusted` ≥ `REPUTATION_TRUSTED_MIN_SCORE` 85, `good`, `neutral`, `watch`, `blacklisted`) are untouched by a lawyer engagement | source-verified | reputation.ts:81-100; no writer (rows 2-4) |
| 6 | The tool description states the lawyer is no-conflict and standing-neutral, and that advice never changes reputation or lien standing | source-verified | registry/consultation.ts:164-165 |
| 7 | A committed regression asserts booking + reply leave `reputation` and `marketSalePaths` deep-equal | committed-artifact | `tests/unit/entity-readiness/contractors-lawyer.test.ts:386-395` (not executed) |
| 8 | The lawyer is not published in `status` as a standing-bearing specialist (only vet, crop consultant and nutritionist standings are shown) | source-verified | registry/consultation.ts:250-252 |

## Full trace

```
book    → adjustReputation only for vet/agronomist/nutritionist     (consultation.ts:548-580)
reply   → adjustReputation only for vet/agronomist/nutritionist     (:761-786)
cancel  → reversal only for vet/agronomist/nutritionist             (:1605-1639)
lawyer  → no counterparty key, no buyer-standing write, no band move
```

## Gate assessment

| Gate | Result |
|---|---|
| Effective | Pass in the negative sense: the intended (neutral) variable does not change. |
| Observable | Partial — neutrality is stated in the description but not reported by `status` (LAW-19). |

## Findings

- **LAW-19 (Low)**.
