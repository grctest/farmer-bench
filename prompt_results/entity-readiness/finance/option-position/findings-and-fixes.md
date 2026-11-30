# Findings and fixes — Option position (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Catalog volatility/floor, engine-close-only settlement, caller mark/exercise ignored, Night auto-settlement and balanced ledger. Economic result: No entity economics evidence; stored premium now agrees with the ledger at any standing.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`.

## Open findings

### OP-01 — Caller-controlled expiry and floor
`advanced-systems.ts:712-717,741-749` reads `expiresYearIndex`, `expiresDay`, `floorPriceCentsPerUnit` from args; `openOptionPosition` bounds expiry only by `isYear`/`isDay` (`options.ts:221-234`), so a far-future expiry inflates time value. **source-verified.**
- Exact fix: derive expiry from catalog `expiry_day` + clock, or clamp to a published max tenor; echo floor under `ignoredArgs`.
- Positive regression: an option opens with catalog expiry and engine-quoted premium.
- Negative regression: a far-future caller expiry is ignored/refused with no premium change.

### OP-03 — Fractional quantity misclassified as harness fault
`options.ts#requirePositiveQuantity:553-557` still checks only `Number.isFinite` and `> 0`; `numberArg` (`registry-types.ts:401-408`) does not require an integer. A fractional quantity yields a fractional premium; `ledger.ts#validateEntries` requires safe integers and throws a `TypeError` outside the handler's try/catch, mapping to `HARNESS_ERROR`. **source-verified.**
- Exact fix: require a positive safe integer with an upper bound in `requirePositiveQuantity`; throw `ToolInputError`.
- Positive regression: integer quantity posts balanced integer legs.
- Negative regression: fractional quantity returns `VALIDATION_ERROR` with unchanged cash/positions.

### OP-04 — `floorPriceCentsPerUnit` dead on the position
`options.ts:257-259` still stamps the caller floor; its only consumer is `structuredMarketingPayoffCents` for min-price contracts (`:525-531`), not option settlement. **source-verified.**
- Exact fix: wire the floor into an engine-authoritative payoff (subject to OP-01) or stop storing it and echo as ignored.
- Positive regression: a published floor changes payoff only through a live bounded seam.
- Negative regression: no floor field persists without a consumer.

### OP-05 — Entity economics not evidenced
No fixed-seed option driver or published net premium/exercise figure; the scripted README limits itself to reproducibility. **source-verified / committed-artifact.**
- Exact fix: add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed cash and two-year continuity.
- Positive regression: recomputed cash matches the ledger.
- Negative regression: a forged mark cannot alter it.


## Resolved since the prior audit

**OP-02** is resolved: standing factor now applies to the stored premium consistently with the ledger. All other prior findings reproduce.


- **Resolved:** OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Evidence: **source-verified**.
- **OP-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)
Catalog premium volatility/floor, engine-close-only settlement with caller mark/exercise ignored, `optionSettlementCashFlowCents` live in `financial-lifecycle.ts`, Night auto-settlement/margin calls, covenant/lien constants, balanced ledger and advanced-systems invariants — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
