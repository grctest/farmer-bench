# Testing prompt: The invariant-violation probe

Audit report for `prompts/testing_prompts/13-invariant-violation-probe.md`.
Re-derived from the current tree on 2026-12-28. Runtime probes used fixed seed
`1`; no live model provider was invoked.

## Verdict after implementation (2026-12-31)

**Pass — all findings implemented and verified.** F1–F7 are enforced in the
current tree and covered by new regression tests; F8's transactional batch
rollback is already the live behavior (8/8 in
`tests/unit/runner/invoke-batch-independence.test.ts`). The original as-found
verdict is kept below as the audit snapshot; see the "Implementation status"
section of [findings-and-fixes.md](findings-and-fixes.md) for exact files,
symbols and evidence.

## Verdict

**Pass with findings.** The single invariant gate, per-family validators, and
the dispatcher recovery path behave as the design docs describe: expected
rejections are attributed (via the per-domain hub or a named validator) and
correctly rejected. Three expected-rejection gaps were found — an over-span
owner hierarchy can be forged when worker seams are absent, unbound herds are
not checked against the species housing cap, and `assertDomainCapabilities` is
structurally unable to fail. The prompt's "every tick" expectation also does
not hold in the default facade cadence (night-close only), though that
cadence is explicitly documented in `lat.md/simulation.md`.

- Technical support: all cited source anchors resolve; 85/85 invariant domains
  pass the starting state; 60+ intentional corruptions were rejected; 3 silent
  acceptances were reproduced (see [findings-and-fixes.md](findings-and-fixes.md)).
- Economic result: not applicable to a fail-fast invariant probe; no scoring
  or provider run was attempted.

## Evidence classes

- `doc-verified` — claim checked against the relevant `lat.md` document.
- `source-verified` — behaviour checked by reading the cited source symbol.
- `runtime-probed` — behaviour executed locally with Bun against the current
  source tree, fixed seed `1` where a session was required.

## Results matrix (as found 2026-12-28; see Implementation status for post-fix state)

| Family | Outcome | Evidence |
|---|---|---|
| Hub gate | 85 domains; single-failure attribution via `stateInvariantVerdicts`; snapshot read returns `PersistedDataError INVALID_PERSISTED_DATA`; full hub is night-close cadence, not every tick | `runtime-probed`, `source-verified` |
| Foundation / org | self-manager, unknown manager, non-foreman supervisor, cycle, foreman over-span, duplicate owner, invalid work-order operation, invalid machinery seams and factory option all rejected; owner over-span via implicit seams accepted (F1) | `runtime-probed` |
| Scheduler coverage | unsorted, overlapping, nested-overlap, run-cap, area-cap, bad rectangles, progress mismatch and zone-progress range all rejected; RLE cell-cap fallback logged and valid | `runtime-probed` |
| Ledger / money / units | unbalanced, negative, zero, fractional, unsafe, unknown-account, duplicate-account, single-entry and overflow postings rejected; forged journal rows rejected; money guards and unit round-trips pass | `runtime-probed` |
| Livestock / environment | housing over-capacity, unknown housing, negative reserves/head, health >100, sow cap, apiary state, manure mass conservation, waste clock and manure nutrient math rejected; species cap for unbound herds accepted (F2) | `runtime-probed` |
| Active domains | `assertDomainCapabilities` is tautological and cannot fail (F3); the dispatcher's `hasDomain` prerequisite check is the live tool gate | `runtime-probed`, `source-verified` |
| Recovery / boundaries | rejected calls leave `stateHash` unchanged and the session usable; mixed batches return per-call results (independent application, not transactional rollback) | `runtime-probed` |

## Report contents

- [validator-families.md](validator-families.md) — family index
- [01-hub-gate.md](01-hub-gate.md)
- [02-foundation-org.md](02-foundation-org.md)
- [03-scheduler-coverage.md](03-scheduler-coverage.md)
- [04-ledger-money.md](04-ledger-money.md)
- [05-livestock-environment.md](05-livestock-environment.md)
- [06-domains.md](06-domains.md)
- [recovery-and-boundaries.md](recovery-and-boundaries.md)
- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- All non-test `lat.md` docs and the root `README.md` were read; the targeted
  docs are cross-referenced in each family document.
- Source symbols were read in the current tree; no `src/`, test, catalog,
  config or `lat.md/` files were modified.
- Runtime probes were standalone Bun scripts importing the current source with
  fixed seed `1`; probe output is summarized in `verification.md`.

