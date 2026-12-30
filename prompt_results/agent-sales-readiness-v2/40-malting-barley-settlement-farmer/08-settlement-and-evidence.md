# Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What lands in the books

- `settle_specialty_contract` posts the payable amount as a `cash` debit and `crop_sales` credit through `postSpecialtySettlement` (`src/farmbench/tools/registry/markets-specialty.ts:1938-1953`) and updates `finance.cashCents`. There is no receivable: specialty settlement is a cash sale.
- Seed-1 probe `settle` (1,000 bu, two lots on the same contract):
  - in spec: cash **+600,000c**, NAV **+150,000c** (premium over the 450,000c book value);
  - out of spec: cash **+356,000c**, NAV **−94,000c** (12% grade haircut 54,000c + 40,000c feed discount).
- Probe `elevator`: malting lot cash **+600,000c** (`maltingApplied: true`); feed lot cash +335,000c (seeded inspection defect and sample-grade haircut reduced it).
- The premium is therefore real and reconciles to the ledger; the mechanism is not cosmetic.
- **Buyer standing:** no specialty settlement path calls `recordBuyerSale` or writes a buyer-standing key (`markets-specialty.ts` has no `buyerStanding`/`reputation` reference), so malting contract performance has no standing effect.
- **Receivables:** none are created by either malting path.

## The full 365-day season

A complete fixed-seed 365-day dispatcher run was **not** executed. Measured engine cost on the shipped state with the spatial grid disabled:

- `createRun` ≈ 0.6 s; 20 phase ticks ≈ 24 s; 40 phase ticks ≈ 61 s (≈ 1.2–1.5 s/tick).
- 1,460 ticks (365 days × 4 phases) ≈ 30–37 minutes.

Instead, the accounting loop was exercised on fixed-seed staged states:

- day 1: signed malting contract, five documents, passing identity, in-spec lot → 600,000c; out-of-spec lot → 356,000c;
- day 250: late-signed contract (deliveryYearIndex 1) still settled immediately for 600,000c;
- helper harvest chain: no N program → feed; 0 lb/ac N on 85 lb/ac soil → 10.05% malting; 80 lb/ac → 11.81% malting; 110 lb/ac top-dress → 13.92% feed.

## What the season would and would not show

- **Would show:** the contract premium is paid in cash and lifts NAV by 150,000c on a 1,000 bu lot; the feed fallback costs 244,000c versus the contract price.
- **Would not show:** a normal 365-day play cannot reach an in-spec malting lot from the shipped seed (92% germination) and on the default zoned farm cannot move protein with nitrogen; and the same premium is available without a contract at the elevator or with a sampled `malting_barley` identity.
- **Missing season evidence:** no full-year NAV/cash series and no buyer-standing series; the shortfall is recorded as a blocker rather than fabricated.

## Evidence

- Source: `src/farmbench/tools/registry/markets-specialty.ts#postSpecialtySettlement` (line 1886), `#settle_specialty_contract`; `src/farmbench/tools/registry/logistics.ts#settle_elevator` (lines 1950-2100).
- Probe (seed 1): `settle`, `elevator`, `lateSign`, `harvestChain` in [probes/malting-probe.ts](probes/malting-probe.ts); transcripts in [verification.md](verification.md).

## Status

- Evidence class: `source-verified` and `runtime-probed` (staged seed-1 states); full-season probe **not completed**
- Outcome: **the premium is real in cash and NAV, but the fixed-seed season evidence is incomplete and the spec gate is not the only way to receive it**.
