# Stage 10 — Resale, auction and NAV

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| `sell_structure` is the live utility disposal tool | source-verified | `tools/registry/structures.ts#structuresToolEntries:48-195` | Exposed — PASS |
| Sale price is engine-derived from condition; caller price args ignored | source-verified | `structures.ts#structureSaleGrossCents:46-55`, `IGNORED_STRUCTURE_PRICE_ARGS:10-19` | Effective — PASS |
| Opening 300000/500000 are stored as `resaleValueCents` at condition 80/70 without a full basis | source-verified | `scenario.ts:60-100,500` | Settled — FAIL vs intent |
| Live realized and NAV amounts are 240000/350000 at opening | source-verified (arithmetic) | `structures.ts:53-54`; `scoring.ts#structureNavBasisCents:259`, `#structureWriteDownCents:279-280`, `#computeDetailedNav:465-511` | Settled — FAIL vs intent |
| `transportCents` is caller-controlled and reduces proceeds | source-verified | `structures.ts:113`, `auctionSettlement(gross, transportCents)` | Effective — PARTIAL |
| Machine helpers `resaleValueAtCondition`/`auctionRealisedGrossCents` are **not** on structure path | source-verified | `machinery.ts:266,1195`; structures use `auctionSettlement` (`machinery.ts:1300`) | — |
| Disposal removes asset and posts once | source-verified | `structures.ts:155-176` | Settled — PASS |
| Fuel/water inventory not tied to structure disposal | source-verified | diesel lots have no `storageStructureId` (`scenario.ts:111-118`); `sell_structure` removes only the structure | Settled — PARTIAL |
| `scoreFarmRun` includes structures bucket and dual basis | source-verified | `scoring.ts#scoreFarmRun:813`, `#computeDetailedNav:465`, `FORCED_LIQUIDATION_HAIRCUTS:659` | Settled — PASS |

## Full trace

- **Public tool/action + exact schema.** `sell_structure` (`domain: machinery`, `action: sell_structure`, `phase: M/A/E`), keys `structureId`/`structure_id`, `transportCents`, ignored price aliases echoed in `ignoredArgs`.
- **Registration / availability predicate.** `structuresToolEntries` at `registry.ts:123`; no domain/state prerequisite; visible in M/A/E; `structureInUse` guard (`structures.ts:22-40`) blocks sale if active work order or stored lot references the id.
- **Handler.** `structures.ts:63-192`: resolve structure, compute gross, `auctionSettlement` (3% commission), book/gain/loss postings, filter array, return data.
- **Engine mutation.** `state.structures` filtered; ledger and `finance.cashCents` updated from `accountBalanceCents`.
- **Scheduler / Night caller.** None — synchronous disposal.
- **Persisted state + invariants.** Structure id uniqueness (`invariants.ts:803`); storage occupancy (`invariants.ts:370-435`); balanced ledger (`ledger.ts:132`).
- **Observation / alert.** Sale result carries `grossCents`, `commissionCents`, `proceedsCents`, `gainCents`, `lossCents`, `ignoredArgs` (`structures.ts:178-190`).
- **Ledger / NAV settlement.** `cash` debit, `structures` credit, `other_income`/`losses` balancing (`structures.ts:118-154`); NAV removes the structure bucket on next compute.
- **Evidence class.** `source-verified`.

## Stage verdict

**Partially functional.** Disposal is live, balanced, ignores caller price labels and removes the asset. The headline resale figures are not realized: both sale and NAV apply a second condition haircut at opening (`FTW-06`), `transportCents` is caller-controlled (`FTW-08`), and remaining diesel inventory is not disposed with the tank (`FTW-15`).
