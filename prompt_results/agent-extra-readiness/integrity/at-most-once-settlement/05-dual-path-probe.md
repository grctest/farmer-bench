# Dual-path probe

## Scope

Hit both paths on one verified record and count the cash credits and ledger postings.

## Probe setup

- Script: `probes/probe-at-most-once.seed1.ts`, fixed seed `1`.
- Driver: public dispatcher (`createRun` / `createSession` / `invokeTool`).
- Record: `ECO-0-2-1` from `eco-water-quality` (`nutrient_management`, 40 acres, 10% measurement uncertainty), enrolled through `enroll_ecosystem_market`.
- Verification fixture: the public verification path was first proven blocked (`verify_ecosystem_credits` → `REJECTED`); the probe then used the engine's `verifyEcosystemCredits` helper on the same publicly enrolled record to produce `creditsIssued: 1296` and `settlementQuoteCents: 1,166,400`. No finance or ledger state was patched.
- Forced expiry: the Night tests set only `endsYearIndex`/`endsDay` on the record to the current clock so `ecosystemRecordExpired` can fire. No public contract can do this in year 0.

## Results

### Explicit path first, then Night

| Step | Cash | `other_income` | Settlement postings | Marker |
|---|---:|---:|---:|---|
| Before explicit | 8,397,704 | 0 | 0 | none |
| After `settle_ecosystem_credits` | 9,564,104 | 1,166,400 | 1 | `credits settled`, y0/d2 |
| Duplicate explicit call | 9,564,104 | 1,166,400 | 1 | `ALREADY_SETTLED` |
| One Night tick | 9,468,883 | 1,166,400 | 1 | marker retained; `endsYearIndex 3`, not expired |
| Forced expiry through both Night passes | 9,468,883 | 1,166,400 | 1 | marker retained; record `expired` |

Cash change on the forced-expiry Night passes: **0**. Settlement postings added: **0**.

### Night auto-settlement first, then explicit

| Step | Cash | `other_income` | Settlement postings | Marker |
|---|---:|---:|---:|---|
| Verified, unsettled | 8,397,704 | 0 | 0 | none |
| Night auto-settlement (forced expiry) | 9,564,104 | 1,166,400 | 1 | `credits settled`, y0/d2; notice emitted; `expired` |
| Second Night pass | 9,564,104 | 1,166,400 | 1 | unchanged |
| Explicit tool afterwards | n/a | n/a | n/a | returns `NOT_VERIFIED` |

Cash delta: **+1,166,400**, exactly once. Posting: `Auto-settle ecosystem credits ECO-0-2-1`, once key `ecosystem:ECO-0-2-1:F-001:0`.

## What this proves

- When both paths touch the same verified record, the credit is paid once and only once. The marker, the ledger once key and the status transition all hold.
- The duplicate explicit attempt surfaces as the tool code `ALREADY_SETTLED` (visible to the agent); the Night path silently skips a second payment (no duplicate posting, no duplicate notice).
- The explicit and auto paths use the same payment price (`1,166,400`) and the same once key.

## What this does not prove

- The public loop as an agent would run it: verification is blocked before this stage (F1).
- A naturally expiring record inside the 365-day season: the expiry was forced because every public contract ends in the next crop year (F2).
