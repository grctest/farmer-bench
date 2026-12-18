# Stage 6 — Related controls

Question: trace `claimPayoutCents` and `settleEnergyContracts` through their live callers as at-most-once comparators. They are not the lens seam, but they show whether the ecosystem settlement pattern is the house style or an outlier.

## A. `claimPayoutCents` (non-crop insurance)

Helper: `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` (lines 118–149). It returns 0 when `alreadySettled === true`, when the notice window is missed, or when the policy is inactive; otherwise it applies coinsurance and deductible through `deductiblePayoutCents`.

Live callers (both in `src/farmbench/tools/registry/insurance.ts`):

1. **Read/preview** `get_non_crop_insurance` (tool at line 1109) → `claimPayoutCents` at line 1192. Before the call it derives `settledKey = nonCropSettledClaimKey(policyId, evidence.reference, yearIndex)` and `alreadySettled = isNonCropClaimSettled(state.programsState?.funds, ...)` (lines 1181–1191) and passes both into the helper. The preview therefore reports zero after a settled claim.
2. **Settle** `claim_non_crop_loss` (tool at line 1442) → `claimPayoutCents` at line 1577. This call does not pass `alreadySettled`, but the handler returns `ALREADY_FILED` before pricing when `funds[settledKey] > 0` (lines 1547–1564). On payment it posts `cash` debit / `other_income` credit and writes `[settledKey]: 1` plus a claim-count increment in the same returned state (lines 1608–1645).

Marker helpers: `nonCropSettledClaimKey` (lines 374–380), `isNonCropClaimSettled` (lines 388–397). The marker is keyed by policy, state-derived loss reference and year, so a replayed claim on the same evidence pays zero; a different reference for the same incident would be a different key, which is why the reference must come from `deriveNonCropLossCents` (comment at lines 371–373).

Assessment: **at-most-once works**, with the same shape as ecosystem settlement (derived key + persisted marker + early return). It is slightly weaker than the ecosystem path because the ledger posting carries no once key; the marker and the posting are written in one atomic tool result, so a retry cannot repost. The preview and settle paths agree on the marker semantics (`> 0`).

## B. `settleEnergyContracts` (diversified enterprises)

Engine: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (lines 896–1080). Live caller: the `settle_energy_contracts` tool (`src/farmbench/tools/registry/diversification.ts`, order 132, phase `M/A/E`), which prices the season's solar/wind resource from state weather and calls the engine (lines 261–296). `lat.md/enterprise-economics.md#Diversified enterprises` line 63 names it "the single kWh authority".

Mechanics:

- `due` filters sites where `lastSettledYearIndex !== clock.yearIndex` **and** no `energySettlementOnceKey(site, yearIndex)` exists (lines 902–910; key at lines 507–513).
- It refuses before the published settlement day (`NOT_DUE`, `ENERGY_SETTLEMENT_DAYS`), so day-1 hindsight cannot bank a season of weather.
- It posts one balanced `cash`/`other_income` entry per site-year with that site's once key (lines 990–1013), then writes `lastSettledYearIndex` and the settled weather readings (lines 1035–1055).
- Only the contracted on-farm share is cashed here; the exported share is credited to the power-export meter and settled by `settle_power_export`/`sell_power_export` under `powerExportSettlementOnceKey` (`src/farmbench/engine/power-system.ts`, lines 620–626, 632+), so the same kWh is not paid twice. The tool pair is at `src/farmbench/tools/registry/diversification.ts`, orders 132.4/132.5.

Assessment: **the strongest of the three patterns** — due filter checks both the marker and the ledger once key before computing, and the marker is written only after the once-keyed posting. It has no "notice without posting" hole because it never announces a settlement it did not make.

## Comparison table

| Control | Derived key | Persisted marker | Pre-check before post | Notice only on real post |
|---|---|---|---|---|
| Ecosystem explicit | field-year once key | typed marker + note | yes (marker + key) | no notice at all |
| Ecosystem lifecycle Night | field-year once key | typed marker + note | marker only, **not** the key | **no** |
| Ecosystem sweep Night | field-year once key | typed marker + note | yes | yes |
| Non-crop claim | policy/reference/year marker | funds marker | yes | yes |
| Energy contract | site-year once key | `lastSettledYearIndex` | yes | n/a |

## Fixes

- Bring the ecosystem lifecycle pass up to the energy pattern: pre-check the once key, and only emit the notice/marker when the posting actually happened (F-04).
- Consider giving the non-crop claim posting a once key for symmetry; not required while the tool result is atomic.
