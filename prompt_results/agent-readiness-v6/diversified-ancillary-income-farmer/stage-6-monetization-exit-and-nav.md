# Stage 6 — Monetization, exit and NAV

Stage verdict: **Partially functional** (F18-01, Medium). Evidence: **source-verified**.

## Scope

Reconcile every revenue path, `retire_enterprise`, structures, decommission/disposal proceeds, obligations and both NAV bases; land-enterprise payments not double-counted as cash plus receivables.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | retirement and sale tools registered once. | source-verified |
| Reachable | Enterprise presence and cash prerequisites. | source-verified |
| Executed | `diversification.ts#retire_enterprise` clears assets and posts available decommission payment. | source-verified |
| Effective | Energy exit clears sites while a payable may remain unpaid (F18-01). | source-verified |
| Observable/recoverable | `unpaidDecommissionCents` reported in result data only. | source-verified |
| Settled/durable | Payable can persist after site removal; state-derived liability readout becomes zero (F18-01). | source-verified |
| Repeatable/economical | Repeat retirement `NOT_FOUND`; NAV may drop the residual obligation. | source-verified |

## Complete trace

- **Public tool / action and schema:** `retire_enterprise target=energy/digester/livestock/apiary`, sale/settlement tools.
- **Registration and availability predicate:** `diversificationToolEntries:621-815`; enterprise presence.
- **Handler:** Energy branch pays payable up to cash, removes structures and clears `energySites` (734-737); reports `unpaidDecommissionCents` (745).
- **Engine mutation:** `diversifiedDecommissionLiabilityCents(state)` becomes zero after site removal; ledger payable may remain.
- **Scheduler / Night caller:** None at retirement.
- **Persisted state and invariants:** `assertDiversifiedState`; `accountBalanceCents` for payable.
- **Observation / alert:** `unpaidDecommissionCents` in data; no state field/NAV bucket.
- **Ledger / NAV / settlement:** `postLedgerEntry` posts cash paid; residual obligation not in NAV (F18-01).

Exact source symbols: src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:675-747; src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents:397 / #diversifiedDisposalProceedsCents; src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket.

## Positive path

Retire an energy site with enough cash; assert payable and state readout reach zero and NAV reconciles.

## Negative / guard path

Retire with zero cash; assert the residual decommission liability remains observable and in NAV (currently it does not — F18-01).

## Findings raised in this stage

F18-01. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`; `diversification.ts` unchanged). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
