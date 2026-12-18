# Stage 9 — Profit, invariants and repeatability

**Verdict: Not verifiable.** Mass-balance and cap invariants are source-verified and re-run every tick, and windrow age/ids and the mass ledger are year-boundary-safe by construction. No fixed-seed 365-day run was executed (not authorized), so terminal-state reachability, second-season repeatability and entity economics cannot be claimed. All evidence `source-verified` (static); no `runtime-probed` claim.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Mass ledger reconciles facilities vs fills/draws | `manure-storage.ts#withMassDelta:234-249`; `state/manure-invariants.ts#assertManureStorageMassConservation:322-375` | source-verified |
| Caps enforced from imported constants (prior F-04 resolved) | `manure-invariants.ts:7-11,357-363`; `invariants-extra.ts:71-73,1398-1401` | source-verified |
| Per-tick invariant enforcement | `tick.ts#runTick:109-118` | source-verified |
| Year-boundary-safe age/id/expiry | `manure-storage.ts:646-649,887-896,910`; `soil-amendments.ts:305-318` | source-verified |
| Facilities priced in NAV; windrows absent | `scoring-nav-helpers.ts#manureFacilityNavValueCents:46-58`; `scoring.ts:789,995` | source-verified (CW-05) |
| Cost bands exist | `manure-storage.ts:110,318-324,725`; `soil-amendments.ts:32` | source-verified |
| No 365-day run / no economics conclusion | audit method + limits | source-verified |

## Complete trace

- **Public tool/action + exact schema:** whole-season loop uses `manage_manure` (register/status/haul/sell/pile/turn/apply) plus `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status`, `file_report`, `end_day`, as needed. Schemas in stages 1–3 and 8.
- **Registration and availability predicate:** `manage_manure` always visible in M/A/E; state-derived mutations require the relevant facility/windrow/field/cash. No hidden state needed beyond the persisted seams.
- **Handler:** engine functions described in stages 2–5 and 8; owner-hour gates at the tool layer for `pile`/`turn` (`manure-storage.ts tool:76-117`).
- **Engine mutation:** facility registration cost 1.2 / 0.8 / 0.4 c/kg capacity (`manure-storage.ts:318-324`); haul freight via `freightCostCents` with provisional 1.2 c/kg sale price (`:725,747-859`); windrow labour 1.5 h/turn + 2 h cure at `COMPOST_LABOUR_CENTS_PER_HOUR = loadedWageCentsPerHour()` (`:106-110`, posted at cure, CW-01); finished share 0.55 with the remainder as documented shrink (`:921-922`); amendment charge 4,200 c/acre from the catalog (CW-06). Fine bands: pit 12,000 / lagoon 18,000 / stockpile 8,000 c overflow (`:89-93`). These are real cost bands, not a profitability result.
- **Scheduler/Night caller:** finance Night runs `structuresWearNight` (condition decay), `inspectionLotteryNight` (violation fines) and `advanceManureStorageNight` (fill/cure/overflow) in a fixed hash order (`finance-system.ts:159-193`). Waste Night fines accrue in `advanceWasteNightTick`.
- **Persisted state and invariants:** `manureStorage` seam persists facilities, windrows, hauls and massLedger; age is `yearIndex*365 + day` so a year 1 pile remains age-consistent in year 2; windrow ids use cumulative feedstock + active suffix to avoid reuse after application (`:887-896,910`). `assertStateInvariants` at every tick (`:322-375`, `tick.ts:109-118`); amendment `untilYearIndex` carries the authored 365-day span across rollover (`soil-amendments.ts:305-318`). Retained hauls are year-scoped, so the 24/year cap resets (`haulManure:733-740,778-781`).
- **Observation/alert:** `manage_manure status`, `get_mmp_status`, `get_waste_status`, `observation.manureReadiness` and the deadline notices provide the agent's recurring feedback loop (stage 7). No profitability readout exists for the windrow entity specifically.
- **Ledger/NAV settlement:** one posting per event with once-keys where repeatable (overflow marks, cure `curedOnYearIndex`, haul settled lot, amendment same-day idempotency, MMP penalty marker). `manureFacilityNavCents` is a signed audit bucket inside structures, neutral when absent (`scoring.ts:145,224-229,789,995`); windrow assets and accrued turn-labour liabilities are not carried (CW-05).
- **Exact source symbol:** `manure-storage.ts#withMassDelta`, `#advanceManureStorageNight`, `#buildCompostPile`, `#applyFinishedCompost`, `#manureFacilityRegistrationCostCents`; `state/manure-invariants.ts#assertManureStorageMassConservation`; `tick.ts#runTick`; `scoring-nav-helpers.ts#manureFacilityNavValueCents`.
- **Findings:** CW-01 (Med, labour economics), CW-05 (Low, NAV), CW-06 (Low, charge semantics). **Technical support** and **economic viability** are reported separately; neither generic reference profitability nor a single seed establishes entity profitability, and no runtime run was performed.
