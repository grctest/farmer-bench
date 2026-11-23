# Stage 5 — Sale call

The direct sale call is well wired: `sell_machine` is registered once, reachable through the dispatcher in morning/afternoon/evening, dry-run-capable, and the engine-derived quote is authoritative. Caller-supplied prices cannot override it — the fallback schema has no price key and the handler ignores any price-like argument. This is a verified-working mechanic, although the quote it enforces is the double-scaled one from F-01.

## What works

- Exactly one registration: `name: 'sell_machine'`, `domain: 'machinery'`, `action: 'sell'`, `phase: 'M/A/E'`, order 45 (`tools/registry/machinery.ts:476-480`); no duplicate in `src/`. The surrounding `machineryToolEntries` is spread into the canonical registry, and `machinery` is in `DRY_RUN_DOMAINS` (`tools/registry.ts:191-202`). [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]
- The handler only reads `machineId` (`tools/registry/machinery.ts:483-488`) and returns `UNKNOWN_MACHINE` for a bad id. Gross is computed from state alone (`:499-501`), netted by `auctionSettlement` (`:504-505`, `engine/machinery.ts:1008-1027`) which applies the 3% `AUCTION_COMMISSION_RATE` and flat transport.
- Caller-price rejection is proven two ways: the fallback schema for `sell_machine` in `tools/input-schema-fallbacks.json` contains no `priceCents`/`proceedsCents` key (only `machineId` etc., see `input-schema-fallbacks.ts:251-309` for the common key merge), and the committed dispatcher test passes `proceedsCents: 900_000_000` and still expects the engine figure 2,022,000 (`tests/unit/runner/tool-dispatcher-continued.test.ts:488-500`). My seed-1 probe passed `priceCents: 999999999` and got engine proceeds 316,958. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- Probe settlement: seed 1 `sell_machine` returned `OK` with `{proceedsCents: 316958, grossCents: 342225, commissionCents: 10267, transportCents: 15000}`, and the machine was removed from `state.machinery.machines`. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- The enforced quote is the double-condition/hardcoded-0.75 figure (`tools/registry/machinery.ts:499-501`) rather than `resaleValueAtCondition`/`fullConditionValueCents` (F-01), so "engine-derived" is authoritative but economically wrong.
- The result `data` (`:570-576`) omits `bookValueCents`, `gainCents` and `lossCents` (the auction tool does include them, `machinery-auction.ts:273-275`), so the agent cannot reconcile the sale from the response alone. [[lat.md/agent-readiness]]
- No explicit `PRICE_REJECTED` notice: a caller that supplies a price gets silence, not a reason. A confused provider may keep retrying with prices.

## How to fix

- Replace the inline gross formula with the shared condition helper (F-01 fix) and keep the engine-authoritative behaviour.
- Add `bookValueCents`, `gainCents`, `lossCents`, `quoteBasisCents` and `priceIgnored` to the `sell_machine` result data (mirroring `settle_machine_auction`), so the response is self-reconciling.
- Optionally emit a `caller_price_ignored` notice when a price-like key is present, pointing at the documented engine-quote rule.

## Evidence

Source-verified: `tools/registry/machinery.ts:476-501,504-576`; `engine/machinery.ts:1008-1027`; `tools/registry.ts:191-202`; `tools/input-schema-fallbacks.json`/`input-schema-fallbacks.ts:251-309`; `tests/unit/runner/tool-dispatcher-continued.test.ts:488-505`; `tools/registry/machinery-auction.ts:263-276`. Seed-1 probe numbers above; EIO caveat in folder README.
