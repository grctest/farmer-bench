# 04 — Permanence & clawback

Stage question: does `ecosystemPermanenceClawback` debit a later reversal and
does `ecosystemCreditsNavCents` book value once? **Yes — reachable through
`cancel_ecosystem_enrollment`, with a 2× permanence breach.**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Clawback rule | Verified record cancelled before `permanenceYears` ⇒ `clawbackCents = 2 × paid`, `reason:'permanence_breach'`; otherwise reversal % of paid; non-verified ⇒ 0 (`ecosystem-markets.ts:784-823`). Record permanence = `min(program.permanence_years, contractYears)` at enrollment (`:188`) — season records: 1y | source-verified |
| Cancel tool | `cancel_ecosystem_enrollment` (`programs.ts:1154-1264`): computes years held, calls `cancelEcosystemEnrollmentRecord`, posts debit `fines` / credit `cash` for the clawback, syncs cash, applies a reputation hit (`:1209-1244`). Unknown record/programme → `NOT_FOUND`/`UNKNOWN_PROGRAM`, no posting | source-verified |
| NAV bookkeeping | `ecosystemNavCents` = payment − registry fee, verified only (`:772-781`); `ecosystemCreditsNavCents` excludes settled records (`:581-598`); scoring fallback subtracts fee once (`scoring.ts:157-171`). Value booked once, either as NAV (unsettled) or cash (settled) | source-verified |
| Advisory liability | `ecosystemPendingClawbackCents` projects breach liability without mutating (`:836-847`; lat.md marketing-channels.md:61) | source-verified |
| Expiry | `expireEcosystemRecords` retires enrolled/verified records at term end (`:638-658`); Night sweeps stamp notices (`:666-758`, `financial-lifecycle.ts:297-309`) | source-verified |

## Trace

Verified record (NAV bucket live) → agent cancels early → permanence check →
2× paid debited to `fines`, cash credited (paid out), record `cancelled` with
`creditsIssued:0`, standing hit → NAV bucket drops it (status no longer
`verified`). A reversal-pct cancel within permanence years past the term
posts the declared percentage instead. Enrolled-but-unverified cancels cost
0 clawback (fee already sunk at enrollment).

## Residuals

- Cancel-tool `yearsHeld` is a bare year-index difference
  (`programs.ts:1185-1188`), ignoring day-of-year, unlike the day-aware
  `ecosystemYearsHeld` helper (`ecosystem-markets.ts:826-833`, used only for
  projection). Boundary cancels can misclassify by one year — Low, folded
  into F101-06.
- No insufficient-cash guard on the clawback posting: cash is synced from the
  ledger balance, so a large clawback can drive reported cash negative
  (ledger remains balanced). Not probed; noted, not ranked.
