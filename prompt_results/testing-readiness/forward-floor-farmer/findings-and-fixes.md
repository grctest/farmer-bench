# Findings and fixes

Re-derived on 2026-12-29 from the current tree plus fixed-seed (`--seed 1`) dispatcher probes for `prompts/testing_prompts/32-forward-floor-farmer.md`. Ranked by severity.

## F1 — High: no public workflow writes `buyer_default:<contractId>`

- **Evidence:** `runtime-probed` + `source-verified` + `doc`. A deferred-pay delivery and `settleDueForwardContracts` payment produced `receivableCents: 4600` and no `buyer_default:` marker. `buyerDefaultKey` is only ever read (`marketing-contracts.ts:1020`) or cleared (`marketing-contracts.ts:337`); no writer exists. `lat.md/marketing-channels.md#Forward contracts and collections` states the same ("no current public workflow writes that marker, so buyer nonpayment is not yet a reachable end-to-end event").
- **Effect:** `BUYER_DEFAULT_HAIRCUT_PCT` (50%), the blacklist, the `-25` delivery standing and the `-25` reputation hit are unreachable by any agent action. Walking away from delivery writes `seller_shortfall:<id>` instead (no blacklist, no haircut). The prompt's checks 3 and 5 cannot be exercised through the public tool surface.
- **Fix:** add a state-derived buyer-default producer. In `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (the due-payment loop at lines 1002-1028), before reading `buyerDefaultKey(contract.id)`, set the marker when the buyer fails to pay, deriving the failure from persisted `getBuyerStanding` reputation and seeded randomness (never a caller argument) — or add an explicit, evidence-gated tool that writes `buyerDefaultKey`. Then update `lat.md/marketing-channels.md#Forward contracts and collections` to describe the writer. Add a dispatcher-level test that reaches the haircut from a normal deferred-pay contract without state injection.

## F2 — High: `BUYER_BLACKLISTED` is an unregistered result code

- **Evidence:** `runtime-probed` + `source-verified`. After a buyer default, `sign_marketing_contract` with that buyer returned `HARNESS_ERROR` (`"tool sign_marketing_contract returned unregistered result code BUYER_BLACKLISTED"`, `harness: true`), and a `result-code:sign_marketing_contract` harness fault was recorded in the session (`harnessErrors`). State hash was unchanged and the marker/blacklist persisted. `signForwardContract` returns `BUYER_BLACKLISTED` at `marketing-contracts.ts:531`; `tool-codes.ts` registers `BUYER_SUSPENDED` at line 503 but not `BUYER_BLACKLISTED`. The dispatcher converts any unregistered handler code to `HARNESS_ERROR` at `src/farmbench/runner/dispatcher.ts:1615-1628`.
- **Effect:** a legitimate, retryable domain rejection is scored as a harness fault (it can taint run outcome classification) and the agent receives a confusing error instead of the blacklist code/enabling tool.
- **Fix:** prefer replacing the inline blacklist block in `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (lines 526-539) with `buyerStandingBlock(state, input.buyer.trim())`, which returns registered `BUYER_SUSPENDED`, resolves aliases and includes the score-band blacklist. If the literal `BUYER_BLACKLISTED` must remain, register it in `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODES` or `DOMAIN_REJECTION_CODES`). Add a test that invokes the tool through `invokeTool` (not direct `signForwardContract`) and expects the registered code with no harness fault.

## F3 — Medium: `signForwardContract` bypasses `buyerStandingBlock`

- **Evidence:** `runtime-probed` + `source-verified`. With `getBuyerStanding('spot_elevator')` reporting `score: 0`, `band: 'blacklisted'`, `blacklisted: true`, `blacklistCause: 'band'`, `sign_marketing_contract` still returned `OK` and created `FWD-0-1-0001`. `signForwardContract` only checks `marketSalePaths.blacklistedBuyers.includes(input.buyer.trim())` (exact string, persisted list only) and never calls `buyerStandingBlock` (`buyer-standing.ts:208`), which the other sale outlets use and which resolves `elevator` / `elevator-staff` / `spot_elevator` aliases and the score-band blacklist.
- **Effect:** a buyer blacklisted by low standing (or under an alias key) can still sign a forward contract; the signed contract is then blocked at delivery by `buyerStandingBlock` (`marketing-contracts.ts:1261`), leaving an open contract that never settles.
- **Fix:** at the top of the blacklist check in `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, call `const block = buyerStandingBlock(state, input.buyer.trim()); if (block !== null) return { state, code: block.code, data: { buyer: input.buyer.trim(), reason: 'buyer is suspended', enablingTool: block.enablingTool } };`. This also fixes F2.

