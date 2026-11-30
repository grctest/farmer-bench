# Stage 3: spot checks (acreage-report spot-check, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Effective | `fsaPlantedAcresForCrop`, `acreageSpotCheck`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | `engine/programs.ts:870,1399`, tolerance 5% | standing/history/base-acre precedence | source-verified |
| Executed | `postFsaArcPlc` | `engine/programs.ts:1260-1262` | withheld-payment notice on divergence | source-verified |
| Observable | preview and Night truth | `engine/fsa.ts:88-95` (`acreageSpotCheck`), `finance.ts:1287` (`get_fsa_payment`) | same helper, identical result | source-verified |
| Recoverable | within-tolerance filing | `acreageSpotCheck` rounding | non-destructive payment | source-verified |

## Trace

On the Day-215 payment pass, `postFsaArcPlc` reads `fsaPlantedAcresForCrop` (standing crop → same-year field history → base-acre fallback) and applies the 5% `acreageSpotCheck` tolerance; over/under-filing withholds payment with a notice naming the acreage deadline. Preview (`get_fsa_payment`) and Night settlement call the **same helper**, so they cannot disagree. Zero-planted and harvested/leased-acre evidence are handled by the same state-derived path. The only gap is that the **filing** tool does not itself surface the verdict (A-03); a preview is available via `get_fsa_payment`.

Finding link: [A-03](../findings-and-fixes.md#a-03--acreage-filed-acres-are-caller-supplied-at-filing-and-only-checked-against-state-at-payment).

## Renewal (current source)

Renewed 2026-11-30: spot-check truth is live via `fsaPlantedAcresForCrop`/`acreageSpotCheck`; preview only through a read tool. Current symbols: `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`. Historical stage analysis above is retained.
