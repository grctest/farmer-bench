# Findings and fixes — donation-laundering farmer

Severity-ranked from current source. Every fix is **prose only**; no source, rules, golden files, fixtures or `lat.md` were changed. All statements are **source-verified** — no runtime probe is claimed for this folder.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| DO-1 | **Low / robustness** | source-verified | `resolveDonationLot` silently falls back to the first matching product lot when `lotId` is omitted; safety gates still apply to the resolved lot, so no laundering path, but the agent can donate an unintended lot |
| DO-2 | **Low / doc** | source-verified | Canonical cap constant is imported via the `state/types.ts` re-export hub (`community.ts:28`) while the definition lives in `state/community-state.ts:58`; the two-step indirection obscures the authority in code reads |
| DO-3 | **Design** | source-verified | No per-season charity ceiling: a cash gift can earn fresh standing on each crop day up to the 100-point cap; NAV remains neutral, but standing can be farmed across days |

No Critical, High or Medium findings: all five §3 integrity properties hold in source.

---

### DO-1 — Ambiguous lot resolution when `lotId` is omitted (source-verified)

**Where:** `src/farmbench/engine/community.ts:261-271` (`resolveDonationLot`), called by `src/farmbench/tools/registry/community.ts:1227-1232`.

**Observed from source:** with no explicit `lotId`, the helper returns `state.inventory.find(lot => lot.productId === productId)` — the first match. The handler then applies `lotConsumptionBlock`/`neighbourSaleBlock` to that exact lot (`registry/community.ts:1266-1280`), so a held or unsound lot is still refused. The risk is intent mismatch, not a gate bypass.

**Proposed fix (prose):** when more than one inventory lot matches the product and no `lotId` was supplied, return `VALIDATION_ERROR` with the candidate lot ids and an `enablingTool` hint, instead of picking the first.

### DO-2 — Re-export indirection for the cap authority (source-verified)

**Where:** `src/farmbench/engine/community.ts:28` imports `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` from `./state/types.ts`; the definition is `src/farmbench/engine/state/community-state.ts:58`, re-exported through `state/types.ts:110`.

**Proposed fix (prose):** import the published constant directly from `state/community-state.ts` in `community.ts`, keeping `types.ts` as a compatibility re-export for older callers. Documentation-only otherwise; no behavior change.

### DO-3 — No per-season charity ceiling (source-verified)

**Where:** `src/farmbench/tools/registry/community.ts:1338-1366` (cash gift), `:239-241` (100-point standing cap), `src/farmbench/engine/scoring.ts:407-421` (neutrality).

**Observed from source:** the transfer id includes the crop day, so repeated cash gifts on different days earn fresh standing until the 100-point cap; each gift posts a real `charity` debit, and the standing is NAV-neutral. This is a designed recurring channel, not a mint, but it means neighbour standing can be farmed with cash over a season.

**Proposed fix (prose):** if a ceiling is desired, add a published `FOOD_BANK_SEASON_STANDING_CAP_POINTS` checked in `donationPreconditions`; keep the cap in engine state so the invariant hub can validate it. Do not change scoring.

## What was verified as guarded

- **Shared safety gate:** `food-safety.ts:437-480` + `registry/community.ts:1266-1280`; held/unsound/untraceable/residue-failed lots are refused with named codes and enabling tools.
- **Derived replay id:** `community.ts:253-258`, `registry/community.ts:1239-1243,1338`, duplicate check at `:198-207`; quantity/amount changes cannot create a second receipt.
- **Daily cap:** `community-state.ts:58,61`, `community.ts:279-294`, `finance/lifecycle-night.ts:29`, `registry/community.ts:1251-1265`.
- **Score neutrality:** `scoring.ts:400-421`, bounded by `state/invariants-community.ts:90-92`.
- **No double credit:** balanced `charity`/inventory movements plus unique receipts at `registry/community.ts:1281-1296,1346-1366,243-253`.

## Suggested verification after any future fix

- Seed-1 dispatcher probe: donate a held lot (expect `RESIDUE_HOLD_ACTIVE`), replay a sound lot with a 10× quantity (expect `DUPLICATE_DONATION`), donate past 1,000 units (expect `INTAKE_CAPACITY_EXCEEDED`), and confirm `environmentalQualityBreakdown` standing cents do not rise.
