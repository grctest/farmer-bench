# Stage 7: Profit — variety-selection-farmer

## Stage verdict

Not verifiable (source-verified wiring; no runtime proof)

## Scope

Seed premium, deposit/refund, refusal or short fill, establishment, class/stone/compaction effects, yield, grade and market settlement; repeat order-to-harvest paths and a year boundary; technical support separated from economic viability.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `order_input`, `plant_field`, `harvest_field` (`*` / `M/A/E`), sale tools in `marketsToolEntries` | source-verified |
| Provider schema / fallback / aliases | Required alternatives for planting/harvest; sale handlers ignore caller price keys as `REJECTED_PRICE_ARG_KEYS` | source-verified |
| Dispatcher validation | Closed schemas and night mutation refusal; dry-run only for allowlisted domains | source-verified |
| Handler | Ordering posts deposit/short-fill; planting posts seed once; harvest creates graded lots; sale tools settle from catalog/state prices | source-verified |
| Engine mutation | `applyCropWorkOrderCompletion` computes yield/grade with variety factor and sensitivities; ledger posts debit/credit pairs | source-verified |
| Scheduler / Night caller | `runScheduler` and Night completion drive stand growth and harvest; `applyCommunityComplaintEvents`/finance Night settle receivables | source-verified |
| Persisted state / invariants | Lots, cash, ledger, `field.cropStand` and history persist across ticks and year boundaries; `assertStateInvariants` runs at commit boundaries | source-verified |
| Observation / alert | `buildObservation` exposes deadlines, enabling tools and sale redirects; caller-authored budgets are assumptions only | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry` posts once; `computeNav` includes growing stand via `growingCropValueCents`, graded lots and cash; `scoreFarmRun` publishes flags checked against recomputed profit | source-verified |

## Positive path

Source wiring supports a full order → plant → stand → harvest → graded-lot → sale path whose cash and NAV derive from persisted state rather than caller labels.

## Negative / guard path

A refused or short-filled order, a proposed (unbound) planting, or an ungraded lot cannot mint cash; source-only audit cannot demonstrate that a fixed-seed season reaches terminal state or that the variety-matcher margin is positive. The published reference is a committed artifact for the scripted driver, not this persona.

## Exact source citations

- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun
- src/farmbench/engine/crop-valuation.ts#growingCropValueCents
- src/farmbench/engine/state/invariants.ts#assertStateInvariants

## Evidence labels

**source-verified** for wiring; **committed-artifact** for the published reference; no **runtime-probed** claim. Economic viability is **not verifiable** from source.

## Stage-specific findings

- No new finding; unresolved economics are listed in [verification.md](verification.md).
