# 03 — Permanence clawback and NAV truth

## Scope

Early exit must trigger `ecosystemPermanenceClawback` rather than a clean credit sale, and `ecosystemNavCents` must not credit a failed or clawed-back lot.

## Docs

- `lat.md/marketing-channels.md#Ecosystem markets` — permanence breach claws back twice the paid amount; `ecosystemNavCents` counts only verified records, net of the registry fee; `ecosystemPendingClawbackCents` projects liability without mutating state.
- `lat.md/scoring.md#NAV and outcomes` — failed/unsellable lots are not carried at full book value; `SCORING_POLICY_VERSION` semantics.
- `lat.md/finance-night.md#Transfers and compliance` — fines and clawbacks are priced obligations, not silent successes.

## Source anchors

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (~1094)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemPendingClawbackCents` (~1148)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemYearsHeld` (~1138)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (~1085)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsNavCents` (~882)
- `src/farmbench/engine/scoring.ts` — `ecosystemCreditsNavCents` bucket (`scoring.ts:307`, `:1015`, `:1098`)
- `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (order 24.5, ~1697)
- `src/farmbench/tools/registry/advanced-systems.ts#settle_ecosystem_credits` (order 125, ~2437)

## Runtime probe — verified → settled → cancelled (dispatcher)

Seed `1`; a verified short-term carbon record for `F-001` (0.35 × 40 ac, 14 credits), with `filedByAgent:true` injected into the corroborated plant log:

| Step | Call | Result |
|---|---|---|
| Verified | — | `status: verified`, `creditsIssued: 14` |
| NAV before settle | `ecosystemNavCents(record, program)` | **25,200 c** |
| Pending liability | `ecosystemPendingClawbackCents(record, program, clock)` | **50,400 c** (2 × 25,200) |
| Settle | `settle_ecosystem_credits {recordId}` → `OK` | `paymentCents: 25200`; cash **+25,200 c**; `ecosystemCreditsSettled: true`; NAV **0** |
| Cancel | `cancel_ecosystem_enrollment {recordId}` → `OK` | `clawbackCents: 50400`, `yearsHeld: 0`, `reason: 'permanence_breach'`, `recordStatus: 'cancelled'`; cash **−50,400 c**; buyer standing 50 → 45; NAV **0** |

Ledger evidence:

- `Ecosystem credits ECO-0-121-1` → cash debit 25,200 / `other_income` credit 25,200, onceKey `ecosystem:ECO-0-121-1:F-001:0`.
- `Ecosystem permanence clawback: ECO-0-121-1` → `fines` debit 50,400; cash/payable credit (cash paid first, remainder to `accounts_payable` when cash is short).
- `status` after cancel is `cancelled`, and `ecosystemNavCents` = **0**.

## Runtime probe — rejected record

`verifyEcosystemCreditsFromState` with no evidence returns a `rejected` record with `creditsIssued: 0`; `ecosystemNavCents(rejected, program)` = **0**. A rejected lot never enters NAV.

## Gap found — clawback base ignores settlement

`ecosystemPermanenceClawback` computes:

- `paid = ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0)` and returns `paid * 2` whenever `yearsHeld < record.permanenceYears`.

It does **not** check `ecosystemCreditsSettled(record)`. Observed on an engine-probed verified-but-unsettled record: `ecosystemPendingClawbackCents` = **50,400 c** even though the ledger never received the 25,200 c. A farmer who verifies and immediately cancels is therefore charged a clawback on money never paid (and a cancellation becomes a fine even with zero proceeds). The docs describe clawback of the *paid* amount.

## NAV truth observed

- Only `status === 'verified'` and unsettled records contribute `ecosystemNavCents` (25,200 c); `rejected`, `settled`, and `cancelled` records contribute 0.
- `ecosystemCreditsNavCents` excludes settled records and passes the same per-record `ecosystemNavCents` through the scoring bucket `ecosystemCreditsNavCents` (`scoring.ts:307`), so the NAV mark matches the record state.

## Status

- Evidence class: `runtime-probed` (dispatcher + engine), `source-verified`
- Outcome: **clawback and NAV gates fire**, with a negative finding on the clawback base (unrealised amounts clawed back 2×).
