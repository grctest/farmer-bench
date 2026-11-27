# Ledger-cash reconciliation farmer — readiness audit index

Audited the narrow systems lens: **does ledger cash always equal `finance.cashCents` after any posting?** Persona: a fixed-seed (`--seed 1`) agent selling/paying/taking loans and checking equality after each posting; no hand-edited finance state, no live model provider.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/`.
- **Runtime-probed** = probes I actually ran:
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-integ2 bun /tmp/opencode/fb-probes/probe-integ.ts` → `/tmp/opencode/fb-probes/out-integ.json` (posting reconciliation and hub throws).
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-hub bun /tmp/opencode/fb-probes/probe-hub-committed.ts` → `out-hub.json` (invalid cash state through tool commit vs Night).

## Stage documents

1. [Orientation](01-orientation.md)
2. [Spot cash posting](02-spot-cash-posting.md)
3. [Receivable posting](03-receivable-posting.md)
4. [Deferred pay and term loans](04-deferred-pay-and-term-loans.md)
5. [Night reconciliation](05-night-reconciliation.md)
6. [Balance computation](06-balance-computation.md)
7. [Hub assertion](07-hub-assertion.md)
8. [Evidence and settlement](08-evidence-and-settlement.md)

## Verdict

**PARTIAL.** Normal postings reconcile exactly and the hub enforces cash equality where it runs, but the tool-commit boundary is not hub-gated and the receivables account has no cross-check against contract state. See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **High** — invalid cash/ledger state survives `soil_test` commit; rejected only at Night (`dispatcher.ts#invokeToolCore:1560`).
2. **Medium** — `assertLedgerBalanced` has no caller in `postLedgerEntry`; only the hub/verify-run call it.
3. **Medium** — hub reconciles `cash` and `term_loan` only; `receivables` ledger balance is never compared to marketing-contract `receivableCents`.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` read. Anchors: `lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub:9-16`, `lat.md/finance-night.md`, `lat.md/validity.md`.
