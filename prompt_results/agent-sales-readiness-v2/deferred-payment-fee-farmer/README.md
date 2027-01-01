# The deferred-payment-fee farmer — audit report

Audit of `prompts/sales-prompts/72-deferred-payment-fee-farmer.md`, re-derived from the
current tree on 2026-12-30. Lens: the published deferred-payment storage-fee schedule must
be charged once from state, cannot be waived by the caller, and lands in cash beside any
buyer-default haircut.

## Verdict

**Enforced (implementation verified 2026-12-31).** The deferred-pay sale loop is complete
and priced through the public dispatcher: signing charges the published
`deferredPayStorageFeeCents` schedule once from persisted state (quantity × delivery-to-
payment months, with the Jan-1 carve-out), the schedule is published in the fee-band menu
(`deferred_pay_storage`), a caller cannot inject or waive a fee, delivery books the
gross state-priced `receivables` balance, and a single `evening` collection moves it to
`cash` (or applies the published buyer-default haircut). The delivery-to-payment lag is
bounded (`MAX_DEFERRED_PAYMENT_DAYS = 180`), the buyer-default path is reachable from public
tools and appealable, and `roll_forward_contract` accepts the natural `contractId` argument.

The original audit below re-derived the 2026-12-30 tree, where the fee authority had zero
live callers and the default/roll paths were unreachable; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) for the
per-finding status, changed files and verification evidence.

- Source anchors resolve: `deferredPayStorageFeeCents` now has a live caller in
  `signForwardContract`; `BUYER_DEFAULT_HAIRCUT_PCT` remains live at collection.
- Runtime evidence: fixed-seed dispatcher tests confirm the fee, band publication,
  recognition, collection, default haircut, deferral bound and the `contractId` roll
  (see `verification.md` and each stage document).

## Evidence classes

- `runtime-probed (seed 1)` — exercised through `createRun({ seed: 1 })` +
  `createSession` + `invokeTool` in `src/farmbench/runner/dispatcher.ts`.
- `source-verified` — read from the current `src/` tree with resolved symbol and caller chain.

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md) — orientation / schedule visibility
- [stage-2-fee-authority.md](stage-2-fee-authority.md) — fee authority and non-waivability
- [stage-3-receivable-recognition.md](stage-3-receivable-recognition.md) — receivable recognition
- [stage-4-default.md](stage-4-default.md) — buyer-default haircut
- [stage-5-collection.md](stage-5-collection.md) — collection and fail-closed rebooking
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchors, live-caller chain, probe log

## Method

- Read `README.md` and the non-test `lat.md` docs first (`marketing-channels.md`,
  `enterprise-economics.md`, `finance-night.md`, `finance.md`, `scoring.md`).
- Traced source: `calibrated-finance.ts`, `marketing-contracts.ts`, `market-system.ts`,
  `tools/registry/markets.ts`, `tools/registry/quotes.ts`,
  `tools/registry/market-channels.ts`, `observe-views.ts`, `observe-alerts.ts`,
  `state/invariants.ts`, `scoring.ts`.
- Ran short, fixed-seed dispatcher probes only (no 365-day loop).

## Reproduce

```sh
bun /tmp/probe-deferred.ts   # sign -> deliver -> collect (seed 1)
bun /tmp/probe-orient.ts     # observation / standing / terms (seed 1)
bun /tmp/probe-default.ts    # buyer default haircut at collection (seed 1)
bun /tmp/probe-roll.ts       # roll_forward_contract argument mismatch (seed 1)
```

(Probe scripts were run from `/tmp` and are not part of this report folder.)

