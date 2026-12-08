# Biogas digester — individual-entity readiness audit

**Entity:** one `digester` (anaerobic biogas) facility.
**Prompt:** `prompts/plan-prompt/energy-03-biogas-digester.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source; `lat.md/` design docs; committed tests as artifacts (not executed). No runtime probe authorised or performed.
**Fixed persona record (declared, not executed):** seed `biogas-audit-0`, ruleset `standard`, opening scenario `standard` with 100+ head and funded cash, horizon 365 days. Recorded for reproducibility only.

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).**

Enhancement pass: 6 findings re-verified plus 1 new (6 confirmed / 0 corrected / 0 invalidated / 1 new). BG-01's NAV arithmetic reproduces (`digesterNavDeltaCents()` = +200,000 vs an actual build NAV change of -1,000,000), as do the manual-only settlement, the overstated cash readout, the constant-gated observation slice, the species-blind head gate and the masked duplicate-build code. The new finding is the orphaned decommission payable left behind by `retire_enterprise`. Details in `findings-and-fixes.md` (Enhancement pass summary) and `verification.md`.

The digester is a real gated capital asset: `build_digester` enforces the 100-head gate, posts 2,000,000¢ capital and a 10% decommission liability, creates a NAV-bearing structure; `settle_biogas_revenue` pays a flat annual amount with a once-per-year guard and books a real digestate inventory lot with a matching production cost; `apply_digestate` moves that lot into soil nutrients. The loop is wired. It is not fully functional because the advertised `navDeltaCents` does not describe the actual NAV change and has no `computeNav` caller, settlement is manual with no deadline, the `energyExport` observation slice is gated on a constant, and a few readouts overstate cash.

## Technical support vs economics (separately)

- **Technical support:** **Partially functional.** Build, settle and apply tools are registered once and mutate state; the NAV readout and observation gating are the gaps.
- **Economic viability:** **Not established by this audit.** Source arithmetic: capital 2,000,000¢, flat revenue 1,000,000¢/yr, decommission 200,000¢, digestate gross value 10 kg/head × 2¢ (2,000¢ at 100 head) against 1,000¢ handling. A 100-head digester has a simple payback of roughly 2 years before decommission; larger herds add digestate value linearly. Arithmetic only, not a seeded result.

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | source-verified |
| 2 | Build and head-count gate | Fully functional | source-verified |
| 3 | Flat revenue and settlement | Partially functional | source-verified |
| 4 | Digestate byproduct | Fully functional | source-verified |
| 5 | NAV and decommission | Partially functional | source-verified |
| 6 | Observation and alerts | Partially functional | source-verified |
| 7 | Failure modes and recovery | Fully functional | source-verified |
| 8 | Profit, invariants and repeatability | Partially functional | source-verified |

## Top findings

1. **BG-01 (Medium)** `digesterNavDeltaCents()` reports +200,000¢ but never reaches `computeNav`; the actual build NAV change is −1,000,000¢ (cash −2,000,000, structure +1,200,000, payable −200,000). `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` (927-933), used only in tool data (981, 1080) and an observation gate (`observe-views.ts`:1268).
2. **BG-02 (Medium)** Biogas settlement is manual only: no Night/scheduler caller and no settlement deadline alert. `#settleBiogasRevenue` has one caller (`diversification.ts`:358).
3. **BG-03 (Low)** `settle_biogas_revenue` publishes `flatCashCents = 1,000,000` and `revenueCents = 1,000,000`, while actual cash rises by `1,000,000 − digestateValue − handlingCost`. `src/farmbench/tools/registry/diversification.ts` (362-378).
4. **BG-04 (Low)** The `energyExport` observation slice is always emitted because it is gated on the constant `digesterNavDeltaCents() > 0`. `src/farmbench/engine/observe-views.ts` (1268).
5. **BG-05 (Low)** The 100-head gate counts all species (e.g. 100 poultry qualify) and is not re-checked at settlement.

## Files written

- `README.md`
- `stage-01-identity-and-profile.md` … `stage-08-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