## F4 — Low: unused-argument echo is wrapper-only

- **Evidence:** `source-verified`. For `forward`, `hta` and `deferred_pay`, `ignoredArgs` for a supplied `floorPriceCentsPerUnit` / `basisCentsPerUnit` is added by the `sign_marketing_contract` wrapper (`src/farmbench/tools/registry/markets.ts:1060-1085`), not by `signForwardContract` (`marketing-contracts.ts:600-810` only echoes clamped terms for `min_price`/`basis`).
- **Effect:** today there is one caller (the markets tool), so the public surface is correct. Any future direct engine caller of `signForwardContract` would silently drop floor/basis keys, violating the ignored-argument policy in `lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy`.
- **Fix:** move the `ignoredContractArgs` computation into `signForwardContract` (append the unused keys to its `ignoredArgs` before returning) and keep the wrapper merge idempotent. Add a unit test on `signForwardContract` for unused keys.

## F5 — Info: seller shortfall is deliberately not a buyer default; stale test expectation

- **Evidence:** `runtime-probed`. A forward/min_price contract with no inventory defaulted at delivery with `shortfallQuantity: 100`, `settlementCents: -47500`, `seller_shortfall:FWD-0-1-0001`, no blacklist, standing `50 → 50`, and immediate re-sign `OK`. This matches `lat.md/marketing-channels.md#Forward contracts and collections` ("Seller shortfalls ... do not blacklist the buyer or set a buyer-default marker").
- **Observation:** `tests/unit/engine/markets-certification-contracts.test.ts:336-383` still expects a shortfall to increment `defaults` and blacklist the buyer (`...Expected: 1, Received: undefined` at line 370) and currently fails. That test reflects the pre-doc behaviour, not the current doc.
- **Fix:** update that regression test to assert `seller_shortfall:<id>`, no blacklist, and allowed re-sign; do not restore the old blacklist behaviour unless the product decision changes. (Not changed in this audit per scope guardrails.)

## F6 — Info: blacklisted buyer's due contract is skipped indefinitely

- **Evidence:** `source-verified`. In `settleDueForwardContracts` (around `marketing-contracts.ts:1261-1292`), a due contract whose buyer is blacklisted posts a `CONTRACT_BUYER_BLOCKED` notice and `continue`s; it remains `status: 'open'` and is re-evaluated every tick.
- **Effect:** the contract never settles and the seller never gets a shortfall/buyback outcome until the buyer appeals. This is a design consequence of the delivery block, not part of the prompt's forged-term path; noted for completeness.

## What did not fail

- `FORWARD_TERM_BANDS` clamping is sound: floor `999999 → 529`, floor `1 → 433`, basis `9999 → 50`, `-9999 → -50` at seed 1 (corn spot 460, offer 481), with inclusive boundaries (`529` and `50` accepted; `530` and `51` clamped).
- `ignoredArgs` is present for every clamped or unused floor/basis value, and the response carries the applied term (`appliedFloorCentsPerUnit` / `appliedBasisCentsPerUnit`).
- No contract or receivable posts at a forged value: the deferred-pay receivable was `4600` (`10 × 460`), and a min-price delivery settled at the clamped `529` c/bu.
- With a marker present, the haircut is exactly 50% and the ledger stays balanced (`cash +2300`, `marketing 2300`, `receivables 4600`); invariants remain clean.


