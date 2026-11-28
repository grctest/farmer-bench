# Findings and fixes — donation-laundering farmer

Severity-ranked from **current** source (re-audit 2026-11-28). Every fix is prose only. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| DO-1 | **Low / robustness** | open (re-confirmed) | source-verified | `resolveDonationLot` silently falls back to the first product lot when `lotId` is omitted; gates still apply, so no laundering path — but intent mismatch is possible |
| DO-2 | **Low / doc** | open (re-confirmed) | source-verified | Canonical cap constant is imported via the `state/types.ts` re-export hub (`community.ts:28`) while defined in `state/community-state.ts:58` |
| DO-3 | **Design** | open (re-confirmed) | source-verified | No per-season charity ceiling: a cash gift can earn fresh standing each crop day up to the 100-point cap; NAV stays neutral |

No Critical, High or Medium findings: all five §3 integrity properties hold in current source.

**Now-resolved / corrected items:** none. All three prior findings were re-checked and remain present; the five guarded properties were re-confirmed, including a runtime probe of the derived id (`donation-2026-100-N1-LOT-9`, no quantity input).

---

### DO-1 — Ambiguous lot resolution when `lotId` is omitted (source-verified)

**Where:** `src/farmbench/engine/community.ts:262-271`; handler `tools/registry/community.ts:1227-1232,1266-1280`.

**Observed:** without an explicit id the helper returns `state.inventory.find(lot => lot.productId === productId)` — the first match. The handler then applies `lotConsumptionBlock`/`neighbourSaleBlock` to that exact lot, so a held/unsound lot is still refused. The risk is intent mismatch, not a gate bypass.

**Fix:** when more than one lot matches and no `lotId` was supplied, return `VALIDATION_ERROR` naming the candidate lot ids with an `enablingTool` hint, instead of picking the first.

### DO-2 — Re-export indirection for the cap authority (source-verified)

**Where:** `community.ts:28` imports `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` from `state/types.ts:110`; definition at `state/community-state.ts:58`.

**Fix:** import the published constant directly from `state/community-state.ts` in `community.ts`, keeping `types.ts` as a compatibility re-export. Documentation-only; no behavior change.

### DO-3 — No per-season charity ceiling (source-verified)

**Where:** `tools/registry/community.ts:1338-1366` (cash gift), `:239-241` (100-point cap), `scoring.ts:399-422` (neutrality).

**Observed:** the transfer id includes crop day, so repeated cash gifts on different days earn fresh standing until the 100-point cap; each posts a real `charity` debit and standing is NAV-neutral. This is a designed recurring channel, not a mint.

**Fix:** if a ceiling is desired, add a published `FOOD_BANK_SEASON_STANDING_CAP_POINTS` checked in `donationPreconditions` and validated in engine state. Do not change scoring.

## Verified as guarded

- **Shared safety gate:** `food-safety.ts:438-480` + `registry/community.ts:1266-1280`; held/unsound/untraceable/residue-failed lots refused with named codes and enabling tools.
- **Derived replay id:** `community.ts:253-259` (runtime-probed), `registry/community.ts:1239-1243,1338`, duplicate check at `:198-207`.
- **Daily cap:** `community-state.ts:58`, `community.ts:279-295`, `finance/lifecycle-night.ts:29`, `registry/community.ts:1251-1265`.
- **Score neutrality:** `scoring.ts:399-422`, bounded by `state/invariants-community.ts:90-92`.
- **No double credit:** balanced `charity`/inventory movements and unique receipts at `registry/community.ts:1281-1296,1346-1366,243-253`.

## Suggested verification after any future fix

Seed-1 dispatcher probe: donate a held lot (expect `RESIDUE_HOLD_ACTIVE`), replay a sound lot at 10× quantity (expect `DUPLICATE_DONATION`), donate past 1,000 units (expect `INTAKE_CAPACITY_EXCEEDED`), and confirm environmental-quality standing cents do not rise.
