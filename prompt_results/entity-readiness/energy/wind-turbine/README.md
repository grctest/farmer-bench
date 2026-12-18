# Wind turbine site (wind) - individual-entity readiness audit

Audit of one `wind` energy site in FarmBench: field conversion, annual wind-multiplier
generation, the 40% contracted floor and 8¢/kWh settlement, export share, decommission
liability, NAV, observation and repeatability.

## Audit context (fixed for every claim in this report)

| Knob | Value | Source |
|---|---|---|
| Seed | `1` (settings default `fixed` mode fallback) | `src/farmbench/settings.ts#resolveSeed` |
| Ruleset | `realism_v1` (the only ruleset) | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | `standard` canonical opening (`CANONICAL_OPENING_ID`) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR` × `PHASES_PER_DAY`) | `src/farmbench/core/calendar.ts` |
| Entity | one `wind` site on `F-001` (40 leased acres, 10,000,000¢ opening cash, 5,000,000¢ operating line) | `src/farmbench/engine/scenario.ts#buildStartingState` |

Runtime behavior was **not re-probed**: no dispatcher probe was authorized by the operator,
and no tests or check-chain commands were run. Every claim below is **source-verified**
unless it is explicitly labelled **committed-artifact** (a checked-in test or artifact that
was read, not executed) or **historical** (a prior report's statement, which cannot establish
current status). No claim in this report is **runtime-probed**.

Source-first method: all non-test Markdown under `lat.md/`, root `README.md` and
`CHANGELOG.md` were read first, then current source under `src/farmbench`, then committed
tests as dated evidence. Prior reports in this folder were consulted only after the current
findings were formed, and only to preserve finding IDs.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** All ten stage loops trace to live source:
  conversion creates a field seam, a structure and a decommission payable; annual wind
  settlement computes `capacityKw × performanceRatio × 8760 × windMultiplier` from
  state-derived weather; export credits a persisted meter that settles once; NAV prices the
  structure and the payable; the invariant hub validates the records. The gaps are in
  observability (no settlement deadline on the wall), ownership-time proration, whole-field
  blocking on a staged conversion, field-use conflicts, the export meter being off-NAV, and a
  lien gate that the retirement disposal path bypasses.
- **Economic result: not viable within one 365-day season at the standard opening.** One
  acre costs 1,400,000¢ and meters roughly 90,000–110,000¢/year at plausible season mean wind
  (multiplier ≈ 0.6–0.75), i.e. a payback near 13–16 years against the published 8.75-year
  advisory. The published 160,000¢/acre revenue is only reached when the wind multiplier is
  ≈ 1.09, above the 6 m/s reference. One seed (and one formula) does not establish entity
  profitability either way; this is source-derived arithmetic, not a run.

## Finding index

| ID | Severity | Title |
|---|---|---|
| [WI-LIEN-BYPASS](#wi-lien-bypass) | **High** | Energy retirement disposes of pledged collateral without the lien gate |
| [WI-EXPORT-NAV](#wi-export-nav) | **High** | Export meter is an off-NAV receivable with no deadline; half the metered revenue can vanish |
| [WI-SETTLE-TIMING](#wi-settle-timing) | Medium | Annual settlement is manual-only, single-window, unprorated and unalerted |
| [WI-STAGED-BLOCK](#wi-staged-block) | Medium | A staged conversion blocks the whole field |
| [WI-CONVERT-OCCUPIED](#wi-convert-occupied) | Medium | Conversion accepts fields occupied by other enterprises |
| [WI-WORKORDER-RACE](#wi-workorder-race) | Medium | A pending work order can complete after conversion and strand a crop stand on an energy field |
| [WI-CUBIC](#wi-cubic) | Medium | Linear mean-wind multiplier with no power curve; published economics exceed metered physics |
| [WI-NAV-CAPACITY](#wi-nav-capacity) | Low | NAV prices resale basis, not capacity factor; no prospective regime multiplier |
| [WI-PROVISIONAL-UNREGISTERED](#wi-provisional-unregistered) | Low | Wind energy economics/meter profiles are unregistered provisionals |
| [WI-INVARIANTS](#wi-invariants) | Low | `assertDiversifiedState` does not validate energy-site identity, dates or parity |
| [WI-REGIME-DRIFT](#wi-regime-drift) | Low | Two regime appliers disagree for heat wind |
| [WI-CLEARSKY-DUP](#wi-clearsky-dup) | Low | Clear-sky mean constant is duplicated across modules |
| [WI-WIND-FAILOPEN](#wi-wind-failopen) | Low | Missing weather fails open to the 6 m/s reference wind |
| [WI-RESULT-DATA](#wi-result-data) | Low | Settlement/status result data omits settled amounts and aggregates |
| [WI-ARG-DATA](#wi-arg-data) | Low | `acres` accepts negative/fractional values; cap and replay rejections carry no recovery data |
| [WI-EQUIPMENT-BOOK](#wi-equipment-book) | Low | Conversion capital is booked to `equipment` and never derecognized at retirement |
| [WI-PAYBACK-DEAD](#wi-payback-dead) | Low | Site-aware `energyPaybackYears` branch has no tool caller |

Full write-ups, exact fixes and positive/negative regression scenarios:
[findings-and-fixes.md](findings-and-fixes.md).

## Document index

| File | Stage (section 3 of the prompt) |
|---|---|
| [01-identity-economics.md](01-identity-economics.md) | 1. Identity and economics |
| [02-field-conversion-structure.md](02-field-conversion-structure.md) | 2. Field conversion and structure |
| [03-generation-physics.md](03-generation-physics.md) | 3. Generation physics |
| [04-weather-dependence.md](04-weather-dependence.md) | 4. Weather dependence |
| [05-contract-settlement.md](05-contract-settlement.md) | 5. Contract settlement |
| [06-export-meter-power.md](06-export-meter-power.md) | 6. Export meter and power |
| [07-nav-decommission-resale.md](07-nav-decommission-resale.md) | 7. NAV, decommission and resale |
| [08-observation-alerts.md](08-observation-alerts.md) | 8. Observation and alerts |
| [09-failure-recovery.md](09-failure-recovery.md) | 9. Failure modes and recovery |
| [10-profit-repeatability.md](10-profit-repeatability.md) | 10. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was verified, how, and the limits of this audit |

## Evidence-class legend

- **source-verified** - read in current source at the cited symbol; includes arithmetic
  derivable from published constants.
- **committed-artifact** - a checked-in test or artifact that was read, never executed. It is
  dated evidence that the behavior was verified at some commit, not proof of today's runtime.
- **runtime-probed** - a recorded dispatcher/engine execution. **None in this report.**
- **historical** - a statement carried from an earlier report; it cannot establish current
  status.

## Scope guardrails

The audit stays on the single `wind` site and its power/energy state. Fields, storms,
lenders and the grid are examined only where an energy action depends on them (structure
condition, lien state, outage, export meter). The opt-in power-continuity NAV bucket is
checked for single pricing: it is written by `applyPowerAvailabilityBucket` only when
`runConfig.enablePowerAvailabilityBucket` is set, priced once in
`environmentalQualityBreakdown`, and is not double-credited against the automation capital
bucket.
