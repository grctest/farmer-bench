# Stage 1 — Orientation

`lat.md/scoring.md#NAV and outcomes` and `lat.md/runner-internals.md#Failure classification` say a terminal/bankrupt run is classified and further calls are blocked.

**What works (`source-verified`).** `buildObservation` sets `finance.navCents = terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` (`observe.ts:2567-2569`), so the NAV is on the forced basis when bankrupt. `facade.ts#snapshot` carries `navBasis: isBankrupt(run.state) ? 'forced' : 'holding'` (`:375-379`).

**What is broken/missing (`source-verified`).** `Observation.finance` has no `bankrupt`/`reason`/`terminal`/`blockedCalls` field (grep of `observe.ts` finds only the terminal-basis comment and `terminalNavCents` call at `:2564-2569`). `get_credit_status` (`finance.ts:924`) and `get_lender_status` (`:1029`) expose no bankruptcy state; the reason appears only in the `BANKRUPT` rejection envelope in `dispatcher.ts`. The agent discovers termination by triggering a blocked call. See F1.

**Fix.** Add `terminal: {bankrupt, reason, basis, blockedCalls}` to `Observation` and to both named tools, sourced from `bankruptcyReason(state)` and `isTerminatedCallBlocked`. See F1 in `findings-and-fixes.md`.
