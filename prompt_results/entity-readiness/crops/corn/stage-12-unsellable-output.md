# Stage 12 - Unsellable and failed output

## Stage question

When a corn lot fails - severe moisture, sample grade on mycotoxin suspicion, IP off-type or cleanout failure, residue hold, elevator rejection - is there a defined, safe fallback (grade-haircut spot sale, drying/reconditioning, feed/forage diversion, paid disposal) and never a cash mint or a double sale?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Drying (`manage_storage`), donation (`donate`), forage sale (`sell_forage`), refused-lot disposal and the sale tools are registered. |
| Reachable | Pass | source-verified | A rejected corn lot carries its refusal code and enabling tool; drying is available; the disposal authority is reachable from a refusal payload. |
| Executed | Pass | source-verified | `settledLotPriceCents` returns zero payable + a disposal descriptor on a hard refusal; outlets refuse before posting cash. |
| Effective | Pass | source-verified | A refused lot cannot be sold for cash through any outlet; a sample-graded lot sells at the sample haircut; a failed IP lot pays commodity less the 40 c/bu discount. |
| Observable & recoverable | Pass | source-verified | Refusals name `enablingTool` (`manage_storage`, `get_inventory`, `pay_off_lien`, ...) and the disposal cost. |
| Settled & durable | Pass | source-verified | Disposal is once-only, keyed by lot id, posts the cost and removes the lot. |
| Repeatable & economical | Pass (technical) | source-verified | Replay keys and invariants prevent double sale; no runtime probe. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Severe moisture rejects before sale | `elevator.ts:456-511` (`assertLotSaleable`); `sell_spot` `markets-tool-sell-spot.ts:482-507`; `deliver_to_coop` `community.ts:596-608` | source-verified | Wired; enables `manage_storage` / `dry_batch` |
| Sample grade on mycotoxin suspicion | `crop-quality.ts:2637-2674` (`settlementGradeCapForLot`); `drying.ts:856` (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`); `drying.ts:918` (`mycotoxinRiskIndex`) | source-verified | Wired at every grain outlet |
| Grade aging in storage | `crop-quality.ts:2782` (`grainGradeAfterStorageDays`); `market-system.ts:1487-1517` | source-verified | Wired |
| IP off-type / cleanout / isolation gates | `specialty-contracts.ts:1200-1265` (`specialtyIdentityGates`), `:306` (50 m), `:316` (2%), `:246` (cleanout hours) | source-verified | Wired at `settle_specialty_contract` |
| Failed IP lot pays commodity less discount and can be cancelled | `specialty-contracts.ts:361-380`, `failedLotPriceCents`, `contaminationDowngrade` | source-verified | Wired |
| Contract settlement mode and 0.8 fallback | `timing-curves.ts:1102` (`contractSettlementMode`), `:1111` (`CONTRACT_FALLBACK_FACTOR`); applied `crop-completion-harvest.ts:736-747` | source-verified | Corn is not a `CONTRACT_DISCOUNTED_CROP`; factor is 1 for corn |
| Residue screen can hold a lot | `food-safety.ts:198` (`residueTestOutcome`); tool `food-safety-residue-lab.ts:128`; sale hold `markets-tool-sell-spot.ts:413-431` | source-verified | Wired |
| Refused-lot disposal is zero-value with a posted cost | `food-safety.ts:635-652` (`refusedLotDisposal`), `:660` (`disposeRefusedLot`) | source-verified | Wired |
| Donation is a lawful alternative outlet | `community.ts:1346` (`donate`) | source-verified | Registered |
| Forage diversion | `markets.ts:631` (`sell_forage`); `forage.ts` early-cut pricing | source-verified | Registered |
| Reconditioning/drying path exists | `manage_storage` `dry_batch` (`storage.ts:1847-1848`) | source-verified | Wired |
| No caller price can turn a refusal into cash | `market-sale-paths.ts:566-613` (refusal and unsellable guards before any payable price) | source-verified | Wired |
| Invariants prevent negative/duplicate lots | `state/invariants.ts:117` (`assertStateInvariants`), `:742-801`, `:1252-1272`, `:1445-1447` | source-verified | Wired |

## Full trace

- Public tool: any sale outlet (`sell_spot`, `sell_direct`, `deliver_to_coop`, `settle_specialty_contract`), plus recovery tools (`manage_storage` dry_batch, `donate`, `sell_forage`).
- Schema/registration/availability: one registration each; exported schemas (`registry.ts:844`); state filter (`registry.ts:747`).
- Handler: sale handler builds the gate payload, calls `settledLotPriceCents`; on a refusal it returns the code and the disposal descriptor before cash moves (`market-sale-paths.ts:583-613`).
- Engine mutation: none on refusal; on a sample-grade sale the lot is consumed at the discounted quote; on disposal `disposeRefusedLot` removes the lot and posts the disposal cost once.
- Scheduler/Night: residue and grade state persist; storage Night can worsen a lot toward sample.
- Observation: refusal payloads with `enablingTool` and `disposalCostCents`; storage status.
- Ledger/NAV: a zero-payable refusal posts nothing; disposal posts its cost; a sample sale posts reduced revenue.
- Invariants: settlement replay keys, lot id uniqueness and safe-integer quantities.

## Source-verified specifics

- The severe-moisture gate uses one shared descriptor from every outlet, so a wet corn lot cannot be routed to a channel that skips the 22% rejection (`elevator.ts:417-432`).
- A hard quality refusal returns `priceCentsPerUnit: 0` with `refusal` and `disposal`, and the unsellable guard also zeroes a lot with no market quote - a booked lot value cannot resurrect it (`market-sale-paths.ts:595-613`).
- The IP failure path is explicit: a failed lot is downgraded (`contaminationDowngrade`) and priced at commodity less the published discount; the contract can be cancelled. The `corn_early` variety is blocked from the `ip_corn` SKU alias unless the off-type sample passes (`specialty-contracts.ts:1213-1222`).
- **Corn is not a contract-discounted crop**, so `CONTRACT_FALLBACK_FACTOR = 0.8` does not apply to it: `contractSaleMode('corn', ...)` returns `contract`, and `contractSettlementMode('corn', hasContract)` returns `contract` either way (`timing-curves.ts:1082-1109`). The prompt's stage-12 expectation that corn uses the fallback is prompt drift; the actual corn fallback is spot at grade plus drying/disposal.

## Gaps

- No single "divert to livestock feed" action for a grain corn lot was found; the available diversions are donation, forage sale and paid disposal. This is a coverage observation, not an impossibility: `donate` and `sell_forage` are reachable.
- No runtime probe.
