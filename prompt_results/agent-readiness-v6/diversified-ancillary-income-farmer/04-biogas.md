# 4. Biogas

## Header

- **Seed:** `1`, fixed-seed public-dispatcher probe executed (`probes/probe-18-biogas.ts`).
- **Ruleset:** `realism_v1`. **Opening:** canonical `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes:** `source-verified`; `source-derived arithmetic`; `runtime-probed` (seed `1`).

## Scope

`build_digester`, `settle_biogas_revenue`, and `apply_digestate`; verify herd-size gate, structure/NAV, annual revenue idempotency, nutrient return, and any live Night caller.

## Evidence matrix

| Gate | Tool / action | Schema & registration | Availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — build | `build_digester` (order 133, `markets`, `M/A/E`) | fallback schema | phase M/A/E | handler → `buildDigester(state, clock)` | none | writes `extendedSystems.diversified.digesters`, `structures` (`DIGESTER-<year>-<n>`), `ledger`, `finance.cashCents` | `digesterId`, `capitalCents`, `annualRevenueCents`, `navDeltaCents`, `decommissionLiabilityCents`, `decommissionLiabilityTotalCents` | `equipment`/`cash` + `losses`/`accounts_payable` once keyed | `buildDigester`; `DIGESTER_CAPITAL_CENTS`; `DIGESTER_ANNUAL_REVENUE_CENTS`; `DIGESTER_MIN_HEAD` | source-verified; runtime-probed |
| Reachable — herd gate | herd size | — | `herdHead ≥ 100` (`DIGESTER_MIN_HEAD`) else `SCALE_NOT_MET` with `requiredHead`, `currentHead`, `enablingTool: buy_livestock` | `buildDigester` | none | — | `SCALE_NOT_MET` | none | `buildDigester` | source-verified; runtime-probed (60 → `SCALE_NOT_MET`, 100 → `OK`) |
| Reachable — cash/power | capital | — | cash ≥ 2,000,000 c; `powerAvailable(state)` must hold | `buildDigester` | none | — | `INSUFFICIENT_FUNDS`, `POWER_UNAVAILABLE` | none | `buildDigester`; `powerAvailable` | source-verified |
| Effective — structure/NAV | capital and decommission | — | capital 2,000,000 c, 10% decommission | `buildDigester` | none | `assertDiversifiedState`; `assertStateInvariants` | `navDeltaCents: 0` (NAV-neutral: 2,000,000 c equipment vs 2,000,000 c cash, 200,000 c payable) | once keys `digester-capital:`, `decommission-booking:` | `buildDigester`; `DIVERSIFIED_DECOMMISSION_SHARE` | source-verified; runtime-probed |
| Exposed — revenue | `settle_biogas_revenue` (order 134, `markets`, `M/A/E`) | fallback schema | phase M/A/E | handler → `settleBiogasRevenue(state, clock)` | **no Night caller** (`settleEnergyAtYearEndNight` settles energy only) | sets `lastSettledYearIndex`; adds digestate inventory lot | `flatRevenue: true`, `annualRevenueCents`, `feedstockHead`, `digestateKg`, `digestateValueCents`, `digestateCostCents`, `revenueCents` | `cash`/`other_income` 1,000,000 c flat once keyed (`biogas-revenue:<digester>:<year>`); digestate handling cost debited | `settleBiogasRevenue`; `BIOGAS_REVENUE_IS_FLAT`; `DIGESTATE_KG_PER_HEAD_PER_SEASON` | source-verified; runtime-probed |
| Effective — due-day gate | none | — | **no `clock.day ≥ 365` guard** and no once-year day gate; callable any day and every day the once key is new | `settleBiogasRevenue` | none | `lastSettledYearIndex` / once key only | repeat → `ALREADY_SETTLED`; no `NOT_DUE` | payouts are per-year via once key, not day-gated | `settleBiogasRevenue` | source-verified; runtime-probed (day-1 and day-95 settlement both `OK`) → F18-04 |
| Exposed — digestate | `apply_digestate` (order 135, `markets`, `M/A/E`) | `fieldId` | phase M/A/E | handler → `applyDigestate(state, fieldId, clock)` | none | consumes digestate inventory; adds `soil` nitrogen, residue; sets `lastDigestateDay`/`lastDigestateYearIndex` | `digestateKg`, `nitrogenKgHa`, `consumedValueCents` | `fertilizer`/`inventory` for consumed value | `applyDigestate`; `applyNutrients` | source-verified; runtime-probed |
| Reachable — apply gates | digestate + field | — | needs a digester (`PRECONDITION_FAILED`, `enabling_tool: build_digester`), a non-energy field, a digestate lot (`NO_DIGESTATE_INPUT`, `enabling_tool: settle_biogas_revenue`), once per field per day (`ALREADY_APPLIED`) | `applyDigestate` | none | `lastDigestateDay` | codes as above | none | `applyDigestate` | source-verified; runtime-probed |
| Effective — nutrient return | 7.5% N per kg | — | `appliedKg = min(lot.quantity, field.acres)` (40 kg on 40 acres), `nitrogenKgHa = max(1, round(appliedKg × 0.075))` = 3 kg/ha, residue +25% | `applyDigestate` → `applyNutrients` | none | field soil N and residue | data | inventory at value 2 c/kg | `applyDigestate`; `applyNutrients` | source-verified; runtime-probed |
| Observable | `get_enterprise_status` | phase `*` | always | read-only | none | `digesterStatus` includes `herdHead`, `requiredHead`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `settlementDueDay`, `digestateLots` | — | — | `get_enterprise_status` | source-verified; runtime-probed |

## Complete trace

1. `build_digester` → checks herd ≥ 100 (`SCALE_NOT_MET`), power, cash (2,000,000 c), record cap; posts `equipment`/`cash` and 10% decommission (`accounts_payable`), adds `DIGESTER-<year>-<n>` structure (resale 60%) and digester record; NAV delta is 0.
2. `settle_biogas_revenue` → requires a digester; requires the year not yet settled (once key `biogas-revenue:<digester>:<year>`); pays the flat 1,000,000 c once; produces digestate = `head × 10` kg (1,000 kg for 100 head) valued at 2 c/kg with 1 c/kg handling cost; no `clock.day` gate and no Night caller.
3. `apply_digestate` → requires a digester (else `PRECONDITION_FAILED` → `build_digester`), non-energy field, a digestate lot (else `NO_DIGESTATE_INPUT` → `settle_biogas_revenue`), once per field per day (`ALREADY_APPLIED`); consumes `min(lot.quantity, field.acres)` kg, adds 7.5% nitrogen and 25% residue, posts `fertilizer`/`inventory`.
4. `get_enterprise_status` exposes `digesterStatus`, including the herd gate and digestate lots.
5. Retirement: `retire_enterprise target=digester` discharges the 200,000 c decommission and removes the structure; leftover digestate remains in inventory and cannot be applied or sold (F18-06).

## Probe evidence (seed `1`, `probes/probe-18-biogas.ts`)

- `BUILD_UNDER_HERD` (60 head) → `SCALE_NOT_MET` (`requiredHead 100`, `currentHead 60`, `enablingTool: buy_livestock`, `navDeltaCents: 0`).
- `BUILD_DIGESTER` (100 head, day 95) → `OK`: capital 2,000,000 c, annual revenue 1,000,000 c, `navDeltaCents: 0`, `decommissionLiabilityCents: 200000`, structure `DIGESTER-0-1`, cash −2,000,000 c, `accounts_payable` 200,000 c.
- `SETTLE_SAME_DAY` (day 95) → `OK`: `flatRevenue: true`, `revenueCents 1000000`, `digestateKg 1000`, `digestateValueCents 2000`, `digestateCostCents 1000`; digestate lot `DIGESTATE-DIGESTER-0-1-0` 1,000 kg / 2,000 c.
- `SETTLE_DAY1` → `OK` (day 1, confirms no due-day gate; F18-04).
- `SETTLE_AGAIN` → `ALREADY_SETTLED`.
- `APPLY_DIGESTATE` → `OK`: 40 kg applied, `nitrogenKgHa 3`, `consumedValueCents 80`, remaining 960 kg.
- `APPLY_AGAIN_SAME_DAY` → `ALREADY_APPLIED`.
- `RETIRE_DIGESTER_STRANDED` → retire `OK` (`realizedProceedsCents 1200000`, `decommissionCashPaidCents 200000`, `unpaidDecommissionCents 0`); the 1,000 kg digestate lot remains.
- `APPLY_AFTER_RETIRE` → `PRECONDITION_FAILED` (`enablingTool: build_digester`); `SELL_DIGESTATE_AFTER_RETIRE` → `VALIDATION_ERROR` (byproduct sale gate; F18-06).

## Stage result

- **Exposed:** yes — one registration each; phase M/A/E; provider-visible.
- **Reachable:** yes — herd 100 is reachable within the opening herd by buying live stock; 100-head probes succeeded.
- **Executed:** yes — handlers run synchronously; seed-1 probes reached `OK` and refusals.
- **Effective:** **partial** — flat revenue and digestate work, but `settle_biogas_revenue` has no due-day gate and no Night caller (F18-04); retirement strands digestate (F18-06).
- **Observable/recoverable:** yes — `digesterStatus`, refusal codes and `enabling_tool` fields.
- **Settled/durable:** yes — balanced once-keyed postings; digestate inventory is created and consumed.
- **Repeatable/economical:** neutral — 2,000,000 c capital returns 1,000,000 c/year flat plus a small digestate coproduct; payback is two years, so a single 365-day season is NAV-neutral.
- **Outcome:** structurally complete, **partial** due to F18-04/F18-06.

