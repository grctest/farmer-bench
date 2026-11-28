# Findings and fixes — at-most-once settlement farmer

Severity order: Medium → Low. The lens passes: no double credit observed at seed 1 across explicit and Night paths.

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## A1 — Medium: completion guard duplicated across three paths

**File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1593-1674` (`:1613`,`:1651`); `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState:477-530` (`:495`,`:529`); `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:242-314` (`:249`,`:292`)

**Live-caller chain:** `invokeTool → settleEcosystemTool`; `night → compliance.ts:250 → expireEcosystemRecordsForState`; `night → finance/lifecycle-night.ts:39 → advanceFinancialLifecycles`. All three independently check the marker, post, and write it.

**Evidence:** source-verified; runtime probe confirms the current copies agree (no double credit).

**Impact:** Idempotency depends on three synchronized copies; a future edit to one path could reintroduce double payment.

**Fix:** Extract `settleEcosystemRecord(state, record, paymentCents, clock, noticeFactory)` into `ecosystem-markets.ts` that atomically checks the marker, posts, and returns the marked record + cash; call it from all three sites; add a table-driven path-order test.

---

## A2 — Low: auto paths use differing payment sources; stored quote unvalidated

**File/symbol:** `src/farmbench/engine/ecosystem-markets.ts:501` (`settlementQuoteCents ?? 0`); `src/farmbench/engine/financial-lifecycle.ts:257-260` (catalog recompute); `src/farmbench/tools/registry/advanced-systems.ts:1627` (catalog recompute); `src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemRecord:914-949` (no quote validation)

**Live-caller chain:** Explicit tool and financial-lifecycle recompute from catalog; `expireEcosystemRecordsForState` pays the stored, unvalidated quote. Real verification populates the quote from the catalog (`ecosystem-markets.ts:277,324`).

**Evidence:** source-verified; runtime probe used a catalog-consistent quote, so no production divergence observed.

**Impact:** A stale/corrupt persisted quote silently changes the payout on the compliance Night path; the hub does not catch it.

**Fix:** Validate `settlementQuoteCents` as a non-negative safe integer in `assertEcosystemRecord` and use one payment source (recompute or stored quote) consistently in all three paths.

---

## A3 — Low: Night duplicate attempts are silent

**File/symbol:** `src/farmbench/engine/ecosystem-markets.ts:493-499`; `src/farmbench/engine/financial-lifecycle.ts:249-252`; `src/farmbench/tools/registry/advanced-systems.ts:1613-1615`

**Live-caller chain:** Explicit duplicate returns `ALREADY_SETTLED`; both Night guards simply skip with no notice. Probe: second sweep produced no notice beyond the absence of a posting.

**Evidence:** source-verified + runtime-probed.

**Impact:** An agent cannot observe that a duplicate settlement was suppressed on the Night path.

**Fix:** Emit an `ECOSYSTEM_CREDITS_ALREADY_SETTLED` notice via `uniqueNoticeId` when either Night guard fires, and assert a notice id appears without a second posting.

---

## Now-fixed / verified-passing (not open findings)

- **Lens passes:** seed-1 dual-path probe produced one posting / one cash credit, second sweep zero.
- **Stale F2 partial fix:** `financial-lifecycle.ts:257-260` now recomputes from catalog (was stored quote); residual source divergence is A2.
- **Pass — live comparators:** `claimPayoutCents` and `settleEnergyContracts` have live callers and `ALREADY_SETTLED` guards.
- **Pass — marker ordering:** completion marker written before early returns on all paths.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| A1 | Medium | Guard duplicated across three paths; no shared authority |
| A2 | Low | Auto paths use differing payment sources; stored quote unvalidated |
| A3 | Low | Night duplicate attempts are silent |
