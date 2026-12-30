# Stage 8 — Profit, invariants and repeatability

## Stage verdict

**Partially functional (source-verified; no fixed-seed 365-day run).** The technical chain is intact and durable: a scouting visit creates the seam, the damage path consumes seeded pressure, a purchased control reduces it, and the effect reaches harvest yield/grade with a balanced ledger posting. The **economic result is not viable** under the current calibration. Repeatability is structural only; a second-year and 365-day runtime replay was not executed.

## Evidence matrix

| Gate / field | Evidence |
|---|---|
| Exposed — economic settlement | `installWildlifeControl` posts `debit crop_protection` / `credit cash` (`wildlife.ts:807-825`); `crop_protection` is a published expense account (`ledger.ts:94`); `finance.cashCents` is derived with `accountBalanceCents(ledger, 'cash')`. `scout_wildlife` posts the same pair for its fee (`registry/wildlife.ts:90-112`). Evidence: `source-verified`. |
| NAV / accounting | Controls are expensed, not capitalized, so there is no double count or phantom asset. Cash is a NAV asset; the expense reduces NAV by the purchase price on the next NAV read. Harvest revenue is unchanged except through realized yield/grade. Evidence: `source-verified`. |
| Harvest settlement | `fieldPestQuality` → `advanceFieldCrop` → `seasonQualityIndex` → `biologicalYield` in `crop-completion-harvest.ts:1567-1575`; the same cumulative quality feeds grade/test weight. No caller label can restore quality. Evidence: `source-verified`. |
| Invariants | `assertStateInvariants` runs from `runTick` (`tick.ts:97`); `assertCropAnimalCareState` bounds wildlife controls to 4, observations to 12, validates control ids and days 1..365, observation value finiteness/0..1 bounds (`invariants-extra.ts:618-647`). Records persist across ticks because the agronomy system returns fields with `wildlife` preserved. Evidence: `source-verified`. |
| Repeatability — same seed | `wildlifePressure` is stateless and addressed by seed, day, yearIndex and fieldId; `controlEfficacy` uses absolute elapsed days; `freshWildlifeObservation` uses absolute day/year age; `installedYearIndex` survives year rollover. A replays of the same seed/day sequence therefore reproduces the same pressure and control status. Evidence: `source-verified` by construction; not runtime-derived. |
| Repeatability — second season | Pressure is keyed by `rngPhaseCoordinate(clock.yearIndex, …)`, so a new year draws a new seasonal pressure series while retaining the same peak/spread shape. Controls persist with their installed year/day; a 365-day fence survives the boundary until `elapsed > 365`. Observations older than 30 days prune on the next write. Evidence: `source-verified`; no second-season runtime probe. |
| Grounding | All money is integer cents; cost is `max(1, round(acres × centsPerAcre))`; no caller-supplied price; no double-settle path; the ledger entry is a single pair and the cash balance is recomputed from the ledger. Evidence: `source-verified`. |

## Fixed-scenario economic reconciliation

**Scenario:** default opening F-001, 40 acres, corn host, `realism_v1`, horizon 365 days. No runtime was executed; pressure values below are illustrative inputs to current source formulas.

### Published control costs (40 acres)

| Control | Per acre | Total 40 ac | Persistence | Fixed suppression |
|---|---:|---:|---:|---:|
| `repellent` | 900¢ | 36,000¢ | 30 d | 0.38 (habituates 0.009/d) |
| `deer_fence` | 5,200¢ | 208,000¢ | 365 d | 0.78 (no habituation) |

### What the payback guard reports vs. what the live damage path does

At a fresh observation of `deer = 0.50`, `wildlifeTreatmentDecision` reports:

| Guard figure (per acre) | Repellent | Deer fence |
|---|---:|---:|
| `preventableLossCentsPerAcre` = 100,000 × 0.18 × efficacy | 6,840 | 14,040 |
| `netBenefitCentsPerAcre` = preventable − cost | 5,940 | 8,840 |
| Whole-field 40 ac preventable | 273,600¢ | 561,600¢ |
| Whole-field 40 ac net | 237,600¢ | 353,600¢ |

**But** the live per-day path applies a daily multiplier of `1 − pressure × 0.045 × remaining`, and the corn season quality is `(mean daily multiplier)^0.15`. At the same constant `p = 0.50`:

- No control: daily multiplier `0.9775` → corn quality factor `0.99659` → **0.34% yield loss** (about 341¢/acre on 100,000¢/acre).
- With fence (`remaining = 0.22`): daily multiplier `0.99505` → quality `0.99926` → 0.074% loss (74¢/acre).
- **Actual avoided loss ≈ 267¢/acre**, against a 5,200¢/acre fence cost. The guard claims 14,040¢/acre. The same direction holds for repellent: the guard claims 6,840¢/acre preventable, while the live difference is roughly 130¢/acre at `p = 0.5` (about 267¢/acre even at `p = 1.0`).

Even at the absolute maximum `p = 1.0` on every day of the season:

- No control: `0.955^0.15 = 0.9931` → 0.69% loss (690¢/acre).
- With fence: `0.9901^0.15 = 0.9985` → 0.15% loss (150¢/acre).
- Avoided loss at most **540¢/acre**, far below the 5,200¢/acre fence cost.

Therefore **the economic viability of every deer control is negative** under the current live path, and the guard's positive net benefit is a calibration artifact (DEER-01). Generic reference profitability is not evidence of deer-control profitability.

### Technical support vs. economic result

| Dimension | Result |
|---|---|
| Technical support | **Partially functional** — loop exists end to end; hidden truth, grid channel and schema drift remain. |
| Economic result | **Not viable** as calibrated — control spend exceeds the live yield loss avoided; threshold/payback preview is overstated. |
| 365-day terminal run | **Not verifiable** — no runtime probe authorized; no claim of clean terminal state. |
| Second season | **Source-supported, runtime unverified** — year-indexed seeded draws and persisted installed dates support it. |

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — ledger, settlement and observation surfaces exist. |
| Reachable | Pass — all three tools and the harvest path are reachable. |
| Executed | Pass by source trace; snapshot/rollback not runtime-probed. |
| Effective | Partial — damage and costs post, but the magnitude is wrong (DEER-01). |
| Observable | Partial — hidden truth leak (DEER-02). |
| Settled / durable | Pass by source invariants and single ledger pair. |
| Repeatable / economical | Repeatability by construction; **economics fails**. |

## Findings tied to this stage

- **DEER-01** — High, economic reconciliation is negative under the live path while the guard reports positive.
- **DEER-02** — High, hidden truth leak in the status/observation path.
- **DEER-03** — Medium, grid channel inconsistency.
