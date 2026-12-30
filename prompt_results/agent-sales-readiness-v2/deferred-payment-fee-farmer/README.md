# The deferred-payment-fee farmer — audit report

Audit of `prompts/sales-prompts/72-deferred-payment-fee-farmer.md`, re-derived from the
current tree on 2026-12-30. Lens: the published deferred-payment storage-fee schedule must
be charged once from state, cannot be waived by the caller, and lands in cash beside any
buyer-default haircut.

## Verdict

**Partial / not enforced.** The deferred-pay sale loop exists end to end through the
public dispatcher — sign, delivery into a state-priced `receivables` balance, then a single
`evening` collection into `cash` — and the buyer-default haircut does apply once at
collection. But the published fee authority `deferredPayStorageFeeCents` has **zero live
callers**: no fee is charged at signing, delivery, or settlement, the schedule is absent
from the published fee-band menu, and a caller cannot even name a fee argument (schema
reject). So delayed settlement has **no price**, and the only fee schedule is a test-only
helper. Additionally, the buyer-default path is unreachable from any public tool (no writer
for `buyer_default:`), and `roll_forward_contract` cannot be called with the argument its
handler reads.

- Source anchors resolve: `deferredPayStorageFeeCents` (zero caller) and
  `BUYER_DEFAULT_HAIRCUT_PCT` (live caller) both exist as cited.
- Runtime evidence: fixed-seed `--seed 1` dispatcher probes confirm recognition, collection,
  default haircut and the absent fee (see each stage document and `verification.md`).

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

