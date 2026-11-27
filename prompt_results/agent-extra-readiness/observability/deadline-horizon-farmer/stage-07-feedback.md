# Stage 7 — Feedback

**Claim under test:** once an obligation is discharged, does the deadline slice update?

**Source-verified.** `buildObservation` rebuilds from current state each round (`src/farmbench/engine/observe.ts#buildObservation` line 2280), and `namedDeadlines` derives contract/loan/insurance entries from live arrays (`state.market.contracts`, `state.finance.termLoans`, `state.insurance.policies`) with status guards (e.g. skip contracts whose status is neither `open` nor `pending_payment`, lines 436–439; skip empty delivered quantity, line 440; skip expired certifications, line 552; skip terminated leases, line 575). `upcomingObligationItems` reads `state.obligations`, payroll and scheduled items, so a discharged item that is removed or fully delivered drops out on the next build.

Caveat: the hardcoded dec10 entry in `observe-views.ts#buildObservationTail` lines 2947–2960 is **state-independent** and never disappears, including after the cutoff has passed (day 350 probe shows `daysUntil: -6`). So one deadline in the slice cannot clear.

**Runtime-probed.** Day sweep confirmed the same unfiltered entry persists at days 344 and 350; no obligation-discharge action was executed.

**Verdict:** PARTIAL — most deadlines clear with state; the hardcoded RMA entry does not. Finding F1/F2.
