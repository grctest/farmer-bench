# Stage 12: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only audit). Technical support is
source-verified; economic viability is not established.

Declared replay identity (not executed): seed
`farmer-bench-audit-baler-hay-equipment`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Purchase/diesel/maintenance/repair/lay-up post once | `src/farmbench/tools/registry/machinery.ts:1267-1285`; `machinery-system.ts:2746-2800`; `machinery-repair.ts:416`; `machinery-system.ts:2530-2545` | Balanced per event | source-verified |
| Bale quality and spoilage/combustion losses priced | `forage.ts:953-956, 731-800` | Yes | source-verified |
| Contractor fees priced | `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`; `bookContractor` | Yes | source-verified |
| Ending NAV reconciles | `scoreFarmRun` `src/farmbench/engine/scoring.ts:1320`; machinery `814-817`; inventory `808-813` | From persisted state | source-verified |
| Second-year persistence of condition/bale quality/storage | persisted `MachineState`, forage lots and storage | Fields persist; no second year executed | source-verifiable, not proven |
| Invariants/ledger/tick guards | `assertStateInvariants` `src/farmbench/engine/state/invariants.ts`; `postLedgerEntry` `src/farmbench/engine/ledger.ts`; `runTick` `src/farmbench/engine/tick.ts` | Contracts intact; not driven | source-verified |
| Entity profitability | none | Not provable from one seed or a reference hay margin | not established |

## Technical vs economic

- Technical: supported end to end with the gaps in stages 4, 5, 6 and 8.
- Economic: bale value depends on moisture at baling, rain, storage and
  combustion risk, while the baler costs 3.5M¢ plus fuel and wear; the
  contractor path is a real alternative. Whether owning profits in a fixed-seed
  season needs the declared run; it was not executed.
