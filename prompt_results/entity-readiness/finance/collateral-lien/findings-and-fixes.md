# Collateral and lien - findings and fixes

Counts: **Critical 0, High 0, Medium 2, Low 2.** Source-verified against current `src/`. Runtime not re-probed. Enhancement pass: **High 1** added (NEW-01); original counts kept above.

---

## LIEN-A1 - Blocked-sale notice points at `release_lien`, but payoff is required first

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/lender.ts:824` (guard enabling tool `pay_off_lien`); `src/farmbench/engine/observe-alerts.ts:3281` (`SALE_REQUIRES_LIEN_RELEASE: 'release_lien'`); `src/farmbench/tools/registry/finance-credit.ts:889-898` (`release_lien` returns `PAYOFF_REQUIRED` with `pay_off_lien`).
- **Why it matters:** The agent is told to use a tool that will refuse until it performs a different, undiscoverable step. This is material agent friction on the central lien loop.
- **Exact fix:** Map `SALE_REQUIRES_LIEN_RELEASE` to `pay_off_lien` (or a read tool that reports both steps). Ensure every sale outlet that overrides the guard's enabling tool also uses `pay_off_lien` until `hasLienPayoff` is true, then `release_lien`.
- **Positive regression:** Pledge a lot, attempt a sale; assert the notice names `pay_off_lien`; pay off and release; assert the sale then succeeds.
- **Negative regression:** Attempt `release_lien` without payoff; assert `PAYOFF_REQUIRED` and no release marker is written.
- Re-verified: `engine/lender.ts:824` (guard returns `enablingTool: 'pay_off_lien'`), `engine/observe-alerts.ts:3281` (`SALE_REQUIRES_LIEN_RELEASE: 'release_lien'`), `tools/registry/finance-credit.ts:889-898` (`PAYOFF_REQUIRED` names `pay_off_lien`) (source-verified).

---

## LIEN-A2 (Medium -> Medium, corrected field detail) - `whatIf` lender readout echoes caller rate inputs as top-level fields

- **Correction (enhancement pass):** the caller-influenced top-level fields are `rating`, `standingBand` and `guarantee` (via `extras` at `tools/registry/finance.ts:1422-1424`, `:1462-1464`), plus `lineLimit`/`rollover`/`reviewWindowOpen` derived from caller `tierCapCents`/`day` (`:1315`, `:1325`, `:1394`, `:1421`). Top-level `rateBps` at `:1474-1478` is **not** caller-influenced: it is computed from the persisted rating. The original text below overstates `rateBps`; the fix target is the `rating`/`standingBand`/`guarantee`/`lineLimit` fields.
- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/finance.ts:1326-1336` (caller `rating`, `guaranteePct`, `baseRateBps`), `:1355-1364` (`lenderReadoutExtras`), `engine/lender.ts:1300-1315` (extras priced from those inputs).
- **Why it matters:** A caller can make the readout show a favourable rate/guarantee that is not recorded. The response is marked hypothetical overall, but individual top-level fields are not labelled, so downstream consumers may treat them as real.
- **Exact fix:** Keep hypothetical values under a single `whatIfInputs` object and leave top-level `rateBps`/`guarantee` populated only from persisted state; or ignore caller `rating`/`baseRateBps`/`guaranteePct` entirely and require a separate simulation tool.
- **Positive regression:** Call with `whatIf: true, baseRateBps: 1`; assert top-level rate equals the persisted rate and the hypothetical value appears only in the labelled hypothetical block.
- **Negative regression:** Without `whatIf`, the readout must be identical to the recorded section.
- Re-verified: `tools/registry/finance.ts:1304-1337` (caller inputs), `:1355-1364` (`lenderReadoutExtras`), `engine/lender.ts:1280-1315` (extras priced from caller inputs) (source-verified).

---

