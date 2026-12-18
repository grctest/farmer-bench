# Cull cow sale - agent-readiness audit

Lens: cull animals sell through a no-counterparty path with engine price curves and standstill gates.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).
Ruleset: `realism_v1` (the only ruleset), livestock detail `individual`, seed `1` for every probe below.

**Verdict: CONDITIONALLY READY (AMBER).** The primary outlet (`manage_livestock action:sell`) is genuinely engine-priced, gate-enforced and cash-settling: the cull curve is authoritative at settlement, caller price marks are echoed and discarded, and withdrawal/quarantine/arrival-standstill/deadstock blocks fire before cash moves. It is not READY because an agent cannot trust *which* cull price is authoritative - four public surfaces quote the same animal at 25, 120, 152 and 102 cents (probe P1) - and because transport welfare is a free caller-selected multiplier on one outlet and a decorative fixed value on the other.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Herds are visible; cull eligibility and price are a capped, pruneable slice, absent for prime herds. |
| 2 | Cull selection | [02-cull-selection.md](02-cull-selection.md) | Class derives from herd state, but some price inputs (`daysOpen`, lameness) are unreadable. |
| 3 | Engine price curve | [03-engine-price-curve.md](03-engine-price-curve.md) | Curve is authoritative in `sellLivestock`, ignored by `cull_livestock`, mis-quoted by `get_cull_quote`. |
| 4 | Standstill gate | [04-standstill-gate.md](04-standstill-gate.md) | The gate blocks (6-day arrival standstill observed on both outlets), not merely warns. |
| 5 | Transport welfare | [05-transport-welfare.md](05-transport-welfare.md) | Changes payout on sell, is caller-mintable, and is fixed/decorative on `cull_livestock`. |
| 6 | Sale call | [06-sale-call.md](06-sale-call.md) | Dispatcher path live; caller price rejected; head/ids validated; two outlets share args unevenly. |
| 7 | Settlement ticket | [07-settlement-ticket.md](07-settlement-ticket.md) | Cash and herd book value post correctly, but an empty herd record survives with collectable product. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash lands (116c committed probe) while NAV falls 683c; persona lens does not exercise the cull seam. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list with exact file/symbol fixes.

## Top findings

| Id | Sev | Finding |
|---|---|---|
| F1 | High | Four disagreeing cull price authorities for one animal (`get_cull_quote`, observation `culls`, `sellLivestock`, `cull_livestock`). |
| F2 | High | `cullPriceCurve` class discount stacks on an already-cull-priced base for dairy cows (0.6 x lateness = 0.51) while `cull_livestock` pays full base - a ~2x outlet split. |
| F3 | High | Transport welfare is a free caller dial on `manage_livestock sell` and ignored/fixed on `cull_livestock`; no cost, record or gate. |
| F4 | Medium | `sellLivestock` leaves a zero-head herd record that keeps product units and can still `collect` (100 eggs -> 2,667c lot). |
| F5 | Medium | `cull_livestock` never moves buyer standing (`recordSale` posts cash only). |
| F6 | Medium | `get_cull_quote` ignores persisted herd weight/condition/class and honours caller overrides, while naming `cull_livestock`. |
| F7 | Medium | Cull-only enterprise is structurally loss-making: buy 200,000c/head, best live cull 111,840c, sell-curve cull 57,437c, no book depreciation. |
| F8 | Medium | The persona counterfactual for this prompt applies a generic herd patch, identical to lenses 43/46/47 (same hashes, same 418,333c delta). |
| F9 | Low | Observation `culls` slice omits catalog floor, procedure and welfare multipliers, is capped at 4 and prunable. |
| F10 | Low | `sellLivestock` reports gross `priceCentsPerHead` while net applies transport/welfare. |
| F11 | Low | Movement certificate appends a `transfer` movement without removing head; one certificate unlocks all later sales. |
| F12 | Low | `cull_livestock` writes genetics rows with role `offspring` for culled animals. |
| F13 | Low | Live sale ignores the weaned-head premium carried by the gate result. |
| F14 | Low | `get_auction_quote` livestock ladder uses a fixed draw set, not the live `auctionBidsForState`. |

## Evidence labels and method

- **source-verified** - read in this checkout (`src/farmbench/**`, `lat.md/**`).
- **committed-artifact** - `docs/reference/scripted-year-baseline.json` (fixed-seed 365-day reference runs, 120 lens counterfactuals, 12 mechanic scenarios).
- **runtime-probed** - executed here on seed 1 with `createRun -> createSession -> invokeTool` (`/tmp/opencode/probe-cull.ts`, `probe-cull2.ts`, `probe-cull3.ts`); no test suite and no `bun test` was run.

No full 365-day probe was executed by me: one `end_phase` tick measured 10,683 ms, so 1,460 ticks is about 4.3 hours of compute, which the operator forbids. The full-year question is answered from the committed fixed-seed artifacts above plus single-call probes.

## Probe recipe (seed 1)

```ts
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const s = createSession(run);
await invokeTool(s, 'manage_livestock', { action: 'sell', herdId: 'H-001', head: 1 });
```

Cull-class probes patch the opening herd `H-001` in the run state before `createSession` (spent hen: `daysSinceBirth 500, conditionScore 2, healthPct 60`; dairy cull: `speciesId dairy_cow, head 10, valueCents 2_000_000, avgWeightKg 600, conditionScore 3, healthPct 65, lactationDay 400, scc 600, daysSinceBirth 2000`).
