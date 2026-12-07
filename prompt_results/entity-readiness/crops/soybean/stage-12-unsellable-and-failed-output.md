# Stage 12 - Unsellable and failed output

**Stage question.** When a soybean lot fails the 18% severe-moisture gate, draws a sample grade on mycotoxin/sprout suspicion, loses its food-grade/high-oleic contract on off-type or cleanout failure, or is rejected at the elevator, is the fallback defined - a spot sale at a grade haircut, a contract fallback when no buyer is signed, drying or reconditioning where a path exists, diversion to feed/crush or manure, and a hard stop where nothing can be sold rather than a cash mint - and do `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds and `assertStateInvariants` together prevent a rejected lot from becoming cash or a graded lot from being sold twice? Can a caller label bypass the specialty identity gates?

**Path reality.** The refusal and fallback machinery is shared by every outlet and does not depend on how the lot was produced.

**Verdict: Fully functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Refusal codes and enabling tools are returned by the sale tools; disposal tools exist for refused produce/flower. |
| Reachable | Pass | source-verified | A wet or sample lot reaches the gates on any outlet. |
| Executed | Pass | source-verified | The gates run before any cash or inventory mutation. |
| Effective | Pass | source-verified | A rejected lot pays zero; a sample lot pays the sample discount; `settledLotIds` and lot consumption stop double settlement. |
| Observable & recoverable | Pass | source-verified | `ELEVATOR_REJECTED` names `manage_storage action=dry_batch`; `IDENTITY_GATES_FAILED` names `sample_lot`; `SALE_REQUIRES_LIEN_RELEASE` names `pay_off_lien`. |
| Settled & durable | Pass | source-verified | Refusals leave state untouched; successful sales post once. |
| Repeatable & economical | Pass | source-verified | Deterministic gates over persisted state. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Severe-moisture disposition | `src/farmbench/engine/elevator.ts:391-414` (`elevatorMoistureDisposition`) | source-verified | Confirmed |
| Every outlet runs the shared gate | `elevator.ts:456-514` (`assertLotSaleable`); spot, direct (`market-channels.ts:739`), specialty (`markets-specialty.ts:932`), co-op (`community.ts:596-613`), haul/settle (`logistics.ts:1437`) | source-verified | Confirmed |
| A rejected lot returns zero payable with an enabling tool | `markets-tool-sell-spot.ts:482-507`; `markets-specialty.ts:932-951` | source-verified | Confirmed |
| Sample grade on mycotoxin risk | `drying.ts:918-962`, `:970-...` (`effectiveGradeForLot`), `market-sale-paths.ts:481-520`; grade cap `crop-quality.ts#settlementGradeCapForLot` | source-verified | Confirmed |
| Sample grade still sells, at the sample discount | `market-sale-paths.ts:559-565` (grade-adjusted market price), `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified | Confirmed - a downgrade, not a dead end |
| Storage can force sample grade over time | `crop-quality.ts:2782-2808` (`grainGradeAfterStorageDays`) | source-verified | Confirmed |
| Contract settlement mode and 0.8 fallback | `src/farmbench/engine/timing-curves.ts:1102-1111` (`contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`) | source-verified | Confirmed |
| Soybean IP programmes take 0.8 only when programme-labelled and unsigned | `timing-curves.ts:1114-1137` (`ipBackedContractFactor`), applied at `crop-completion-harvest.ts:734-747` | source-verified | Confirmed |
| Speciality identity gates fail closed | `src/farmbench/engine/specialty-contracts.ts:1200-1267` (`specialtyIdentityGates`), `:1269-1275` (`specialtyIdentityFailures`) | source-verified | Confirmed |
| Identity failure pays zero at the specialty outlet | `markets-specialty.ts:1163-1232` (`IDENTITY_GATES_FAILED`, `settlementCents: 0`) | source-verified | Confirmed |
| Caller grade/programme/passedSpec labels are ignored | `markets-specialty.ts:1358-1372`; `specialty-contracts.ts` doc at `:1195-1199` | source-verified | Confirmed |
| A signed contract cannot settle the same lot twice | `markets-specialty.ts:1036-1042` (`contract.settledLotIds` -> `ALREADY_SETTLED`) | source-verified | Confirmed |
| Elevator receipts are replay-keyed | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` (documented in [[marketing-channels]]); `hasHaulReceipt` (`crop-haul.ts`) | source-verified | Confirmed |
| Residue/traceability holds block a lot | `sell-spot.ts:413-432` (`lotConsumptionBlock` with `requireTraceability`), `markets.ts:929-951` | source-verified | Confirmed |
| Caller price cannot mint on a refusal | `market-sale-paths.ts:583-613` (refusal returns price 0 and a disposal fallback) | source-verified | Confirmed |
| Refused produce/flower disposal is costed, not cash | `src/farmbench/tools/registry/market-channels.ts:150-...` (`disposeRefusedLotForForcedSale`) | source-verified | Confirmed; soybean has no diversion/disposal outlet
| Invariants run after every tick | `src/farmbench/engine/state/invariants.ts:117-...` (`assertStateInvariants`), called at `src/farmbench/engine/tick.ts:116-118` | source-verified | Confirmed |

## End-to-end trace

- **Public tools:** `sell_spot`, `sell_direct`, `deliver_to_coop`, `settle_elevator`, `settle_specialty_contract`, `manage_storage`.
- **Schema / registration / availability:** registry entries; `sell_spot` Evening-only.
- **Handler:** each validates the shared refusal chain (ornamental -> severe moisture -> mycotoxin grade -> contract refusal -> lien -> residue hold) before touching cash.
- **Engine mutation:** none on refusal; on success the lot is consumed and cash/receivable posted.
- **Scheduler / Night:** limit-order fills and forward settlement apply the same gates (`market-system.ts:1373-...`).
- **Observation:** refusal `code`, `reason`, `enablingTool`, `settlementCents: 0`.
- **Ledger / NAV:** zero on refusal; the refused lot stays in inventory and NAV until dried or downgraded.
- **Invariants:** quantity, value and wet-clock checks after every tick.

## Source-verified specifics

- A wet soybean lot is not destroyed: it is refused at sale, the bin-full/queue path keeps it in inventory, and drying (`manage_storage action=dry_batch`) is the documented recovery.
- The 0.8 fallback for IP soybean is applied at harvest only to a lot whose field carries a programme identity and which has no open contract; commodity soybean keeps factor 1 (`ipBackedContractFactor` returns 1 for `programmeId === undefined`).
- `settledLotPriceCents` refuses an unquoted/unsellable crop to zero and attaches a disposal fallback; a booked lot value cannot turn a zero quote into cash (`market-sale-paths.ts:595-613`).

## Gaps

- **Low (SBA-07):** the programme crop-scope hole is an identity-gate weakness, not a cash mint: the approved-SKU gate still fails a lot whose seed chain is not the programme SKU.
- **Low:** there is no feed/crush diversion for a failed soybean programme lot (only canola has one, `markets-specialty.ts:1164-1218`); the agent must re-sell it through spot or food hub.
