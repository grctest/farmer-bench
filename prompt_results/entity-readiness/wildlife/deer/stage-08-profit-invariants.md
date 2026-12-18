# Stage 8 — Profit, invariants and repeatability (`deer`)

**Verdict: Not verifiable for economics (source-only); technical support pass.** No fixed-seed year was reconciled, no second season was replayed, and no runtime probe was authorized.

## Evidence matrix

| Gate | Evidence (exact source symbol) | Class | Verdict |
|---|---|---|---|
| Exposed | `installWildlifeControl` posts a balanced ledger entry; `scoring.ts#computeNav` (holding + forced-liquidation marks per root `README.md#Scoring`) reads cash/expenses | source-verified | pass |
| Reachable | Control purchase requires only field, cash and published payback; no hidden state (`registry/wildlife.ts:147-163`) | source-verified | pass |
| Executed | Damage avoided is the difference in `fieldPestQuality`/`wildlifeFieldFactor` with and without an active targeting control; that quality persists into stand `cumulativeQuality`/`biologicalYieldPerAcre` (`agronomy.ts:2033`, `phenology.ts:816-824`) | source-verified | pass (path) |
| Effective (economics) | Control cost vs damage avoided on the host crop: the payback figure uses `min(0.18, …)` while the realized factor uses `pressure × 0.045 × remaining` | source-verified mismatch; not measured | **not verifiable** — WLD-DEER-02 |
| Observable | `get_wildlife_status` publishes `netBenefitCents`, `preventableLossCents`, `economicPaybackAdvisoryOnly`; observation bases are `advisory-projection`/`settlementInput: false` | source-verified | pass with caveat |
| Settled | `ledger.ts#postLedgerEntry`/`#accountBalanceCents` posts `crop_protection`/`cash` once per install; `state/invariants-extra.ts:566-595` caps records; `tick.ts#runTick` runs summary invariants every tick and the full hub on Night-close/validate | source-verified | pass |
| Repeatable | `controlEfficacy` uses absolute-day elapsed (`(yearIndex − installedYearIndex)×365 + day − installedDay`); `freshWildlifeObservation` uses the same absolute-day age; `wildlifePressure` is addressed by `yearIndex`/day/field/seed | source-verified (static) | pass (static) / not re-probed (second season) |

## Complete trace

- **Public tool/action & schema:** `install_wildlife_control` (payback enforced by default, `advisoryOnly` boolean override), `scout_wildlife`, `get_wildlife_status`; no separate profit tool for deer — economics are read from status/observation data and the financial reports (`get_balance_sheet`, `get_cash_flow_statement` from `finance-tax.ts#financeTaxToolEntries` per `tool-catalog.md`).
- **Registration & availability predicate:** `registry.ts:155` single spread, duplicate throw, provider-visible, no opening-state gate; `field_work` dry-run wrapping.
- **Handler:** `installWildlifeControl` (`wildlife.ts:661-765`) is the only deer money mutation; `scout_wildlife` posts the scouting fee; neither creates a work order or receivable.
- **Engine mutation:** field seam (`WC-*`, `WS-*` ids) and stand quality/yield through the agronomy pass; no other inventory mutation. `deer_fence` (365 d) can survive into a second season only until absolute elapsed > 365; `repellent` (30 d) cannot.
- **Scheduler/Night caller:** `tick.ts#runTick` canonical order; `finance` and `scoring` systems see post-agronomy cash/NAV; wildlife has no dedicated Night system, so no double settlement of a control purchase.
- **Persisted state & invariants:** `field-state.ts#WildlifeFieldState`; `state/invariants-extra.ts:566-595`; `assertSummaryInvariants` every tick plus `assertStateInvariants` on the Night-close/validate cadence (`tick.ts:105-118`).
- **Observation/alert:** `get_wildlife_status` recommends controls from observed pressure; alerts name `install_wildlife_control`; the per-field observation is advisory-only (`settlementInput: false`).
- **Ledger/NAV settlement:** one balanced posting per install, `cashCents` recomputed from the ledger; NAV includes the reduced cash/expense and any harvested lot value. No runtime NAV reconciliation, no second-season replay, no duplicate posting evidence beyond static once-guard (duplicate active control check) — all marked **not re-probed**.

## Technical support vs economic viability

- **Technical support:** deer pressure is seeded, threshold-gated, damage-bearing, controllable and bounded end to end at source; control purchases balance the ledger and survive invariants/ticks. Supported.
- **Economic viability:** **not established.** The payback estimate is inflated (WLD-DEER-02, derivation in `verification.md`); no fixed-seed 365-day run was reconciled against a control-free counterfactual, and the second-season path was not executed. Generic reference profitability and one seed would not establish deer-specific profitability anyway. Report as not verifiable, not as "profitable" or "unprofitable".
