# 6. Currency reconciliation — finance deltas vs buildObservation fields

**Verdict: FAIL (latent)**

## Evidence

- `src/farmbench/engine/observe.ts:2691-2716` — cash/debt/operatingLine deltas subtract exact fields; NAV uses `?? 0`.
- `observe.ts:2458-2467` — `buildObservation` always populates finance fields.
- Runtime-probed: `navCents: 500 → undefined` yields `financeDelta.navCents: -500` (OD-01).

## What works

- Cash, debt and operating-line deltas are exact and reconcile to the before/after projection.

## What is broken or missing for an AI agent

- NAV can be fabricated for any observation whose `navCents` is absent; public API callers can produce this.

## Fix

- Make NAV delta conditional on both values being present (OD-01).