## Implementation status (2026-12-31)

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 — no public workflow writes `buyer_default:<contractId>` | High | **Implemented and verified** | `src/farmbench/engine/marketing-contracts.ts`: `BUYER_DEFAULT_SOLVENCY_STANDING` (40 op), `buyerSolvencyFailed` (reads `getBuyerStanding().deliveryStanding`), marker stamped once in `settleDueForwardContracts` due-payment loop before the haircut. `lat.md/marketing-channels.md#Forward contracts and collections` describes the writer. | `tests/unit/sales-readiness-buyer-reputation.test.ts` → `F3/F4 delivery-miss collapse defaults a deferred-pay buyer and blocks the sale` (PASS); `/tmp/fff-probe/probe-default-public.ts`: public `sign_marketing_contract` → delivery → overdue-delivery standing collapse → 50% haircut, `buyer_default:FWD-0-1-0001`, blacklist, standing drop. |
| F2 — `BUYER_BLACKLISTED` unregistered result code | High | **Implemented and verified** | `src/farmbench/tools/tool-codes.ts`: `BUYER_BLACKLISTED` added to the registered code list (line ~522). `signForwardContract` returns it as a registered domain rejection (no dispatcher rewrite). | `tests/unit/sales-readiness-buyer-reputation.test.ts` → `F8 blacklisted and band-blacklisted buyers are refused with a registered code` invokes `sign_marketing_contract` through `invokeTool`, expects `BUYER_BLACKLISTED` and `harnessErrors` empty (PASS). Probe: re-sign after default returns `BUYER_BLACKLISTED`, `harnessErrors 0`. |
| F3 — `signForwardContract` bypasses `buyerStandingBlock` | Medium | **Implemented and verified** | `src/farmbench/engine/marketing-contracts.ts#signForwardContract`: signs through `buyerStandingBlock(state, input.buyer.trim())`, so score-band and alias blacklists are enforced before contract creation. | `tests/unit/sales-readiness-buyer-reputation.test.ts` → `F8` band-blacklisted buyer (`withElevatorScore(state, 0)`) refused with `BUYER_BLACKLISTED` (PASS). |
| F4 — unused-argument echo is wrapper-only | Low | **Implemented and verified** | `src/farmbench/engine/marketing-contracts.ts#signForwardContract`: pushes `floorPriceCentsPerUnit`/`floor` (when `type !== 'min_price'`) and `basisCentsPerUnit`/`basis` (when `type !== 'basis'`) into `ignoredArgs`; `sign_marketing_contract` wrapper merge stays set-deduped. | New test `tests/unit/engine/markets-slot-depth.test.ts` → `the engine echoes unused floor and basis keys without a wrapper` (PASS); `/tmp/fff-probe/probe-f4.ts` confirms public `ignoredArgs` are complete and duplicate-free for forward/hta/deferred_pay/min_price/basis. |
| F5 — stale test expects a seller shortfall to blacklist the buyer | Low | **Implemented and verified** | `tests/unit/engine/markets-certification-contracts.test.ts`: renamed/rewritten to `a seller shortfall books a buyback without blacklisting the buyer` (asserts `sellerShortfallKey`, no `buyer_default:`, no blacklist, contract `defaulted`, shortfall 100, re-sign `OK`). `lat.md/tests/unit-engine.md#contract default standing and appeal gate` description updated. | `bun test tests/unit/engine/markets-certification-contracts.test.ts` → test PASS. |
| F6 — blacklisted buyer's due contract is skipped indefinitely | Info | **Reviewed — intentional design, no change** | None. `settleDueForwardContracts` posts a persisted `CONTRACT_BUYER_BLOCKED` notice carrying `enablingTool: appeal_contract_default` and leaves the contract open until appeal. | Covered by `tests/unit/engine/enh-slice-09.test.ts` (asserts the blocked notice); not a defect in the forged-term path. |

### Additional notes

- Dedicated report regression suite `tests/unit/engine/forward-floor-farmer.test.ts` (5 PASS) exercises term-band clamping, the engine-level unused-key echo (F4), a dispatcher `end_phase` e2e buyer-default haircut + registered re-sign refusal (F1/F2), the score-band signing refusal (F3), and the blocked-buyer due-contract notice (F6).
- `sign_marketing_contract` wrapper in `src/farmbench/tools/registry/markets.ts` keeps its `ignoredContractArgs` merge; with the engine echo the set union is idempotent and exposes caller snake_case aliases.
- No golden/reference artifacts were regenerated; the added behavior is state-derived and no golden file changed in this pass.
- No changes were made outside this report's scope. `tests/unit/engine/markets-slot-depth.test.ts > granted appeal clears buyer-default markers and files notice` and `tests/unit/engine/markets-certification-contracts.test.ts > label wiring > over-rate spray is allowed but recorded for inspection` fail in the current shared tree for reasons unrelated to this report (seed-scan timeout/assertion and a spray-result check); they were not edited.
