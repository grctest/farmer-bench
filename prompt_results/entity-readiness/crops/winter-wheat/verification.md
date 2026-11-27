# Verification — winter wheat

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Not functional** | source-verified impossibility: year_offset=1 harvest is outside the 365-day horizon; 730-day path present but not probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | a 365-day run cannot reach the year_offset=1 harvest; a 730-day path exists but was not probed |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct catalog row, vernalization and year_offset flags live |
| Reachable | Pass | autumn planting and standard work-order gates |
| Executed | Partial | stand advances across years, but harvest-window gate ignores year_offset for wheat |
| Effective | Fail | 365-day run cannot harvest the crop (CR-02) |
| Observable + recoverable | Pass | requiresMultiYear and season --days 730 disclosed |
| Settled + durable | Partial | year-one costs persist; year-two revenue unreachable in default horizon |
| Repeatable + economical | Not functional | no 365-day terminal grain sale; economics not measured |

## Symbols opened and callers searched

Opened: `catalog/data/crops/winter_wheat.json` (all), `calibrated-finance.ts:128-210`, `phenology.ts:911-1014`, `agronomy.ts:695-725,890-914`, `clock.ts:80-131`, `observability.ts:884-928,1687-1701`, `registry-work-order-harvest.ts:165-194,420-449`, `crop-completion.ts:2381-2538`, plus the shared crop set.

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
