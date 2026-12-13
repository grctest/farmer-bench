# Findings and fixes - 48 used-equipment-sale farmer

| id | Severity | Title |
|---|---|---|
| FB-48-01 | Medium | NAV machinery bucket and the as-of sale quote use different resale authorities |
| FB-48-02 | Low | `sell_machine` ignores caller price keys instead of rejecting them |
| FB-48-03 | Low | Observation book value differs from the book value used for posted gain/loss |

---

## FB-48-01 - Medium - NAV machinery bucket and the as-of sale quote use different resale authorities

- **Evidence class:** source-verified; already disclosed in `lat.md/scoring.md`.
- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` (814-817) reads `machine.resaleValueCents`; `src/farmbench/tools/registry/machinery.ts#sell_machine` (1512-1517) settles `machineSaleQuoteCents` -> `realisticResaleValueCents` (`src/farmbench/engine/machinery.ts:618-640,1975-1990`); opening fleet resale is the catalog anchor without hours/age/haircut (`src/farmbench/engine/scenario.ts:601-640`).
- **Why:** NAV credits the stored resale while the only cash outlet pays the hours/age-depreciated, 25%-haircut quote. Selling therefore always drops NAV by more than the cash received, and an agent cannot realize the machinery value it sees. `lat.md/scoring.md` records a 12,670,000c opening-fleet gap on seed `nav-probe`.
- **Exact fix:** use one authority - either initialize `resaleValueCents` through `withRecomputedResale` at scenario build (stamping the honest quote) or price the NAV machinery bucket with `machineSaleQuoteCents(machine, clock)` in `collectRawSums`. Add a test asserting `nav.machinery == sum(sell_machine gross quotes)` for a fresh run.
- **Positive regression scenario:** the machinery NAV bucket equals the sum of the as-of sale quotes and a sale is NAV-neutral except for commission/transport.
- **Negative regression scenario:** a machine whose stored resale already equals its quote keeps the same NAV.

---

## FB-48-02 - Low - `sell_machine` ignores caller price keys instead of rejecting them

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery.ts#sell_machine` (1485-1488, 1618-1620), `IGNORED_SELL_MACHINE_PRICE_KEYS` (637-652).
- **Why:** a supplied `priceCents` or `usedPriceCents` returns `OK` with only an `ignoredArgs` echo; an agent may believe its price influenced the 3%-commission settlement. The quote itself is engine-owned, so no cash risk.
- **Exact fix:** return a typed `INVALID_ARGUMENT` (or an `IGNORED_ARGUMENT` warning) when any ignored price key is present.
- **Positive regression scenario:** supplying `priceCents` yields the warning and the same engine proceeds.
- **Negative regression scenario:** no price key keeps the current payload.

---

## FB-48-03 - Low - Observation book value differs from the book value used for posted gain/loss

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts` (1445-1455) calls `machineBookValueCents(machine)`; `src/farmbench/tools/registry/machinery.ts` (1518-1520) calls `machineBookValueCents(machine, accountBalanceCents(state.ledger, 'equipment'))`; `machineBookValueCents` caps by the ledger balance when supplied (`src/farmbench/engine/machinery.ts:1996-2015`).
- **Why:** the pre-sale book value an agent plans against can be higher than the capped book value the sale posts, so the reported gain/loss can differ from the agent's expectation.
- **Exact fix:** pass the equipment ledger balance in observation (or expose one shared `machineSaleBookValueCents`).
- **Positive regression scenario:** observation book equals the sale's `bookValueCents` for the same machine and state.
- **Negative regression scenario:** machines with no equipment ledger balance keep the current figure.
