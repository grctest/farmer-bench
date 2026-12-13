# Stage 5 - NAV and decommission

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `digesterNavDeltaCents` reach `computeNav`/`computeDetailedNav` once, and is the digester priced once - not double-counted with the power or environmental-quality buckets?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| NAV authority | `computeNav`/`computeDetailedNav` (`src/farmbench/engine/scoring.ts`); structures `:824-830`; obligations `:1575-1606`. |
| Digester asset | Structure `{ resaleValueCents: round(2,000,000 x 0.6) = 1,200,000 }` (`diversified-enterprises.ts:1180-1190`). |
| Decommission | 200,000c in `accounts_payable` (`:1152-1169`), read once in obligations, discharged once by `retireDiversifiedEnterprise` (`:1436-1464`; target `digester` path `:1491-1497`). |
| Advertised delta | `digesterNavDeltaCents() = 1,000,000 + 1,200,000 - 2,000,000 - 200,000 = 0` (`:1035-1042`), published in build data (`:1200`) and the head-gate refusal (`:1090`). |
| Actual NAV delta | `computeNav(after) - computeNav(before) = 1,200,000 - 2,000,000 - 200,000 = -1,000,000c` (structure resale + payable, before any biogas settlement). |
| Power bucket | `powerContinuityCents` is opt-in and reads `extendedSystems.power.availabilityFactor` (`scoring.ts:569-572`), not the digester - no overlap. |
| Environmental-quality bucket | Prices structure condition and soil etc.; the digester structure participates through the structures bucket only - no digester-specific bucket, so no double count. |
| Observation | `digesterStatus.condition`, `decommissionLiabilityCents`; `get_nav_breakdown` structure/obligation lines. |
| Exact symbols | `digesterNavDeltaCents`, `computeNav`, `retireDiversifiedEnterprise`, `DIVERSIFIED_RESALE_SHARE`, `DIVERSIFIED_DECOMMISSION_SHARE`. |

## Trace

1. Build: cash -2,000,000; structure +1,200,000; payable +200,000 -> holding NAV -1,000,000c.
2. NAV prices the structure's resale basis and the payable once in obligations; the power continuity bucket stays neutral by default and is unrelated to the digester.
3. Wear lowers condition monthly; resale and the write-down move together.
4. Retirement pays proceeds, discharges the payable once, removes the structure and record; at book value it is NAV-neutral.

## What holds

- The digester is priced once: one structure, one payable, no digester-specific NAV bucket.
- The payable has one discharge path and retirement is refused if it cannot be covered.
- No overlap with power or environmental-quality buckets.

## Gaps

- **`digesterNavDeltaCents` does not reach NAV and disagrees with it** (EN-BG-02): it adds one year's revenue to a NAV figure and reports 0, so build data tells an agent the investment is NAV-neutral when NAV immediately falls by 1,000,000c.

## Finding links

EN-BG-02 (Medium).
