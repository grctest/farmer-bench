# Subscription-timeliness farmer — readiness audit index

Scope: one narrow systems lens — **do paid information subscriptions buy real reading fidelity and timeliness, and does either reach a decision or settlement?** The audit runs fixed `--seed 1` dispatcher probes through the public tool surface, subscribes, pays the fee, and compares the delivered advice/scouting reading and its metadata before and after purchase. It does not audit broad farm profitability, owned sensors (except where a subscription changes their reading), consultations, or the farmer's home life / succession.

## Probe setup

All results below were observed by actually running the repository through Bun 1.4.4 with `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-04`. No live model provider was invoked. The persona probe is [`probes/probe-seed1.ts`](probes/probe-seed1.ts); its full output is in [`evidence/probe-seed1.json`](evidence/probe-seed1.json) and [`evidence/probe-seed1.raw.txt`](evidence/probe-seed1.raw.txt). A parallel agent temporarily left `src/farmbench/engine/soil-grading.ts` with an unbalanced brace; the final persona run was executed against a byte-identical mirror in `/tmp/opencode/fb-mirror` with only that transient syntax break repaired (no logic changed). The public CLI probes ran against the live tree.

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, `stateHash e4f7b0d0…` |
| Public no-op year | `bun run farmbench run --seed 1` | `seed 1`, `steps 1460`, `navCents 21175513`, `finalHash dbf0ca3e…` |
| Persona tool exposure | `createRun seed 1 → listTools / providerVisibleTools / exportToolSchemas` | 403 tools, 403 provider-visible, 403 schemas, **0 duplicates**; all six info tools present |
| Persona arg schemas | `exportToolSchemas()` arg keys | `subscribe` exposes `subscriptionId`; `get_advice` exposes `source`/`topic`; `scout_field_visit` exposes `focus`/`fieldId` (each via a 330+ key fallback) |
| Persona orientation | `buildObservation(createRun('1').state)` | 30 keys; **no** subscription field, **no** `subscribe` mention; 8 opportunities, none for info tools |
| Persona fidelity/delivery | `get_advice crop_consultant` before/after `subscribe agronomy_service` | value `519.4 → 517.57`, error `59.4 → 57.57`, fidelity `1 → 0.65`, lag `1 → 0`, visit cost `15000 → 0` |
| Persona subscription settlement | `subscribe agronomy_service` | `code OK`, cash `10,000,000 → 9,958,000` (Δ **−42,000** cents) |
| Persona lag scoping | `subscribe weather_premium` then `get_advice market_analyst` | market-analyst lag `1 → 0` although **not covered**; visit cost still `50000`, fidelity still `1` |
| Persona fidelity scoping | `subscribe advisory_desk` then `get_advice herd_veterinarian` | fidelity `1 → 0.55`, error `24.83 → 21.93` although **not covered**; visit cost still `25000` |
| Persona decision effect | fields/work orders serialized before vs after `get_advice` | both **unchanged**; only `adviceVisits` increments to 1 |
| Persona scouting | `scout_field_visit nutrient` before/after agronomy sub | multiplier `1 → 0.65`, precision `0.45 → 0.643`, nitrate `33.315 → 33.905`; stored field pressure `0.2825` never reaches a decision |
| Persona 365-day year | 1460 dispatcher phase calls (1095 `end_phase` + 365 `end_day`, reflection-aware) | `yearIndex 1, day 1, ticks 1460`, 8 advice reads, subscription still active, `adviceVisits 8`, cash `8,198,845` cents |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about subscriptions and the enabling `subscribe` tool before acting.
2. [Tool exposure](02-tool-exposure.md) — registration, routing, schema fallbacks and seed-1 callability of `subscribe`.
3. [Fidelity effect](03-fidelity-effect.md) — whether `subscriptionNoiseMultiplier` and kin tighten real readings.
4. [Timeliness](04-timeliness.md) — whether `advisedLagDays` and `advisedVisitCostCents` are real, paid-for reductions.
5. [Reading delivery](05-reading-delivery.md) — whether the subscribed reading changes value or only metadata.
6. [Cost settlement](06-cost-settlement.md) — subscription fee and visit cost as real cash debits.
7. [Decision effect](07-decision-effect.md) — whether the fresher/tighter read changes a work order or settled outcome.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — the tighter/fresher reading never reaches a work order or settled outcome; the purchase is observable but decision-cosmetic (F2).
2. **High** — `advisedLagDays` takes the max lag reduction across *all* active subscriptions, so a weather subscription silently makes uncovered market advice "fresher" (F1).
3. **Medium** — `adviceSubscriptionMultiplier`'s default branch grants advisory-subscription fidelity to sources no advisory subscription covers, e.g. the veterinarian (F3).

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md` (per the prompt's section 1). Primary anchors: `lat.md/information-programs.md#Sensors and subscriptions` (lines 13–17: noise, lag, visit cost, catalog, `adviceSubscriptionMultiplier`, `scoutingSubscriptionMultiplier`), `lat.md/precision-agronomy.md#Scouting` (lines 7–11), `lat.md/tools.md#Observations` / `#Tool registry`, `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35), `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/finance.md#Ledger`, `lat.md/simulation.md#Phase clock` (lines 7–11), `lat.md/core-primitives.md#Calendar` (365 days × 4 phases), `lat.md/providers.md#Fidelity and perturbation` (fidelity changes what the model sees), `lat.md/design-decisions.md#Evidence over claims`, and `lat.md/agent-readiness.md` (advisory-only seams as a known finding class).
