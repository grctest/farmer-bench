# Stage 08 — Profit, invariants and repeatability

**Verdict: Partially functional (`source-verified`; arithmetic only, no runtime probe).**
State and invariants survive ticks, and the fee/premium are double-entry posted once. Repeatability and the intended positive economics are blocked by PF-01 (no field record can complete) and PF-02 (reinstatement drops evidence). Technical support and economics are reported separately.

## Fixed probe parameters (recorded, not executed)

- Seed: `pollinator-friendly-audit`
- Ruleset: `realism_v1` (the only `RulesetId`, `src/farmbench/engine/state/advanced-systems-state.ts:18`)
- Opening scenario: `standard` (canonical `buildStartingState`; `CANONICAL_OPENING_ID` in `opening-scenarios.ts`)
- Horizon: 365 days, `yearIndex 0`, day 1–365; optional second season at `yearIndex 1`

## Invariants and persistence

| Check | Symbol | Result | Evidence |
|---|---|---|---|
| Certification invariants registered | `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts:972`), called from `assertStateInvariants` (`invariants.ts:217`) | Checks unique ids, status enum, `acres > 0`, integer fee/count, `startedAt` day/ticks, bounded valid `records` | `source-verified` |
| Invariants run after mutations | `dispatcher.ts:1660`, `tick.ts:122`, `facade.ts` | Certified state cannot silently become structurally invalid | `source-verified` |
| Representation survives tick/snapshot | `extendedSystems.certifications` lives in `FarmState`; snapshot storage validates via `assertStateInvariants` (`snapshot-storage.ts:378`) | Persisted with the rest of the state | `source-verified` |
| Gap | Invariant does not check `recordCount === records.length` or record corroboration | PF-02 leaves `recordCount > 0` with `records: []`; invariant passes | `source-verified` |
| Ledger posting | `apply_certification`: debit `marketing`, credit `cash`; `reinstate_certification`: same; premium is inside sale revenue | Balanced double entry; no separate receivable/NAV asset | `source-verified` |
| Year boundary | `certificationRecordsComplete` loops `startedAt.yearIndex..clock.yearIndex`; premium ledger key is `(applicationId, yearIndex)` | A second year needs a fresh record and gets a fresh 200 units/acre cap; status itself persists (no expiry) | `source-verified` |

## Economics (source arithmetic; 1000 c/acre fee, 6% premium, 200 units/acre cap)

Baseline 40 eligible acres (e.g. soybean), one in-year certification:

| Item | Formula | Amount |
|---|---|---|
| Certification fee | `40 ac × 1,000 c/ac` | −40,000 c |
| Low-drift spray requirement | one real `spray_field` pass (cost depends on fuel/labour; not calculated) | ≥ 0 |
| Annual record | 1 evidence-bearing record/year | — |
| Eligible sale | 40 ac × 50 bu/ac = 2,000 bu at 1,200 c/bu | 2,400,000 c revenue |
| Premium at 6% | `2,400,000 × 0.06` (under 8,000-unit cap) | +144,000 c |
| **Net over fee** | `144,000 − 40,000` | **+104,000 c** |
| Break-even sale value | `40,000 / 0.06` | 666,667 c (≈ 556 bu at 1,200 c/bu) |
| Break-even yield | at 1,200 c/bu over 40 ac | ≈ 13.9 bu/ac |

**As coded (PF-01 active):** field records cannot complete, so `recordsComplete` is false → premium **0** → net **−40,000 c** plus a 15% annual chance of suspension and a further reinstatement fee (40,000 c). For a crops-only farm this is economically non-viable.

**After a PF-01 fix:** the 6% premium exceeds the fee once eligible sale value exceeds ~666.7 k c. The cap does not bind for normal yields (2,000 bu vs 8,000-unit ceiling). A second season adds no new fee (status persists), only one new record.

## Repeatability

- **Year boundary:** the application persists as `certified` (no `expiresAt`), the cap ledger resets by `yearIndex`, and `certificationRecordsComplete` requires a record for every certified year.
- **Second-season path:** with PF-01 fixed, complete the second-year record from a fresh completed field order and the premium continues to pay. With the current source, the second-year record is blocked exactly like year 1.
- **Suspension recovery:** a suspension writes `suspendedUntil*` and the following Night does not re-audit the same application-year (marker persisted in `programsState.applications`). `reinstate_certification` restores status, but **PF-02** deletes records, so a second season is not cleanly repeatable after a suspension.

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Durable | Certification state survives a tick/snapshot and passes invariants | `source-verified` | Pass |
| Settled | Fee/premium post once (ledger + idempotency + unit cap) | `source-verified` | Pass |
| Settled | Second year needs a new record and gets a new cap | `source-verified` | Pass in logic; blocked by PF-01 |
| Repeatable | A second year can reach complete + paid | `source-verified` | **Fail — PF-01/PF-02** |
| Economical | In-year premium exceeds fee at normal yields | `source-verified` arithmetic | Pass only after PF-01 fix |
| Technical vs economic | Reported separately | — | Technical: partial (PF-01/PF-02). Economic: not viable as coded, positive after fix |
