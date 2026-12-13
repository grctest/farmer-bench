# Stage 5 - Night posting and once-only settlement (`arc_plc`)

Where the FSA payment posts, and the two independent once-per-year guards.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Scheduler/Night caller | `postFsaArcPlc` inside `settlementSweepsNight` | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (`lending-night.ts:109-149`, call at `:132`) | source-verified |
| Night composer | finance system runs `settlementSweepsNight` in the Night step chain | `src/farmbench/engine/finance-system.ts#createFinanceSystem` (`finance-system.ts:195`) | source-verified |
| Day gate | only on `clock.day === FSA_PAYMENT_DAY` (215) | `programs.ts:1489` | source-verified |
| Persisted marker | `fsa_paid:<yearIndex>:<crop>` in `programsState.applications` | `programs.ts#FSA_PAID_PREFIX` (`:1172`), write `:1715` | source-verified |
| Duplicate handling | `FSA_ALREADY_PAID` notice, no posting | `programs.ts:1507-1527` | source-verified |
| Ledger once key | `fsa-arc-plc-payment:<yearIndex>:<crop>` | `programs.ts:1694`; `src/farmbench/engine/ledger.ts#postLedgerEntry` (`ledger.ts:152-160`) | source-verified |
| Ledger posting | debit cash / credit `gov_payments` for the net amount | `programs.ts:1676-1691` | source-verified |
| Cash projection | `finance.cashCents = accountBalanceCents(ledger,'cash')` | `programs.ts:1699-1702` | source-verified |
| Payment notice | `FSA_PAYMENT` with gross, sequestration and haircut text | `programs.ts:1703-1713` (message at `:1711`) | source-verified |
| NAV settlement | `gov_payments` income and cash are counted by `computeNav`; no receivable is booked | `src/farmbench/engine/scoring.ts#computeNav` (`scoring.ts:845`, `:881`, `:933`, `:992`) | source-verified |
| Invariants after the tick | dispatcher and Night validation call `assertStateInvariants` | `runner/dispatcher.ts:1540`; `engine/facade.ts:328-343`; `engine/state/invariants.ts:147` | source-verified |

## Trace

`postFsaArcPlc` is a pure function `FarmState -> FarmState` called once per
Night by the finance system. It is a strict no-op on any day except 215, and a
no-op when no ARC/PLC election exists. The payment is a direct cash posting on
the due day; no receivable is booked at earning time, so NAV sees nothing until
the payment lands, and the advisory `fsaReceivableValuation` is not a NAV
input (stage 8).

Once-only is guarded twice:

- the `fsa_paid:<year>:<crop>` application marker short-circuits the next call
  and emits an `FSA_ALREADY_PAID` notice;
- `postLedgerEntry` refuses to append a second posting with the same
  `onceKey`.

A replay within the same day therefore cannot double-post. Across years the
marker is year-scoped, so a second season can pay again (intended).

Residual edge: if the marker were lost but the ledger once key survived, the
second guard returns the unchanged ledger while the handler still appends an
`FSA_PAYMENT` notice and a fresh marker (`programs.ts:1676-1715`). No money moves
but the notice claims a payment posted (FA-13, Low).

The payment is posted inside the Night chain before `covenantsNight`, so the
lender covenant NAV check sees the settled cash in the same Night.

## Gate classification

- **Executed: pass** - real Night caller, real ledger mutation.
- **Effective: pass with a cap defect** - posts once per year per crop; the cap
  is per crop (FA-02).
- **Settled and durable: pass** - cash and income post once, marker and once
  key persist, invariants validate after the tick.
- **Observable: pass** - `FSA_PAYMENT` / `FSA_ALREADY_PAID` notices; a computed
  zero is silent.
