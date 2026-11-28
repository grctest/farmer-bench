# Verification — market analyst

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one `get_advice` entry; schema admits source/sourceId/source_id/topic/signalRef/adviceReadId |
| Reachable | Pass | no hidden availability predicate; cash/hour/topic guards inside handler |
| Executed | Pass | validation, dedupe, ledger posting, Night delivery via finance-system.ts:146 |
| Effective | Partial | `price` signal moves `sell_spot`; all other topics advisory-only (MA-01) |
| Observable + recoverable | Pass | reads/pending/signal in observe; six registered rejection codes |
| Settled + durable | Pass | balanced ledger posting, cash from ledger, bounded advice state in invariants |
| Repeatable + economical | Not verifiable | mechanically repeatable; economics not measured (MA-04) |

## Symbols opened and callers searched

Opened: info-network.ts (542), info-advice.ts (632), market-advice.ts (486), info-subscriptions.ts (280), finance-system.ts, tick.ts, sell-spot:130-179,520-575, tool-codes.ts, observe/observe-views/observe-alerts, invariants-extra.ts:1191

Callers searched: advanceAdviceNight, adviceSalePriceMultiplier, adviceSaleDecision, signalRef, get_advice, adviceRequestKey, chargeAdviceHours, adjustReputation (absent)

## Now-fixed items

- No idempotency / no Night delivery / no persisted signal — fixed (adviceRequestKeys, advanceAdviceNight, deliveredSignals).
- Missing sourceId alias — fixed (stringArgAny + input-schema-fallbacks).
- Unregistered result codes — fixed (tool-codes.ts registry).

## What was NOT verified

No fixed-seed dispatcher probe (not authorized); runtime is **not re-probed** and no tool-call success is claimed. No `bun test`, full check chain, or live model provider was run. No source, test, catalog, config, `lat.md/`, prompt, golden/reference artifact, or folder outside the eight assigned was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Published profiles, handler mutations, settlement and observation wiring | **source-verified** |
| 365-day/1,460-tick horizon, standard ruleset and seed results | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity |
| Prior audit verdicts and finding IDs | **historical**; re-derived against current source |
| Any fixed-seed dispatcher or sale result | **not present** — no **runtime-probed** evidence |

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
