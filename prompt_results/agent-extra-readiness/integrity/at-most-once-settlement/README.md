# Prompt: The at-most-once settlement farmer

Audit of FarmBench's at-most-once ecosystem-credit settlement guarantee across the explicit settlement tool and the Night auto-settlement path. Re-derived from the current tree and a fixed-seed dispatcher probe on 2026-12-29 for `prompts/extra-prompts/integrity/05-at-most-once-settlement-farmer.md`.

## Implementation verdict (2026-12-31)

**Pass (agentic end-to-end).** Every finding from the 2026-12-29 audit is implemented and verified: the public loop reaches a verified record through a completed work order, a one-season contract expires on day 365 so the Night auto-settlement fires inside a 365-day season, the settlement once-key is field-year scoped, the scoring fallback honours typed markers, and both settlement paths remain at-most-once.

- Explicit settlement at-most-once: **pass**
- Night auto-settlement in-season (day 365): **pass**
- Public eligibility → verification → settlement loop: **pass**
- Acreage-backed practice evidence: **pass** (`insufficient_practice_coverage` rejection)
- Ledger reconciliation: **pass**

Fresh evidence: `probes/probe-public-loop.seed1.ts` → `probes/probe-public-loop.seed1.out` and the updated `findings-and-fixes.md#Implementation status (2026-12-31)`.

The original audit verdict below is preserved unchanged for the record.

---

## Original audit verdict (2026-12-29)

**Fail (agentic end-to-end)** — the settlement guard itself passes: the explicit tool and both Night passes post cash and `other_income` once, and a duplicate attempt is rejected with `ALREADY_SETTLED`. But an AI agent cannot obtain a verified ecosystem record through the public tool surface (the practice-evidence seam rejects every completed-work-order path), and the Night auto-settlement cannot fire inside the 365-day season because every public contract ends in a later crop year. The one-time nature of the credit is implemented, but the documented loop is not reachable end to end.

- Settlement at-most-once: **pass** (runtime-probed in both path orders).
- Public eligibility → verification → settlement loop: **fail / blocked** (runtime-probed).
- Night auto-settlement inside a 365-day year: **unreachable** (source-verified; forced-expiry probe used for the guard).

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Prompt source anchors resolve | pass | `ecosystemCreditPaymentCents`, `claimPayoutCents`, `settleEnergyContracts` present with live callers |
| Explicit settlement pays once and writes `note: 'credits settled'` | pass | fixed-seed probe: +1,166,400 cents to `cash` and `other_income`, one posting, marker written |
| Duplicate explicit settlement | pass | probe: `ALREADY_SETTLED`, no extra posting |
| Night auto-settlement guard after explicit settle | pass | probe: forced expiry through both Night passes adds 0; still one posting |
| Explicit tool after Night auto-settlement | pass | probe: auto-first pays once; explicit then returns `NOT_VERIFIED` |
| Night auto-settlement reachable in-year | fail | `endsYearIndex = startedYearIndex + contractYears` (minimum 1), so no record expires in year 0 |
| Public verification loop | fail / blocked | probe: `file_log_entry` → `ALREADY_FILED`; catalog enroll + verify → `REJECTED` with `no_filed_practice` / `missing_practice_action` |
| Ledger reconciliation | pass | `accountBalanceCents(cash)` equals `finance.cashCents`; `assertLedgerBalanced` passes |
| Related controls (`claimPayoutCents`, `settleEnergyContracts`) | pass (comparator) | source caller chain plus passing unit tests |

## Report contents

- [verification.md](verification.md) — evidence classes, probe command, test results, fixture disclosure and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact symbol-level fixes
- [01-orientation.md](01-orientation.md) — eligible programs, public tools and the contract-end constraint
- [02-explicit-settlement.md](02-explicit-settlement.md) — `settle_ecosystem_credits`
- [03-night-auto-settlement.md](03-night-auto-settlement.md) — Night composer and expiry settlement
- [04-record-completion-guard.md](04-record-completion-guard.md) — `ecosystemSettlementMarker` and the once key
- [05-dual-path-probe.md](05-dual-path-probe.md) — both paths on one verified record
- [06-related-controls.md](06-related-controls.md) — `claimPayoutCents` and `settleEnergyContracts` comparators
- [07-ledger-reconciliation.md](07-ledger-reconciliation.md) — cash and `other_income` movement
- [08-evidence-settlement.md](08-evidence-settlement.md) — year-scale evidence and final outcome

## Method

- Evidence classes: `source-verified` (live-caller chain read in the current tree), `runtime-probed` (fixed-seed `--seed 1` dispatcher probe), and `committed-artifact` (shipped seed-1 reference JSON).
- Probe: `probes/probe-at-most-once.seed1.ts` → `probes/probe-at-most-once.seed1.out`.
- A complete 365-day live dispatcher year was not run (the simulator costs roughly 10 s per simulated day in this environment). Year-scale claims use the committed seed-1 reference artifact plus source verification, as recorded in [verification.md](verification.md).
- Finance and ledger state were never patched. The verified record used to exercise the post-verification seam was produced by the engine's own `verifyEcosystemCredits` helper after the public verification path was proven blocked.
