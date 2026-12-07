# Stage 1 - Identity, catalog and acquisition

## Stage question

Is `tmr_mixer` a specialist T1 `construct` asset loaded once with 3,500,000 c new, 1,800,000 c used, 78,000 c lease and a 7-day lead; does a used purchase arrive at condition 58 / 2,000 h; do buy/lease debit cash once and activate after the lead; and does specialist gating admit a qualified agent?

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
| Catalog row 3.5M/1.8M/78k, 7-day lead, specialist T1 | `src/farmbench/catalog/data/equipment.json` (`tmr_mixer`) | source-verified | Confirmed |
| Catalog parses once | `src/farmbench/catalog/equipment.ts:191` (`parseEquipmentCatalog`) | source-verified | Confirmed |
| Used arrives at 58 / 2,000 h | `src/farmbench/engine/machinery.ts:639` (`USED_MACHINE_CONDITION`); `tools/registry/machinery.ts:1154-1155` | source-verified | Confirmed |
| Lead delays delivery | `machinery.ts#equipmentLeadTimeDays`, `#machineDelivered` | source-verified | Confirmed |
| Tier qualification | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified | Confirmed |
| Lease is a 12-month cash flow, not equity | `src/farmbench/tools/registry/machinery.ts:1657-1700`; `realisticResaleValueCents` returns 0 for leased | source-verified | Confirmed |

## Full trace

1. **Public tools** - `buy_machine`, `lease_machine`, `get_machinery_status`.
2. **Schema** - `equipmentId`, `used`, options/financing.
3. **Handler** - buy (`machinery.ts:824`), lease (`:1657`).
4. **Engine mutation** - `buyMachine` appends and records basis.
5. **Scheduler/Night** - delivery gate.
6. **Observation** - status fields.
7. **Ledger/NAV** - cash debit; leased kit has zero resale equity.
8. **Invariants** - machine ids unique.

## Source-verified specifics and gaps

- Prices and lead match the prompt exactly.
- A lease cannot mint a free permanent asset: `realisticResaleValueCents` returns 0 for leased machines, and the lease-return Night pass removes it at expiry.
- No gap found.
