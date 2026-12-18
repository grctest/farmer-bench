# Stage 4: Single grade gate

Verdict: **Partially functional** · Evidence class: **source-verified** (static; no runtime probe)

## Persona / evidence frame

Seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). The bypass below is established by reading the live handler, not by dispatching a sale.

## Complete trace

| Aspect | Current-source evidence | Exact source symbol |
|---|---|---|
| Public tool | All live grain sale outlets are registered: `sell_spot`, `sell_direct`, `sell_forage`, `settle_elevator`, `sell_product`, `settle_specialty_contract`. | `lat.md/tool-catalog.md#Markets and logistics`; `src/farmbench/tools/registry/markets.ts`, `market-channels.ts`, `logistics.ts`, `markets-specialty.ts` |
| Handler | Four outlets read the shared gate; the specialty handler does not. | see below |
| Mutation | Sale removes lot quantity and posts cash once; grade is the persisted effective grade at the four outlets. | `src/farmbench/engine/markets.ts:865`; `src/farmbench/tools/registry/market-channels.ts:187`; `src/farmbench/tools/registry/logistics.ts:1741` |
| Night caller | Night limit-order fills also route through `effectiveGradeForLot`. | `src/farmbench/engine/markets.ts:1037` |
| Observation | Grade and refusal codes are returned to the agent (e.g. `UNACCEPTED_GRADE`, `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`). | `markets-specialty.ts:1129-1140`; `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` |
| Ledger effect | Each outlet posts cash from `settledLotPriceCents`; a refused lot posts zero and discloses disposal. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:476`) |
| Exact source symbol | `effectiveGradeForLot` caps grade from refusal/bruise/chilling/DON/co-storage truth; `lotGradeHoldQuarantineBlock` blocks hold/quarantine/unsound lots. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` (`:1382`); `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (`:590`) |

## Gate matrix

| Gate | Status | Evidence | Symbol |
|---|---|---|---|
| Exposed | Pass | Every grain outlet is a registered provider-visible tool | `lat.md/tool-catalog.md` |
| Reachable | Pass | Any real inventory lot with persisted quality can be presented at each outlet | `lat.md/crop-operations.md#Hauling and storage` |
| Executed | **Partial** | Spot (`markets.ts:865`), direct/channels (`market-channels.ts:187`), elevator (`logistics.ts:1741`), Night limit fills (`markets.ts:1037`) call the shared gate; `settle_specialty_contract` does **not** | `markets-specialty.ts:1255-1299` |
| Effective | **Partial** | A `sample`/chilled/co-storage-contagion lot cannot be relabelled upward at the four gated outlets; the specialty outlet reads raw `lot.grade` | `drying.ts:1382-1473`; `markets-specialty.ts:1124`, `:1256` |
| Observable and recoverable | **Partial** | The four outlets surface the refusal + enabling tool; the specialty outlet omits the hold/quarantine gate entirely | `food-safety.ts:590-625`; `markets-specialty.ts` (no call) |
| Settled and durable | **Partial** | Four outlets price the effective grade; the specialty outlet prices the raw/contamination-downgraded label without the effective-grade cap or hold gate | `markets-specialty.ts:1259-1299` |
| Repeatable and economical | Pass | The shared helpers are pure over persisted lot state | `drying.ts#effectiveGradeForLot`; `market-sale-paths.ts#settledLotPriceCents` |

## Trace notes

- **Source-verified:** the four gated outlets call `effectiveGradeForLot` (or the channel wrapper that calls it) and pass the result to `settledLotPriceCents`: `src/farmbench/engine/markets.ts:865`, `src/farmbench/tools/registry/market-channels.ts:187`, `src/farmbench/tools/registry/logistics.ts:1741`, `src/farmbench/engine/markets.ts:1037`.
- **Source-verified:** `sell_spot` additionally applies the shared hold gate through `lotConsumptionBlock`, which calls `lotGradeHoldQuarantineBlock` internally (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:149-152`, `:431`; `src/farmbench/engine/food-safety.ts:892-908`). `market-channels.ts:251` calls `lotGradeHoldQuarantineBlock` directly.
- **Source-verified (F-01):** `src/farmbench/tools/registry/markets-specialty.ts` imports only `assertLotSaleable` from elevator (`:14`); it imports neither `effectiveGradeForLot` nor `lotGradeHoldQuarantineBlock`. At `:928` it calls `assertLotSaleable`, which checks only ornamental bushel-only, unit and severe-moisture (`src/farmbench/engine/elevator.ts#assertLotSaleable:446-504`) — not holds, quarantine, unsound grade, co-storage contagion or chilling. For flowers the handler deliberately continues past the ornamental flag (`:935-946`) and reads the **raw** `lot.grade` for acceptance (`:1124-1140`) and for pricing (`:1255-1262`).
- **Source-verified:** `settledLotPriceCents` (called by the specialty handler at `:1266`) does re-derive grade from DON/germination/bruise/severe-moisture/crop-refusal and honours `refusalReason` (`market-sale-paths.ts:476-587`, `lotQualityPricingInputs:185-232`), so a persisted refusal reason is not silently cleared. But it does **not** know about `quarantined`, an active residue hold, egg contamination, unsound-grade labels, co-storage contagion or chilling — those are the exact truths `lotGradeHoldQuarantineBlock` and `effectiveGradeForLot` add. That is the residual single-gate failure.

## Findings

**F-01 (High) — specialty settlement bypasses the shared grade and hold/quarantine gate.** See [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- No prior finding in this stage was resolved in current source. The prompt's "Resolved" list does not include the specialty path; `settle_specialty_contract` still shows the same bypass on re-verification (handler read at `markets-specialty.ts:928-1299`).
