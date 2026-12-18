# Gate 10 — Repeatable and economical

**Verdict: Partially functional (technical support); Not functional (economic result inside the
audited horizons).** The source model reaches a terminal state without an internal reset, and
guard paths fail with coded refusals rather than harness throws where verified. No multi-year run
was executed, so repeatability is source-derived only. The cherry enterprise cannot pay back or
monetize inside 365 or 730 days and cannot be established at shipped opening capital.

| Trace field | Current source |
|---|---|
| Public tool / action | Full perennial tool surface; `end_day`/`end_phase`; scenario/difficulty/observability settings. |
| Handler | `perennialBlockToolEntries`; `runner/dispatcher.ts#invokeTool` guard chain (`lat.md/tools.md`, committed-artifact). |
| Engine mutation | All engine functions cited in gates 1–9. |
| Scheduler / Night caller | `agronomy.ts` Night loop (injury/factor), `structuresWearNight` 30-day wear. |
| Persisted state | All block, field, structure, inventory, ledger, program and wellbeing seams. |
| Observation | `buildObservation`, status/tools, alerts. |
| Recovery | Paid care, sale, disposal, removal; lien release. |
| Buyer / disposal gate | Grade/lien/basis gates; helper-only frost-harvest gate. |
| Ledger / NAV | `scoreFarmRun` carries holding and forced-liquidation bases together (`scoring.ts` lines 1291–1299). |
| Evidence class | **source-verified** for the model; **historical** for opening-capital figures; no runtime probe. |

### Repeatability (source-derived)

- Seeds 2 and 3 change only `uniform(seed, 'agronomy.yield_noise', day, rngPhaseCoordinate(year,'night','perennial',fieldId), 0)` in `perennialBlockFactor` (lines 1506–1513). The 0.97–1.0 noise band cannot move a full-care first bearing year below 0.85 (range 0.889–0.917) nor a missed-prune year above it (0.756–0.779). **source-verified arithmetic**, not executed.
- The 730-day extension still reports `PERENNIAL_RUN_HORIZON_YEARS = 1` in status/block view (`Math.ceil(DAYS_PER_CROP_YEAR/365) = 1`, line 110), so horizon disclosure understates a 2-year attempt (finding F-11).
- All once-per-year/season guards use absolute `yearIndex`, so a 730-day run does not double-post care or harvest; structure wear continues on its 30-day cadence.
- Guard paths fail with coded refusals (`PRECONDITION_FAILED`, `NOT_BEARING`, `QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `INSTANT_SALE_ONLY`, `NO_SUCH_LOT`, `OWNER_HOURS_EXCEEDED`) rather than throwing; the dispatcher classifies true faults as `HARNESS_ERROR` (`lat.md/tools.md`).
- A blocked harvest at bearing (`STAND_FAILED`) cannot be represented — no stand-status field exists (finding F-09). Runtime terminal-state reachability was not probed.

### Economics (source-derived)

- First bearing year: `clock.yearIndex = establishedYearIndex + bearingAgeYears − 1 = establishedYearIndex + 4`. With `establishedYearIndex = 0`, that is day 1,461+, beyond 365 and 730 days. `harvestBlock` rejects earlier with `NOT_BEARING` (lines 980–987).
- `get_perennial_profiles` honestly publishes `noMonetizationPath: true` and `inHorizonSaleOutlet: null` for cherry; `get_perennial_status` publishes `paybackBeyondHorizon` and a warning (but not an explicit `noMonetizationPath`, finding F-16).
- No caller-supplied bearing age or yield override exists: `harvestBlock` reads only profile/block/clock/seed, and `record_block_yield` is advisory-only (`advisory:true`, excluded from the biennial mean and from the real harvest slot).
- Establishment at shipped capital: `perennialBlockValueCents = field.acres × 2,000,000 × costFactor`. A 40-ac field is 80,000,000¢ (73,600,000¢ `spur_pruned`) versus 10,000,000¢ cash + 5,000,000¢ operating line; smallest purchased parcel 35 ac = 70,000,000¢ minimum. An affordable path would require a `blockAcres` argument or a dedicated establishment credit (finding F-01).
- `CHANGELOG.md` line 185 records that the perennial bearing horizon remains a documented product decision rather than an implemented mechanic (**committed-artifact**).
- Technical support and economic viability are therefore reported separately: support is partially functional; the enterprise is not an economical in-horizon option.

### Positive / negative regression pair

- **Positive:** a source-derived 730-day run with timely care reaches a terminal state with no block reset, no duplicate ledger posting and a finite `scoreFarmRun` breakdown; a small-block establishment path (if implemented per F-01) would report `paybackBeyondHorizon:true` while preserving capital.
- **Negative:** `harvest_perennial_block` before age 5 returns `NOT_BEARING` with no lot at both 365 and 730 days; a 730-day status still reports `horizonYears:1`; `plant_field` with `cherry` is rejected as a non-catalog id; advisory `record_block_yield` cannot create a saleable lot or a real biennial entry.
