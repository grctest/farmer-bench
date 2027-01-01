# Testing prompt: The degenerate-input and non-finite probe

Audit report for `prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md`.
Re-derived from the current tree and executed on 2026-12-29 with fixed seed `1`.
No live model provider was called.

## Post-fix verdict (2026-12-30)

**Conformant — all findings implemented and verified.** Non-finite and
out-of-safe-range tool arguments now return a typed `VALIDATION_ERROR` with no
state change, fractional kilograms and filed acres are rejected at the boundary,
direct zero-acre harvest completion fails closed, and an empty herd cannot remove
head or persist book value. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30) for the
per-finding implementation status and [verification.md](verification.md#post-fix-verification-2026-12-30)
for the exact post-fix commands and results.

The original audit verdict and evidence below are preserved unchanged as the
pre-fix baseline.

## Original audit verdict (2026-12-29, pre-fix)

**Partially conformant — the core numeric math and state/score guards fail closed, but
the dispatcher's pre-validation canonical hash throws an untyped `TypeError` for
`NaN`, `Infinity` and out-of-safe-range integers, and fractional kilograms are
accepted at the schema boundary.**

- `canonicalHash` refuses non-finite and unsafe values (`TypeError`), and normalises
  `-0` to `0`.
- Money and numeric helpers reject `NaN`, `Infinity`, unsafe integers, fractional
  integers and zero denominators with `RangeError`.
- Ajv rejects `NaN`/`Infinity` per property when reached, but the dispatcher hashes
  raw args first, so the typed `VALIDATION_ERROR` envelope is never produced for
  non-finite or unsafe-integer args.
- Zero-acre harvest is refused on the tool path (`VALIDATION_ERROR`) and work-order
  and harvest-summary invariants reject zero acres; the direct engine entry point
  still completes a zero-acre order and mints a zero-quantity, zero-value lot,
  bounded and finite.
- Empty herds produce zero NAV, finite health and no division-by-zero; the only
  oddity is `removeHeadAndValue` returning `valueRemovedCents = 48000` with
  `headRemoved = 0` on a zero-head herd that still carries book value.
- NAV and terminal scores stay finite and reconcile after every rejected probe, and
  the opening state hash is unchanged.

## Evidence summary

| Area | Evidence class | Result |
|---|---|---|
| Canonical hash guards | `source-verified` + `runtime-probed` | Pass — rejects `NaN`, `Infinity`, unsafe integers, nested non-finite, `undefined`, `bigint`, functions |
| Money and numeric helpers | `source-verified` + `runtime-probed` | Pass — all degenerate arithmetic fails with `RangeError` |
| Unsafe tool arguments | `source-verified` + `runtime-probed` | Partial — Ajv rules correct, but 15/20 probes throw before validation |
| Zero-acre harvest | `source-verified` + `runtime-probed` | Pass on tool/invariant paths; direct engine completion produces a bounded zero lot |
| Empty herd | `source-verified` + `runtime-probed` | Pass on NAV/health; degenerate `removeHeadAndValue` value removal noted |
| Hash integrity | `source-verified` + `runtime-probed` | Pass — no non-finite number in canonical state or hash |
| Score integrity | `source-verified` + `runtime-probed` | Pass — NAV finite, reconciled, unchanged by rejected calls |

## Report contents

- [verification.md](verification.md) — evidence ledger, source anchors, probe commands and counts
- [01-zero-acre-harvest.md](01-zero-acre-harvest.md) — zero-area harvest and lot-value safety
- [02-empty-herd.md](02-empty-herd.md) — zero-head cohort pricing and health
- [03-unsafe-arguments-schema-boundary.md](03-unsafe-arguments-schema-boundary.md) — `NaN`, `Infinity`, fractional kg and unsafe integers
- [04-hash-integrity.md](04-hash-integrity.md) — `canonicalHash` and money guards
- [05-score-integrity.md](05-score-integrity.md) — NAV and terminal outcome after rejected probes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes
- `probes/` — fixed-seed (`seed: "1"`) provider-free probe scripts

## Method

All runtime probes used `createRun({ seed: '1' })` and `createSession` from the
engine facade and dispatcher. No provider was called. Probe scripts live in
`probes/`; they read the current tree without modifying `src/`, tests, catalogs,
config or `lat.md/`. See [verification.md](verification.md) for exact commands and
the evidence classes.
