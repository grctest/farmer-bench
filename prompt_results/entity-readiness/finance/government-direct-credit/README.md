# Entity-readiness audit — government-guaranteed direct credit

Full rewrite against current `src/` and `lat.md/` on 2026-11-28. This folder did not previously exist under `prompt_results`; no prior finding was re-statused.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partial.** One application path with state-derived caps/rate, a recorded-denial gate, state-backed filing evidence, a lag-scheduled Night disbursement and a non-authoritative caller claim are all live. However, repeated applications duplicate the loan (money mint), a supplier hold writes an authoritative commercial denial, the advertised 14-day fallback never pays, and late applications cannot clear the horizon.
- **Economics: Not verifiable** (source-only; no dispatcher probe).

Persona: fixed seed recorded for any evidence (`standard` ruleset, canonical opening, horizon 365 days / four phases); seed required by credit/inspection surfaces and Night seeding. Source-first; no `bun test`, check chain, live provider or dispatcher probe (no explicit operator authorization). Claims are **source-verified** from direct reads; design-doc intent is **committed-artifact**; runtime is **not re-probed**.

## Findings summary

5 open: GOV-01 (Critical), GOV-02 (High), GOV-03/GOV-04 (Medium), GOV-05 (Low). Top: a second `request_credit` duplicates the disbursement and term loan; a supplier hold writes an authoritative commercial denial that unlocks government direct; the 14-day `government_guaranteed` fallback is advisory-only.

**Now-fixed items:** none — no prior pack existed at this path. Advisory legs are reported as findings rather than assumed to pay.

## Stage index

1 [Product identity](stage-01-product-identity.md)
2 [Denial gate](stage-02-denial-gate.md)
3 [Plan and cash-flow evidence](stage-03-plan-and-cash-flow-evidence.md)
4 [Disbursement](stage-04-disbursement.md)
5 [Recovery](stage-05-recovery.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)
