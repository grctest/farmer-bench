# 108 Stage 5 — Expiry

**Stage verdict: PARTIAL.** Open sessions expire correctly at Night and
cannot be offered into; reopening is the enabling path. But once a session
is *accepted*, neither settle tool checks the expiry date — a stale quote
can settle arbitrarily late (F108-02, Medium).

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `reopen_negotiation` (negotiation, `M/A/E`) + expiry notice `NEGOTIATION_EXPIRED` naming it. | `leases.ts` (`reopen_negotiation`); `financial-lifecycle.ts` expiry notice |
| Reachable | Expiry date = open date + catalog `expiry_days` (same-session id preserved on reopen, offers cleared, window re-anchored, factor recomputed). Reopen refuses open/accepted/settled sessions (`SESSION_NOT_LAPSED`). | `negotiation.ts#reopenNegotiationSession`, `#createNegotiationSession` |
| Executed | Night: `financialLifecyclesNight` → `advanceFinancialLifecycles` → `expireNegotiationSessions` flips open+past-date sessions to `expired` and posts one notice per session. `submitNegotiationOffer` also lazily returns `EXPIRED` (+flips) when offered past date. | `finance/lifecycle-night.ts#financialLifecyclesNight`; `financial-lifecycle.ts:211`; `negotiation.ts#expireNegotiationSessions`, `#isExpired` |
| Effective (open) | Expired open session: offers `EXPIRED`, settles require an accepted offer → `PRECONDITION_FAILED`. Fresh route is `reopen_negotiation` (same id) or `open_negotiation` (new id) — both public. | `submitNegotiationOffer`; settle handlers (Stage 4) |
| Effective (gap) | `expireNegotiationSession` only acts on `status === 'open'`. Accepted sessions keep passing settlement gates forever: both settle tools check accepted-offer presence + `note`, never `isExpired`/clock vs `expiresYearIndex/Day`, never status date. Price/rent can therefore settle seasons later at the stale agreed number (still band/clamp-checked against *current* mark/band — the band is the only staleness brake). **F108-02.** | `negotiation.ts#expireNegotiationSession`; `advanced-systems.ts` settle sale; `leases.ts` settle lease (absence verified by read) |
| Observable | Expiry notice per session; status tool shows `expired` + expiry date. No warning that an accepted session's settle window is closing. | `financial-lifecycle.ts` |
| Settled/durable | Expiry flip persists; reopened session gets fresh expiry and is Night-swept again. Settled sessions (`note:'settled'`) are never reopened/expired into a second settlement. | `reopenNegotiationSession` guards |
| Repeatable/economical | Expire→reopen→negotiate cycle repeats with re-seeded reservation proximity (persisted reservation reused if present — same walk-away, new window). Economically, F108-02 lets an agent bank a favourable stale price — exploitable but band-bounded. | `reopenNegotiationSession` (reservation reuse) |

## Trace

Open (expiry set) → Night sweep or lazy offer check → `expired` + notice →
`reopen_negotiation` → open again. Accepted branch bypasses the sweep
entirely and goes straight to settle — the missing expiry check is the
whole finding.
