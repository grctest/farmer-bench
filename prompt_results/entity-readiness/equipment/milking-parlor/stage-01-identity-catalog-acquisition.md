# Stage 1 - Identity, catalog and acquisition

## Stage question

Is `milking_parlor` a specialist T1 `construct` asset loaded once with 9,000,000 c new, 4,500,000 c used, 200,000 c lease and a 28-day lead; does a used purchase arrive at condition 58 / 2,000 h; do buy/lease debit cash once and activate after the lead; and can a lease mint a permanent free asset or duplicate the entry?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog 9M/4.5M/200k, 28-day lead, 6 stalls | `src/farmbench/catalog/data/equipment.json` (`milking_parlor`) | source-verified | Confirmed |
| Parses once | `src/farmbench/catalog/equipment.ts:191` | source-verified | Confirmed |
| Used condition 58 / 2,000 h | `src/farmbench/engine/machinery.ts:639`; `tools/registry/machinery.ts:1154-1155` | source-verified | Confirmed |
| Stall count stamped on the machine | `src/farmbench/tools/registry/machinery.ts:1183` (`parlorStalls: equipment.stalls`) | source-verified | Confirmed |
| Tier qualification | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified | Confirmed |
| Lease has no equity | `src/farmbench/engine/machinery.ts:565-580` (leased returns 0) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `buy_machine`, `lease_machine`, `get_machinery_status`.
2. **Schema** - `equipmentId`, `used`, options/financing.
3. **Handler** - buy (`machinery.ts:824`), lease (`:1657`).
4. **Engine mutation** - `buyMachine`.
5. **Scheduler/Night** - delivery gate.
6. **Observation** - status exposes `parlorStalls`, `parlorSessionCows`.
7. **Ledger/NAV** - cash debit; lease zero equity.
8. **Invariants** - unique machine ids.

## Source-verified specifics and gaps

- Prices, lead and stalls match the prompt.
- A lease cannot mint a free permanent asset; the expiry pass repossesses it and `parlorLeaseExpired` blocks milking first.
- No gap found.
