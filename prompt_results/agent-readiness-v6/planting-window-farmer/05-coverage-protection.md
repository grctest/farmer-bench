# Stage 5 — Coverage protection

**Stage verdict: Fully functional.** Insurance enrollment, acreage filing,
prevented-planting claims, coverage-void penalties, Night settlement and status
reads are all wired with state-derived amounts, one-shot markers and enabling
codes. **Evidence class: source-verified**; no runtime probe. No finding is
raised in this stage.

## Public surface and schema

| Tool / action | Symbol | Entry | Phase/domain |
|---|---|---|---|
| `enroll_insurance` (`enroll` / `cancel` / `renew`) | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, order 23 | single entry | `M/A/E` / `insurance` |
| `file_acreage_report` (`file_acreage_report`) | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, order 36.11 | single entry | `M/A/E` / `finance` |
| `claim_prevented_planting` (`claim_prevented_planting`) | `insurance.ts:686-...`, order 23.5 | single entry | `M/A/E` / `insurance` |
| `get_insurance_status` (`get_insurance`) | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 29 | single entry | `*` / `observe` |

`enroll_insurance` generation derives crop, coverage level, subsidy, APH, price
and premium from `RMA_CROP_PROFILES`/`INSURANCE_RATES`/history and echoes caller
`aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` in `ignoredArgs`
(`insurance.ts:294-407`). It enforces the sales-closing deadline (`:328-339`),
rejects duplicate policy ids, and `renew` stamps `coverageStartDay = currentDay`
so later coverage cannot attach to an earlier loss (`:239-293`); `cancel` refuses
once any current-year claim (including prevented planting) is filed and is
non-refundable (`:185-237`).

`file_acreage_report` requires the current crop year, a positive safe-integer
`filedAcres`, and day ≤ `FSA_ACREAGE_REPORT_DEADLINE_DAY`; re-filing the same
year/acres is `ALREADY_FILED` and preserves the earliest filing day
(`finance.ts:1931-2050`).

## claim_prevented_planting gates (source-verified)

| Gate | Code | Source lines |
|---|---|---|
| Real policy | `UNKNOWN_POLICY` | `insurance.ts:697-703` |
| Supported RMA crop | `UNSUPPORTED_CROP` | `:704-708` |
| Active eligible event this year | `UNLINKED_EVENT` (allowed list + force-majeure policy) | `:709-729` |
| Event began by final planting day | `DEADLINE_PASSED` | `:730-746` |
| Before Dec 10 cutoff | `DEADLINE_PASSED` | `:747-760` |
| Policy in force when event began | `PRECONDITION_FAILED` | `:761-777` |
| Positive whole acres | `VALIDATION_ERROR` | `:778-781` |
| Filed acreage for crop/year | `ACREAGE_REPORT_MISSING` | `:782-793` (`programs.ts#filedAcreageFor`) |
| No planted/harvested acres | `INVALID_ACRES` (`CROP_PLANTED`/`CROP_HARVESTED`) | `:794-823` |
| One-time claim + cumulative/policy acre caps | `ALREADY_FILED` / `INVALID_ACRES` | `:838-888` (`preventedPlantingClaimKey`) |
| Amount | Derived by `preventedPlantingCentsForCrop(acres, guarantee, crop)`; caller amount not honoured | `:824-830` |

`filedAcreageFor` (`programs.ts:1101`) parses the same key written by
`finance.ts#acreageReportKey` (`:2028,2049`), so filing and claim share one
authority (source-verified).

## Coverage void and final-planting fitness

- `finalPlantingCoverage(crop.id, plantingJanDay, effectData.finalPlantingOverride)`
  returns `void_uninsured` for post-deadline planting; `FINAL_PLANTING_VOID_FACTOR`
  (0.7) multiplies yield fitness in `crop-completion.ts:860-868`.
- The public planting tool derives coverage from published state and rejects
  caller `finalPlantingOverride` (`registry-work-order-planting.ts:1334-1345`);
  the residual settlement read is F28-05 (defense-in-depth only, no public route).

## Night settlement and ledger/NAV

| Symbol | Role | Evidence |
|---|---|---|
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:113` | Chains `settleDuePreventedPlanting(state, clock)` among its 14 sweeps | source-verified |
| `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` | Pays due items on exact due day/year; skips duplicate `preventedPlantingPaidKey` with `PREVENTED_PLANTING_DUPLICATE`; re-reads persisted acres and drops planted/harvested acres with `PREVENTED_PLANTING_ACRES_PLANTED`/`CLAIM_MISSING`; posts balanced `cash` debit / `other_income` credit and recomputes `finance.cashCents` | source-verified |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` | Bills only on `premiumDueDay` for the current coverage year, stamps `premiumBilledYearIndex`; ledger carries only farmer-paid share (`1 - subsidyPct`) | lat.md source map + code lines 43-50 |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | Day-365 only (`:187`); denies indemnity when `plantedAcres <= 0` (`:218-235`) or `insuredAcres > plantedAcres * 1.05` (fraud, `:241-300`); enforces `cropClaimReadiness` (`:359`) | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` | Ledger-derived cash/receivables feed NAV; `parsePersistedScore` reconciles profit | source-verified |

## Observation and recovery

`get_insurance_status` publishes crop policies with `holdActive`/`holdCleared`
(7-day adjuster hold), premium totals, decoded non-crop policies, active status
and recorded claim counts (`observe.ts:1192-1247`). Rejection codes above are
specific and non-destructive; enabling tools include `order_input`,
`advance_one_day`, `enroll_insurance`, and `file_acreage_report` surfaces.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — four single registrations, correct phases/domains | Registry symbols |
| Reachable | Pass — no hidden prerequisites beyond real policy/event/filing, all agent-creatable | Handler gates |
| Executed | Pass — Night sweeps and settlement actually run (`CANONICAL_SYSTEM_ORDER`, finance composer) | `lending-night.ts`, `insurance-night.ts` |
| Effective | Pass — state-derived indemnity, coverage void 0.7 fitness, fraud/acre guards | Symbols above |
| Observable/recoverable | Pass — `get_insurance_status`, specific codes, enabling tools | `observe.ts:1192` |
| Settled/durable | Pass — balanced ledger once, one-shot markers survive replay/next year | `settleDuePreventedPlanting`, invariants-insurance |
| Repeatable/economical | Pass — claim/acre markers block a second indemnity | `preventedPlantingClaimKey`, paid key |

## Material claims

- **source-verified**: all gates, amounts, Night callers and ledger postings above.
- **committed-artifact**: none specific to coverage profitability; reference-year seeds are unprofitable and are not persona evidence.
- **not re-probed**: no dispatcher call executed.
