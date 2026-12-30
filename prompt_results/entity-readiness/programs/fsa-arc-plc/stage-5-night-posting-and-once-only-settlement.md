# Stage 5 — Night posting and once-only settlement

**Scope.** Verify `postFsaArcPlc` runs at Night (`finance/lending-night.ts`) and pays at most once per year with a rejection code on a duplicate claim.

**Stage result: Fully functional** (Night-wired and double-guarded). Minor caveat FA-09: a lost `fsa_paid` marker paired with an existing ledger once-key still emits an `FSA_PAYMENT` notice.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` → `postFsaArcPlc` | source-verified | called in the Night sweep list |
| Sweep runs every Night | `src/farmbench/engine/finance-system.ts` line 181 | source-verified | `settlementSweepsNight(next, ctx)` |
| Only acts on day 215 | `programs.ts#postFsaArcPlc` (`if (clock.day !== FSA_PAYMENT_DAY) return state`) | source-verified | idempotent no-op other days |
| Once-per-year marker | `FSA_PAID_PREFIX` / `fsa_paid:<year>:<crop>` | source-verified | pushed after payment |
| Duplicate claim rejection | `postFsaArcPlc` → `FSA_ALREADY_PAID` notice | source-verified | deduped notice id, ledger untouched |
| Ledger once-key second guard | `postLedgerEntry(..., 'fsa-arc-plc-payment:<year>:<crop>')` | source-verified | independent of marker |
| Notice dedupe on replay | `NOTICE-FSA-SPOTCHECK-...`, `NOTICE-FSA-ALREADY-PAID-...` | source-verified | no repeat notices |
| Marker year-scoped | `FSA_PAID_PREFIX` includes `clock.yearIndex` | source-verified | year N+1 is a fresh claim |
| Persistence survives tick | `withApplications(next, apps)` returns a new state; ledger posted | source-verified | marker + ledger persisted |
| Ledger-skip notice consistency | `postFsaArcPlc` post-`postLedgerEntry` block | source-verified | **FA-09 (Low)** |

## Complete trace

- **Scheduler / Night caller:** `src/farmbench/engine/finance-system.ts` (`createFinanceSystem().run`) → `settlementSweepsNight` in `src/farmbench/engine/finance/lending-night.ts` → `postFsaArcPlc(next, clock)`.
- **Clock gate:** `clock.day !== FSA_PAYMENT_DAY (215)` returns the same state object — so the whole settlement is a no-op on every other day and tick.
- **Engine mutation (`postFsaArcPlc`, `src/farmbench/engine/programs.ts`):**
  1. Reads `programsState.applications`; builds an `elections` map from every `arc_plc:<ARC|PLC>:<crop>` (canonical key via `fsaCropKey`); returns state unchanged if none.
  2. Per crop: `paidKey = 'fsa_paid:<yearIndex>:<crop>'`. If present → emits (deduped) `FSA_ALREADY_PAID` notice and `continue`s.
  3. Re-checks `filedAcreageFor`, `fsaPlantedAcresForCrop`, `fsaEligibilityForState`; any failure → withhold notice, no ledger entry.
  4. Runs `acreageSpotCheck` (5% tolerance); failure → one `ACREAGE_SPOT_CHECK_FAILED` notice per crop-year, no ledger entry.
  5. Requires `fsaDocumentClosureReady(apps, crop)`; failure → `FSA_DOCUMENTS_INCOMPLETE` naming `close_program_documents`.
  6. Computes payment (ARC/PLC) from persisted state; ARC requires a valid `fsa_arc_benchmark_<crop>`.
  7. `fsaNetPaymentCents` applies 5.7% sequestration; `postLedgerEntry` with once key posts `cash` debit and `gov_payments` credit.
  8. `finance.cashCents = accountBalanceCents(ledger, 'cash')`; pushes `FSA_PAYMENT` notice; `apps.push(paidKey)`.
  9. `withApplications(next, apps)` returns the updated state preserving `funds`.
- **Persisted state / invariants:** `fsa_paid:<year>:<crop>` is unique per crop-year and validated by `assertProgramsState`; ledger postings carry `onceKey` and are validated balanced (`debits === credits`). `assertStateInvariants` runs on the resulting state each tick.
- **Observation / alert:** `FSA_PAYMENT`, `FSA_ALREADY_PAID` notices; `get_programs` returns the raw `applications` array (so `fsa_paid:` is visible) and the derived `payment` estimate; codes map to `get_fsa_payment` in `observe-alerts.ts`.
- **Ledger / NAV:** cash up, `gov_payments` income up; `computeNav` includes the higher cash. A second same-year Night cannot post again (marker short-circuits; ledger once-key would also short-circuit).
- **Evidence class:** `source-verified`; `tests/unit/engine/fsa-arc-plc-night.test.ts` ("Exactly once per year") is `committed-artifact`.

## Duplicate-claim path

On a replay of the day-215 Night with the `fsa_paid` marker already present, the notice id `NOTICE-FSA-ALREADY-PAID-<crop>-<year>` is checked against `next.notices` before pushing, so a replayed sweep does not accumulate duplicates; if a notice already exists it is simply skipped. No ledger entry is ever produced for the duplicate because `postLedgerEntry`'s once key also matches.

## Year boundary

Because `paidKey` embeds `clock.yearIndex`, year 1 is a new claim for the same crop (subject to the year-1 acreage report gate). The election marker `arc_plc:<ARC|PLC>:<crop>` is not year-scoped, so the election persists into the next season; the closure marker also persists (FA-05).

## Caveat (FA-09)

`postLedgerEntry` returns the unchanged ledger when the once key already exists, but `postFsaArcPlc` does not branch on that: it still emits `FSA_PAYMENT` and pushes `fsa_paid`. This only matters for an inconsistent state where the ledger posting survived but the marker did not; the normal replay path is blocked earlier by the marker.