## LIEN-L1 - Alias tools lack fallback argument keys

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/finance-credit.ts:1336-1359`; `src/farmbench/tools/input-schema-fallbacks.ts` contains no `record_collateral_pledge` or `record_lien_release` entries.
- **Why it matters:** Aliases accept fewer key spellings than their canonical handlers, so `collateral_id`/`loan_id` may be rejected on the alias even though the handler reads them.
- **Exact fix:** Add `record_collateral_pledge: ['collateralId', 'collateral_id', 'loanId', 'loan_id']` and `record_lien_release: ['collateralId', 'collateral_id', 'loanId', 'loan_id']`.
- **Positive regression:** Call the alias with snake_case keys; assert it reaches the same handler result as the canonical tool.
- **Negative regression:** An unknown key is still rejected/ignored as before.
- Re-verified: `tools/registry/finance-credit.ts:1336-1359` registers both aliases through `creditAliasInvoke` (`:98-108`), which forwards to the canonical handler; `tools/input-schema-fallbacks.ts` has no entry for either alias name (source-verified).

---

## LIEN-L2 - Sale-outlet count drift in the prompt

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `rg 'lienSaleGuard\('` finds 17 direct production call sites plus `fishLienSaleGuard` at `src/farmbench/tools/registry/crop-animal-expansion.ts:674`; the prompt says "16 sale call sites" / "17 guarded".
- **Why it matters:** Enumeration is informational; a wrong count can hide a newly added outlet from a future auditor.
- **Exact fix:** Record the enumeration in `lat.md` with file:line and update it when outlets are added.
- **Positive regression:** A test enumerating guard call sites matches the documented list.
- **Negative regression:** No unguarded outlet is introduced.
- Re-verified: `grep 'lienSaleGuard\\('` finds 17 direct production call sites plus `fishLienSaleGuard` at `tools/registry/crop-animal-expansion.ts:674` (source-verified). The direct sites are `markets.ts:176,695,929`, `markets-tool-sell-spot.ts:231`, `markets-specialty.ts:951`, `market-channels.ts:742`, `manure.ts:86`, `machinery.ts:1471`, `machinery-auction.ts:177,412`, `logistics.ts:1448`, `leases.ts:1008`, `structures.ts:176`, `diversification.ts:89`, `perennial-blocks.ts:1058`, `marketing-contracts.ts:1129`, `market-system.ts:1425`.

---

## New findings (enhancement pass)

## NEW-01 (High, source-verified) - A released collateral id can be re-pledged and sold without a new payoff

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/lender.ts:631-651` (`isCollateralPledged`/`recordCollateralPledge`), `:766-784` (`recordLienRelease`), `:692-706` (`hasLienPayoff`/`recordLienPayoff`), `:815-825` (`lienSaleGuard`); `src/farmbench/tools/registry/finance-credit.ts:811-829` (`pledge_collateral` re-record path).
- **Why it matters:** a pledge marker is never removed, and release/payoff artifacts are permanent. After one pledge -> payoff -> release cycle, pledging the same collateral id again is a no-op on the marker set (`alreadyPledged: true`), but `lienSaleGuard` still sees the old `lien_release:<id>` and allows the sale. `release_lien` also succeeds again from the stale payoff artifact. Collateral ids are reused across years for grain lots and stable for structures, so a new pledge can silently inherit an old release. This defeats the central "no sale without lender consent" gate.
- **Exact fix:** make the marker cycle-scoped (include the pledge sequence or loan id in the payoff/release keys), or clear `lien_payoff:<id>`/`lien_release:<id>` when a new pledge is recorded, or forbid re-pledging an id while stale release artifacts exist and require a fresh payoff. Add a `hasLienReleaseSincePledge` derivation used by both the guard and `release_lien`.
- **Positive regression:** pledge id X, pay off, release, sell or retire X; later pledge X again; a sale attempt is refused with `SALE_REQUIRES_LIEN_RELEASE` until a new payoff and release are recorded.
- **Negative regression:** within one pledge cycle, a released X still sells; a never-pledged X still sells; `release_lien` without a payoff still returns `PAYOFF_REQUIRED`.

---

## Enhancement pass summary

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

| ID | Original severity | Disposition | Note |
|----|-------------------|-------------|------|
| LIEN-A1 | Medium | Confirmed | Notice map still points at `release_lien` while the guard and release tool require `pay_off_lien` first. |
| LIEN-A2 | Medium | Corrected | Caller echo is in top-level `rating`/`standingBand`/`guarantee` (and `lineLimit`/`rollover`), not `rateBps`; severity unchanged. |
| LIEN-L1 | Low | Confirmed | Alias tools still lack fallback arg keys. |
| LIEN-L2 | Low | Confirmed | 17 direct guard sites plus the fish wrapper; prompt count drift. |
| NEW-01 | High | New | Stale release/payoff artifacts survive a re-pledge, so the sale guard can be bypassed. |

Counts: **3 confirmed / 1 corrected / 0 invalidated / 1 new**. Proposed fixes do not collide with each other: LIEN-A1 changes only the notice map, LIEN-A2 only the readout shape, LIEN-L1 only fallback keys, and NEW-01 changes the marker lifecycle (a fix for NEW-01 should not be combined with a naive "delete the pledge marker on release" without checking the idempotency tests in LIEN-A1's negative regression).
