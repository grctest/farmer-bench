# Verification — Accountant (paid specialist) (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-acc-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with settled basis + inventory + ledger, horizon 365 days (yearIndex 0), accountant engaged once for finance. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| Accountant identity 20,000c / 5-day / 0.88 / 0.02 / no conflict | consultation.ts:55-62 SPECIALISTS | Confirmed | source-verified |
| Fee posts once to professional_fees | consultation.ts:441-457 postLedgerEntry | Confirmed | source-verified |
| Night caller advances reply | finance-system.ts:145 advanceConsultationNight | Confirmed | source-verified |
| Artifact consumed by lender gate | consultation.ts:581,609-629; finance-credit.ts:520-563 | Confirmed | source-verified |
| §179/bonus/MACRS artifact produced | consultation.ts:188 ConsultDeliverableKind | Not produced — ACC-01 | source-verified |
| Ready-reply advisory alert | consultation.ts:1251-1271 | Absent for accountant — S-03 | source-verified |
| Cancellation standing reversal | consultation.ts:1350-1384 | Present — S-02 resolved | source-verified |
| Documented request name provider-visible | registry/consultation.ts:29-31; registry.ts:741 | Alias only — S-01 | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** The fee, lag, reply resolution and lender-artifact settlement are live; discovery naming, ready-reply alerts and the unproduced tax/election artifact keep it short of fully functional.

20,000c can convert an incomplete 80%-limit package into full terms via a verified projection, but a source-only audit cannot establish season-level value; no fixed-seed 365-day dispatcher probe was authorized, so profitability is not claimed.

## Not-reproduced / resolved findings

S-02: Booking standing granted at request is now reversed on cancellation

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — Discovery naming and ready-reply alerts remain open.
