# Findings and fixes

Ranked. Source-verified in the current tree. No source modified.

## H-02 (High) — Declared reliability and no-show are caller-authored without a market ceiling

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/labor.ts:516-551` (`hire_worker` reliability/no-show parsing), `src/farmbench/engine/labour-management.ts:677-690` (`hiringCostCents`).
- **Why:** when a market candidate is not selected, `reliabilityScore` defaults to 0.85 but any value in [0.6, 0.98] is accepted, and `noShowProb` is accepted in [0, 0.4] independently of reliability. Higher reliability lowers the hiring-cost upcharge, and no-show can be declared 0. Unlike skill (`labor.ts:401-422`), neither is capped by the seeded market, so an agent can synthesize a perfect, cheap hand. `seasonPhase` (also caller-supplied) additionally drives surge pricing (`:359-361`, `:573`).
- **Exact fix:** derive reliability and no-show from `hireMarketCandidate` whenever no `index` is given (or cap by the week's market maximum, as skill is), and derive surge phase from the clock, echoing a caller phase as `ignoredArgs`.
- **Positive regression:** hiring without an index yields the selected candidate's reliability and no-show; hiring at peak pays the surge multiplier.
- **Negative regression:** a caller passing `reliabilityScore: 0.98` during a crunch gets `ignoredArgs.reliabilityScore` and the market-capped value.

## H-A (High) — Night emergency resolver settles no cost or loss

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/labor-system.ts:431-484` (`resolvePersistedNightEmergencies`) vs `src/farmbench/engine/labour-management.ts:273-340` (`resolveNightEmergency`).
- **Why:** the Night caller passes only `kind`, `onCallHead`, `bondCents`; it writes `bondCents: outcome.bondAfterCents` and a notice but never posts the overtime ledger entry, never removes livestock/product, and never books the repair bill. The public tool does all of that (`labor.ts:1621-1748`). A covered Night emergency therefore consumes bond without a wage cost, and an uncovered one destroys nothing. The advertised Night labour system is not an implemented economic loop.
- **Exact fix:** have the Night resolver apply the same settlement as the tool: post `outcome.costCents` to labor/cash when covered; apply `stockLostHead`, `productLostUnits` and `repairBillCents` (with write-off ledger entries) when uncovered. Extract the shared settlement from the tool into one engine function both callers use.
- **Positive regression:** a burst pipe at Night with a funded reserve reduces cash by the overtime cost and emits one covered notice.
- **Negative regression:** an unfunded cooler failure at Night dumps one product unit and posts the loss once, and a second pass the same day posts nothing more.

## H-B (Medium) — `night_calving` has no Night trigger

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/labor-system.ts:436-449`; kinds at `src/farmbench/engine/labour-management.ts:186-190`.
- **Why:** the Night resolver only detects `burst_pipe` (active field burst) and `cooler_failure` (event window). `night_calving`, a published emergency kind with its own hours and stock-loss default, is reachable only through the public tool, so the reserve cannot actually respond to the calving emergency it advertises.
- **Exact fix:** add a calving trigger (pregnant herd due at Night) in the same resolver, using the existing kind and loss defaults.
- **Positive regression:** a due calving at Night with a funded reserve produces a covered notice and no stock loss.
- **Negative regression:** without reserve, the same night loses one head once with a write-off ledger entry.

## H-C (Medium) — Labour reserve bond is not escrowed

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/labor.ts:1530-1547` (`set_labour_reserve`), `src/farmbench/engine/labour-management.ts:204-226` (`setLabourReserve`).
- **Why:** funding the bond only checks `cash >= bondCents`; it posts no ledger entry and leaves cash untouched. The bond is therefore an unbacked promise: cash can be spent after funding, and the reserve still reports the full bond. It also breaks the "reserve-bond isolation" the prompt asks to verify, since the amount is neither isolated nor recoverable.
- **Exact fix:** on funding, post a transfer from `cash` to a dedicated `labour_reserve` account (or reduce `finance.cashCents` by the bond delta) and reverse on release; draw overtime from that account. Validate deltas, not the absolute bond, against cash.
- **Positive regression:** funding a 20,000c bond reduces spendable cash by 20,000c and shows it in the reserve account; a covered draw moves it back.
- **Negative regression:** funding more than cash returns `INSUFFICIENT_FUNDS` with no state change.
