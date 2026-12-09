# Findings and fixes

Ranked. Source-verified in the current tree. No source modified.

## H-02 (High) — Declared reliability and no-show are caller-authored without a market ceiling

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/labor.ts:516-551` (`hire_worker` reliability/no-show parsing), `src/farmbench/engine/labour-management.ts:677-690` (`hiringCostCents`).
- **Why:** when a market candidate is not selected, `reliabilityScore` defaults to 0.85 but any value in [0.6, 0.98] is accepted, and `noShowProb` is accepted in [0, 0.4] independently of reliability. Higher reliability lowers the hiring-cost upcharge, and no-show can be declared 0. Unlike skill (`labor.ts:401-422`), neither is capped by the seeded market, so an agent can synthesize a perfect, cheap hand. `seasonPhase` (also caller-supplied) additionally drives surge pricing (`:359-361`, `:573`).
- **Exact fix:** derive reliability and no-show from `hireMarketCandidate` whenever no `index` is given (or cap by the week's market maximum, as skill is), and derive surge phase from the clock, echoing a caller phase as `ignoredArgs`.
- **Positive regression:** hiring without an index yields the selected candidate's reliability and no-show; hiring at peak pays the surge multiplier.
- **Negative regression:** a caller passing `reliabilityScore: 0.98` during a crunch gets `ignoredArgs.reliabilityScore` and the market-capped value.
- **Re-verified:** the range checks and the caller override are unchanged at `labor.ts:516-551`; `hiringCostCents` still prices the reliability upcharge (`labour-management.ts:655-690`) (source-verified).
- **Correction (enhancement pass):** `seasonPhase` is already echoed in `ignoredArgs` when it differs from the clock-derived phase (`labor.ts:643-647`) even though it *was* used for pool depth and surge pricing (`labor.ts:359-378`, `:573`); `get_hire_market` does the same (`labor.ts:875-905`). The response currently claims to ignore an argument it honoured. The fix must actually stop pricing on the caller phase before echoing it as ignored, or drop the false `ignoredArgs` entry.
- **Improved fix:** also cap `reliabilityScore`/`noShowProb` by the named candidate when `index` is supplied (see NEW-01's skill variant), and use one clock-derived phase for pool, surge and `onboardingDays` in both `hire_worker` and `get_hire_market` so a read and a hire of the same week always describe the same pool.
- **Regression note:** deriving the phase from the clock changes the priced surge for callers that currently pass `seasonPhase`; audit `get_hire_market` and any scripted runs that pass it before switching, so read and hire stay consistent.

## H-A (High) — Night emergency resolver settles no cost or loss

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/labor-system.ts:431-484` (`resolvePersistedNightEmergencies`) vs `src/farmbench/engine/labour-management.ts:273-340` (`resolveNightEmergency`).
- **Why:** the Night caller passes only `kind`, `onCallHead`, `bondCents`; it writes `bondCents: outcome.bondAfterCents` and a notice but never posts the overtime ledger entry, never removes livestock/product, and never books the repair bill. The public tool does all of that (`labor.ts:1621-1748`). A covered Night emergency therefore consumes bond without a wage cost, and an uncovered one destroys nothing. The advertised Night labour system is not an implemented economic loop.
- **Exact fix:** have the Night resolver apply the same settlement as the tool: post `outcome.costCents` to labor/cash when covered; apply `stockLostHead`, `productLostUnits` and `repairBillCents` (with write-off ledger entries) when uncovered. Extract the shared settlement from the tool into one engine function both callers use.
- **Positive regression:** a burst pipe at Night with a funded reserve reduces cash by the overtime cost and emits one covered notice.
- **Negative regression:** an unfunded cooler failure at Night dumps one product unit and posts the loss once, and a second pass the same day posts nothing more.
- **Re-verified:** `resolvePersistedNightEmergencies` is live in `runNightDomainPasses` (`labor-system.ts:523`) and still writes only `bondCents` + a notice (`labor-system.ts:450-482`); the public tool posts the overtime ledger and applies losses (`labor.ts:1621-1748`) (source-verified). H-01's "no Night caller" premise is indeed resolved; H-A is the remaining defect.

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

## New findings (enhancement pass)

## NEW-01 (High) — Declared skill bypasses the market ceiling when a candidate index is supplied

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/labor.ts#laborToolEntries` (`hire_worker` invoke, skill resolution at lines 396-422 and the `ignoredArgs` echo at 652-655); market band at `src/farmbench/engine/labour-management.ts#hireMarketCandidate` (lines 750-753: peak 0.3-1.2, off-peak 0.5-1.7, hard-clamped to 2).
- **Why:** `marketSkillCeiling` is computed only when `marketCandidate === undefined && declaredSkillRaw !== undefined` (`labor.ts:401-415`). When the caller passes both `index` and `skill`, `marketCandidate` is defined and the ceiling is `undefined`, so the `skill` branch at `:417-422` returns the caller's `requestedSkill` unchanged (validated only against the global [0.3, 2] band at `:423-429`). An agent can therefore name a pool slot and declare skill 2.0 - above the best off-peak (1.7) and far above the crunch (1.2) pool - while paying the same role wage band and the same $50 hiring cost. The tool description ("draw a seeded market candidate with index and no explicit skill", `labor.ts:318`) shows the combination was not intended to be authoritative.
- **Exact fix:** when `marketCandidate !== undefined`, ignore any declared skill (echo it in `ignoredArgs`) and use `marketCandidate.skill`; or at minimum clamp to the market ceiling in that branch too. Apply the same rule to `reliabilityScore`/`noShowProb` so index-based hires always bind the selected candidate.
- **Positive regression:** `hire_worker {index: 0, skill: 2.0}` stores `hireMarketCandidate(seed, phase, week, 0).skill` and returns `ignoredArgs.skill = 2.0`.
- **Negative regression:** `hire_worker {index: 0}` without skill still stores the candidate's skill, and `hire_worker {skill: 1.1}` without index still hires at min(1.1, weekly market max).

## Enhancement pass summary

- H-02: corrected (still High) - the reliability/no-show defect is confirmed, but the report overstates the skill cap and the false `seasonPhase` `ignoredArgs` echo was missing; the index-present skill gap is split out as NEW-01.
- H-A: confirmed (still High) - Night resolver at `labor-system.ts:523` settles no cost or loss.
- H-B: confirmed (still Medium) - only `burst_pipe`/`cooler_failure` trigger at Night (`labor-system.ts:436-449`).
- H-C: confirmed (still Medium) - `set_labour_reserve` posts no ledger and does not reduce cash (`labor.ts:1504-1556`).
- Invalidated: none. H-01 remains resolved (Night caller exists).
- New: NEW-01 (index-based skill bypass, High).
- Counts: 3 confirmed / 1 corrected / 0 invalidated / 1 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.
- `FIX-HIRING-CEIL` - Candidate is authority for skill/reliability/no-show. Source: `tools/registry/labor.ts`. Test: `tests/unit/tools/enh-hiring-ceiling.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
