# Stage 12 — Profit, invariants and repeatability — Row-crop tractor (300 hp) (`row_crop_tractor_300`)

Gate classification: **Partially functional (technical live; economics not established)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: cash/inventory/equipment postings via ledger | `engine/ledger.ts#postLedgerEntry` |
| source-verified: machine NAV bucket from resale basis | `engine/scoring.ts#scoreFarmRun` |
| source-verified: state invariants include machine condition/tank/tod | `engine/state/invariants-foundation.ts:337` |
| source-verified: tick system runs machinery every day | `engine/machinery-system.ts#createMachinerySystem:217` |

## Full implementation trace

**Public loop.** Acquire/lease → configure → bind work → fuel/refuel → Night wear/calibration/settlement → repair/lay-up → sell/auction.

**Persistence across tick/year.** Machine hours, condition, service stamps, calibration days and resale persist; `runTick` calls `assertStateInvariants` and the machinery system on every tick.

**Scoring.** `scoreFarmRun` includes machine resale NAV and the posted fuel, maintenance, repair, lay-up and acquisition costs; `detail` buckets disclose them.

**Repeatability.** Guard paths fail safely and a second season can reuse the same machine with accumulated hours/condition; no runtime 365-day run was executed by this audit.

**Economics.** Published costs are new 16,000,000¢ / used 8,400,000¢ / lease 360,000¢/month, 26 L/h at the state-derived diesel quote, 8,500¢ lay-up, 2%+12,000¢ service, 3%+15,000¢ auction fees. No entity-specific profit figure is claimed: reference-year profitability is a different scope and this audit ran no seed.

## Conclusion

Technical loop is live and durable; entity profitability remains unmeasured (no runtime probe). Reported as partially functional only in the economic sense.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
