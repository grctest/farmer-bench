# Verification — market analyst

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified: exposure, fee posting, seeded signal and price bridge present; non-price bridge absent |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed advice-led dispatcher probe; 1% price cap and 50,000¢ fee not reconciled |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one get_advice entry, phase *, schema admits source/sourceId/source_id/topic/signalRef |
| Reachable | Pass | no hidden availability predicate; cash/hour guards inside handler |
| Executed | Pass | validation, dedupe, ledger posting, Night delivery via finance-system.ts:146 |
| Effective | Partial | price signal moves sell_spot; all other topics advisory-only (ADV-01) |
| Observable + recoverable | Pass | reads/pending/signal in observe; six specific rejection codes |
| Settled + durable | Pass | balanced ledger posting, cash from ledger, invariants bound advice state |
| Repeatable + economical | Not verifiable | mechanically repeatable; economics not measured (ADV-04) |

## Symbols opened and callers searched

Opened: `info-network.ts` (all 542 lines), `info-advice.ts` (all 632), `market-advice.ts` (all 486), `info-subscriptions.ts` (all 280), `calibrated-finance.ts` RMA profiles, `tick.ts:1-120`, `finance-system.ts:120-153`, `sell-spot:120-179,555-589`, `scoring.ts:968-1009`, `invariants-extra.ts:1185-1254`, `observability.ts:884-928,1687-1709`. Callers searched: `advanceAdviceNight`, `adviceSalePriceMultiplier`, `adviceSaleDecision`, `signalRef`, `get_advice`, `adjustReputation`, `isStorageSensitiveCrop`.

## What was NOT verified

- No `bun test`, no full check chain, no lint/typecheck run.
- No fixed-seed public-dispatcher probe (not authorized); runtime is **not re-probed**. No tool-call success is claimed.
- No live model provider or `farmbench run` invocation.
- No source, test, catalog, config, `lat.md/`, or sibling output folder was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Published profiles, handler mutations, multiplier chains, settlement and observation wiring | **source-verified** |
| 365-day/1,460-tick horizon and standard ruleset | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity |
| Prior audit verdicts and finding IDs | **historical**; re-derived against current source |
| Any fixed-seed dispatcher or sale result | **not present** — no **runtime-probed** evidence |

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
