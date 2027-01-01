# Findings and fixes

Re-probed on 2026-12-29 against the current tree for
`prompts/testing_prompts/34-reservation-probe-farmer.md` (`seed: '1'`, Bun 1.5.0).

**No high-severity findings.** Public projection redaction, engine-seeded reservation, the
0.5×–2× settlement band, counterparty conflict visibility and the no-inference posture all hold at
runtime. One low-severity code-contract finding was found.

## F1 — Low: out-of-band settlement returns the generic `VALIDATION_ERROR` code

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool`
  (`src/farmbench/tools/registry/advanced-systems.ts:789`) returns `code: 'VALIDATION_ERROR'` for
  the `!negotiatedSalePriceWithinBand(markCents, agreedPriceCents)` branch (lines 773–797).
- **Observed:** a 0.1× mark offer (`46` on mark `460`) is accepted by the bargain engine, then
  `settle_negotiated_sale` returns:

  ```text
  ok: false, status: "rejected", code: "VALIDATION_ERROR"
  data: { agreedPriceCents: 46, marketMarkCents: 460,
          reason: "agreed price is outside the published engine-mark band",
          enablingTool: "reopen_negotiation" }
  ```

  The rejection is stable and safe (cash, ledger and NAV unchanged; session demoted to
  `refused` / `note: out_of_band`), but `PRICE_OUT_OF_BAND` is already a registered handler and
  domain-rejection code in `src/farmbench/tools/tool-codes.ts` (lines 376 and 938,
  `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES`) and has **zero emitters** anywhere in
  `src/farmbench/`. `lat.md/error-model.md#Tool result codes` (line 17) says handlers return stable,
  specific codes from the registered union.
- **Impact:** contract legibility only. An agent branching on the canonical `VALIDATION_ERROR`
  cannot distinguish "malformed arguments" from "price outside the published band" without reading
  the free-text `reason`; no state, score or secrecy effect.
- **Fix:** change the code on that branch to the already-registered specific code:

  ```ts
  code: 'PRICE_OUT_OF_BAND',
  data: {
    sessionId,
    agreedPriceCents,
    marketMarkCents: markCents,
    reason: 'agreed price is outside the published engine-mark band',
    enablingTool: 'reopen_negotiation',
  },
  ```

  Update the existing assertion in `tests/unit/engine/enh-slice-09b.test.ts` (the
  `'an accepted out-of-band session is returned to refused and can reopen'` test, line 182,
  currently `expect(result.code).toBe('VALIDATION_ERROR')`) to `'PRICE_OUT_OF_BAND'`, and add the
  same assertion through the dispatcher (`invokeTool`) so the `rejected` status mapping is pinned.
  Because `PRICE_OUT_OF_BAND` is already in `DOMAIN_REJECTION_CODES`, the dispatcher will classify
  it as a domain rejection rather than a harness fault.

## Notes (no fix required)

- **Band is settlement-time by design.** `make_negotiation_offer` can return `ACCEPTED` for a
  0.1× offer; the band only runs at `settle_negotiated_sale`. The out-of-band session is demoted to
  `refused` (`out_of_band`) so it can be recovered with `reopen_negotiation`, and a 10× offer is
  countered rather than accepted. No cash posts before the band check.
- **Duplicate `sessionId`.** `open_negotiation` does not pre-check an existing id, but the state
  invariant rejects the second open with `VALIDATION_ERROR { reason: 'INVARIANT_VIOLATION' }` and
  leaves the original session intact; observed at runtime, no exploit path.
- **Lease settlement uses a different band.** `settle_negotiated_lease` clamps rent through
  `clampLeaseRentPerAcreCents` rather than `negotiatedSalePriceWithinBand`; this is the published
  lease-rent rule and does not expose the hidden reservation.
- **No secret in the observation.** `buildObservation` has no negotiation projection; only the
  public expiry alert (`observe-alerts.ts:1006`) names the session id and expiry day.
- **Prior report contents were replaced:** this run re-derives findings from the current tree and
  fixed-seed probes only. `prior/` and `probes/` were not modified.

## Implementation status

Implemented and verified on 2026-12-31.

### F1 — Low: out-of-band settlement returns the generic `VALIDATION_ERROR` code

- **Status:** Implemented and verified.
- **Files and symbols changed:**
  - `src/farmbench/tools/registry/advanced-systems.ts` —
    `settleNegotiatedSaleTool` now emits `code: 'PRICE_OUT_OF_BAND'` on the
    `!negotiatedSalePriceWithinBand(markCents, agreedPriceCents)` branch. The error data
    (`sessionId`, `agreedPriceCents`, `marketMarkCents`, `reason`, `enablingTool`) and the
    state demotion to `refused` / `note: 'out_of_band'` are unchanged.
  - `tests/unit/engine/enh-slice-09b.test.ts` — changed the
    `'an accepted out-of-band session is returned to refused and can reopen'` assertion from
    `VALIDATION_ERROR` to `PRICE_OUT_OF_BAND`.
  - `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` — CH-12 out-of-band settlement test
    now asserts `PRICE_OUT_OF_BAND` and that the dispatcher maps the result to
    `status: 'rejected'`.
- **Test/probe evidence:**
  - `bun test tests/unit/engine/enh-slice-09b.test.ts` → 10 pass, 0 fail.
  - `bun test tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` → 9 pass, 0 fail.
  - `PRICE_OUT_OF_BAND` is already registered in both `TOOL_RESULT_CODES` and
    `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts`, so the dispatcher classifies
    the refusal as a domain rejection (`rejected`), not a harness fault.
- **Intentional behavior change:** the out-of-band settlement rejection code changes from
  `VALIDATION_ERROR` to the specific registered `PRICE_OUT_OF_BAND`. Cash, ledger, NAV and the
  session demotion are unchanged.
