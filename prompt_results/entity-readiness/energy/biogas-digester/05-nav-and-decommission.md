# Stage 5 — NAV and decommission

Question: does `digesterNavDeltaCents` reach `computeNav`/`computeDetailedNav` once, is the digester double-counted with power or environmental-quality buckets, and is decommission booked and discharged once?

## Result

**Partially functional (source-verified).** NAV prices the structure once through `structures` and the liability once through `accounts_payable`/`obligations`; decommission is booked once and discharged once at retirement. The advertised `digesterNavDeltaCents()` does **not** reconcile with `computeNav` (F-BG-01). No double counting with the power-continuity or environmental-quality buckets.

## Evidence matrix

| Check | Detail | Exact source | Evidence class |
|---|---|---|---|
| Structure NAV | `structureNavBasisCents` prices `structure.resaleValueCents` (1,200,000¢ at build, condition-scaled) inside the `structures` bucket | `scoring.ts:458-463`, `884-893`, `847-956` | source-verified |
| Liability NAV | decommission payable in `accounts_payable` is included once in `outstandingObligationsCents` → `obligations` bucket | `scoring.ts:1671-1690`, `941-947` | source-verified |
| Structural condition write-down | `environmentalQualityBreakdown` prices `structureWriteDownCents` for structures below full condition; at condition 100 it is 0, so no double count with `structures` | `scoring.ts:597-607` | source-verified |
| Power-continuity bucket | `powerContinuityCents` only scales `automationCapitalCents(state)` from `extendedSystems.power.availabilityFactor`; it never touches digester structures | `scoring.ts:710-717`; `power-system.ts:231-263` | source-verified |
| Opt-in producer | `applyPowerAvailabilityBucket` derives the factor from `extendedSystems.power` only when `runConfig` enables the bucket | `power-system.ts:252-263` | source-verified |
| Advertised delta | `digesterNavDeltaCents() = 1,000,000 + 1,200,000 − 2,000,000 − 200,000 = 0` | `diversified-enterprises.ts:1297-1306` | source-verified |
| Actual build delta | immediately after build `computeNav` drops 1,000,000¢ (cash −2,000,000, structures +1,200,000, obligations +200,000) | `scoring.ts:847-956`; `diversified-enterprises.ts:1388-1448` | source-verified |
| Actual one-season delta | after build + settle + apply, NAV changes by −handlingCost − consumedDigestateValue (at 100 head: at least −1,000¢; −3,000¢ if the 1,000 kg lot is fully applied) | `diversified-enterprises.ts:1513-1614`, `1871-1913`; `scoring.ts:847-956` | source-verified (defect F-BG-01) |
| Decommission booking | `decommission-book:<lifecycle>` once key; losses debit 200,000 / accounts_payable credit 200,000 | `diversified-enterprises.ts:1404-1422`, `526-530` | source-verified |
| Decommission discharge | `retireDiversifiedEnterprise(state, clock, 'digester')` pays payable once behind `decommission-discharge:<lifecycle>`, removes the structure, clears `digesters` | `diversified-enterprises.ts:1640-1818`; `diversification.ts:700-799` | source-verified |
| Retirement gate | `INSUFFICIENT_FUNDS` when cash + resale proceeds < payable; lien gate `SALE_REQUIRES_LIEN_RELEASE` | `diversified-enterprises.ts:1665-1703` | source-verified |
| Retention of id | `nextDiversifiedAssetId` + lifecycle key bind each installation to id + install stamp + capital | `diversified-enterprises.ts:540-551`, `554-569` | source-verified |
| Invariants | `assertDiversifiedState` bounds digester fields; ledger balanced; cash equals finance | `invariants-extra.ts:355-389`; `state/invariants.ts` hub | source-verified |

## NAV reconciliation (source arithmetic)

Start: cash C, no digester. NAV = C.

- Build: cash −2,000,000; structures +1,200,000; obligations +200,000 → Δ = **−1,000,000**.
- Settle (100 head → 1,000 kg): cash +(1,000,000 − 2,000 − 1,000) = +997,000; inventory +2,000 → Δ = **+999,000**.
- Apply all 1,000 kg: inventory −2,000 → Δ = **−2,000**.
- Total one-season Δ = **−3,000¢**.

`digesterNavDeltaCents()` returns **0**. Its `buildDigester` response exposes that constant as `navDeltaCents`, which is materially at odds with both the immediate (−1,000,000¢) and the full-season (−handling − write-down) `computeNav` change. Fix and regression scenarios are in F-BG-01.

## Decommission life-cycle (source-verified)

1. Build posts the 200,000¢ payable once (once key), so NAV carries it from day one.
2. `retire_enterprise` with `target:'digester'` (tool order 137, hand-written closed schema declaring `target`, `enterpriseId`, `enterprise`, `id`) calls `retireDiversifiedEnterprise`.
3. Proceeds = `structure.resaleValueCents` (condition-adjusted once, no second haircut); retirement books the proceeds and discharges the payable once; the structure and digester record are removed together.
4. No unattributed payable survives; a second retire returns `NOT_FOUND`.

No runtime probe was executed; every claim is source-verified.