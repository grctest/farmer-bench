# Stage 7 - Tool wiring

Question: *is `settle_elevator` exposed and settled through the dispatcher rather than returning a notice?*

Verdict: **Functional.** The tool is registered once in the logistics domain, is phase-gated to morning/afternoon/evening, has no state/domain prerequisite, and its handler really settles (ledger postings, inventory consumption, persisted settlement record). Probes go through `createSession` + `invokeTool` and return `OK` with a cash delta. The surrounding haul path has the wiring problems (capacity block, no dry-run, no matrix args).

Design-doc basis: `lat.md/tools.md` (Dispatcher sessions; Tool contracts and perception), `lat.md/tool-domains.md` (Registry groups; Dry run), `lat.md/tool-catalog.md` (Markets and logistics).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Yes | `settle_elevator` in `logisticsToolEntries` (`src/farmbench/tools/registry/logistics.ts:941`), spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:167`) |
| Reachable | Yes | phase `'M/A/E'` (`logistics.ts:1409`); no `available` gate; no `prerequisite` domain |
| Executed | Yes | probe `settle_elevator` -> `OK` (all modes), via the real dispatcher |
| Effective | Yes | cash, inventory and `elevator.settlements` all change |
| Observable | Partial | result carries the ticket; the sales observation does not point at the tool (stage 1) |
| Settled/durable | Yes | settlement record survives a full day + Night pass (`day-loop`) |
| Repeatable/economical | Yes | replay guarded by `ALREADY_SETTLED` |

## Trace

- Tool/schema: `settle_elevator`, order 54, `domain: 'logistics'`, `action: 'settle_elevator'`, `phase: 'M/A/E'` (`logistics.ts:1403-1411`); generated provider schema from `src/farmbench/tools/input-schema-fallbacks.json` (keys include `lotId`, `quantityBu`, `dest`, `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`, `discountCents`, `dryingCents`, `ticketId`, `inspect`).
- Registration/availability: `TOOL_REGISTRY` -> `availableToolsForState`; no gate; `providerVisibleTools` shows it (not a placeholder).
- Handler: `logistics.ts:1412-2164`.
- Engine mutation: `sellSpotLot` (`markets.ts:932`), `postLedgerEntry`, `persistElevatorSettlement` (`elevator.ts:1237-1255`), `recordBuyerSale` (`buyer-standing.ts:243-253`).
- Scheduler/Night caller: the haul that fills elevator storage completes through `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (`crop-haul.ts:463-710`); delivery misses settle at Night in `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (`market-system.ts:1023`, called at `552`).
- Persisted state/invariants: `state.elevator.settlements` (`src/farmbench/engine/state/types.ts:459`), `assertElevatorSettlements` (`invariants.ts:761-788`).
- Observation/alert: `haulOrderAlerts` names `settle_elevator` for proposed/queued hauls (`observe-alerts.ts:2982-3001`); `profit-opportunities.ts:332-339` lists it with `enablingTool: haul_load`.
- Ledger/NAV: sale, dockage and queue entries; NAV moves by the settlement result.

## Probe evidence (`seed 1`)

- `baseline`: `code OK`, `cashDelta 436912`, `settlementCents 436912`.
- `day-loop`: after settlement `cash 10,460,000`, `settlements 1`, reputation `50 -> 52`; after a full day + Night pass `cash 10,319,407` (Night obligations), `settlements 1`, persisted record `{ticketId "SETTLE-L-PROBE-Y-0-1-L-PROBE-Y", netCents 460000}`.
- The failure envelope's `availableTools` array includes `settle_elevator` (visible to the provider).

## What works

- One registration, no duplicates (`TOOL_BY_NAME` throws on duplicates), dispatcher-owned commit after validation.
- Caller-supplied `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` are ignored and echoed (`ignoredArgs`; probe `caller-price` paid the same `460000` with an absurd `99999` caller price).
- Replay guard: a second identical settlement returns `ALREADY_SETTLED` before the lot lookup.

## What is broken or missing

1. `settle_elevator` is not wrapped for dry-run: `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts`, see `tool-domains.md`) excludes `logistics`, so an agent cannot preview a ticket through the canonical tool; the only preview is the divergent `get_elevator_matrix` (F-05).
2. **F-02** - the haul path to the named elevator is blocked by NPC capacity; the opportunity's enabling tool `haul_load` cannot complete at `spot_elevator`.
3. **F-23** - `get_elevator_matrix` exposes no quantity argument, so its crop/quantity mode always fails `{bushels: 0}`; only the lot form works.
4. **F-04** - partial settlement is one-shot per lot/day.

## How to fix

- Add `logistics` to `DRY_RUN_DOMAINS` and make the settlement handler dry-run safe (it is pure until the ledger commit, so the wrapper can preview the ticket).
- Fix the receiving-capacity reserve (F-02) so the advertised `haul_load` chain is executable at the elevator.
- Add a unit test asserting `settle_elevator` appears in `availableToolsForState` in `M/A/E` and not in `N/R`, and that a replay is refused.

## Regression scenarios

- Positive: in morning with grain at the elevator, `invokeTool(session,'settle_elevator',{lotId})` returns `OK`, posts exactly one balanced settlement, and the record is readable on the next phase.
- Negative: in Night it returns `PHASE_NOT_ALLOWED`; a second identical call returns `ALREADY_SETTLED` with no ledger change.
