# Stage 2 — Acquisition — chicken farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent buys `layer`/`broiler` birds and feed/bedding, respects housing caps, and verifies herd id and starter reserves.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `buy_livestock`, `order_input` | `tools/livestock/registry-livestock-sales.ts#buyLivestock`, `tools/registry/inputs.ts` | canonical species `layer`/`broiler` with accepted aliases | source-verified |
| Reachable | purchase | phase/domain gated; requires cash and housing | herd id returned; starter feed/water reserve granted by wave-1 remediation (`registry-livestock-sales.ts#buyLivestock`) | source-verified |
| Effective | purchase | real herd creation with reserves; no caller-forged age → mature default then | purchase price from catalog/live state, caller price ignored (`ignoredPurchaseArgs`, `:1844`) | source-verified |
| Housing cap | `HERD_CAPACITY_CAPS.broiler` | enforced at purchase and placement | 2,500-head cap; confined/range caps distinct | source-verified |
| Ledger | `postLedgerEntry` | cash debit on delivery/purchase | once-only, reconciled by `assertStateInvariants` | source-verified |

## Trace

- **Exposed / reachable:** canonical species and aliases admitted by the exported schema; no shadow registration found.
- **Executed / effective:** synchronous herd creation and reserve seeding; undelivered feed cannot be silently consumed.
- **Observable / recoverable:** returned `herdId`, reserve days and housing cap; rejections are specific codes.
- **Settled / durable:** purchase posts cash once; herd value enters NAV through `engine/scoring.ts#scoreFarmRun`.
- **Repeatable / economical:** repeat purchases respect cap and cash; economics unproven (CHK-01 covers the season-level result).

## What works
Wave-1 remediation fixed purchase age defaults and starter reserves; caller-controlled purchase arguments are ignored. Housing caps are enforced.

## What is broken or missing
No acquisition-stage finding. Broiler cap combined with the incubator cap creates the multi-batch friction recorded in CHK-02 (setup stage).

## How to fix
None for acquisition; see CHK-02 for the hatchery batch planning fix.
