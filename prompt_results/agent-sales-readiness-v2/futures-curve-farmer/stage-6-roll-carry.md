# Stage 6 - Roll/carry

Can the agent roll from a near to a deferred contract and realize a different
price?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Roll tool | `roll_futures` (`*`) closes the near leg at its mark and opens the deferred leg | `src/farmbench/tools/registry/advanced-systems.ts:1474-1645` |
| Near leg | `futuresMarkPriceCents` for the stored expiry | `src/farmbench/tools/registry/advanced-systems.ts:1516-1522` |
| Deferred leg | `futuresQuoteCents` for the requested delivery day | `src/farmbench/tools/registry/advanced-systems.ts:1517-1526` |
| Spread | reported as `spreadCents` with P&L | `src/farmbench/tools/registry/advanced-systems.ts:1635-1645` |
| Settlement | two balanced postings (settle near leg, post deferred margin) + fee | `src/farmbench/tools/registry/advanced-systems.ts:1565-1594` |
| Funding gate | refuses without cash, points at the operating line | `src/farmbench/tools/registry/advanced-systems.ts:1553-1564` |

## Trace

The roll realizes the near-leg P&L, releases its margin, deposits the new margin
(gated on cash), charges the exchange fee, replaces the position with the
deferred contract, and reports the spread between the two engine quotes. The
spread is a real term-structure differential, not a caller number.

## What works

- Roll is a real state mutation with balanced cash postings.
- Both legs price from the same authority as entry, mark and close.

## What is broken

- The rolled position's id reuses the array-length pattern, so it can collide
  with an existing id (FC-1).

## Fix

See FC-1.

## Evidence class

source-verified.
