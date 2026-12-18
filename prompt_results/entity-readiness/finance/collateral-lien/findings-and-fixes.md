# Findings and fixes — collateral and lien release

Re-derived source-first from the current `src/` tree. Prior report in this folder (`04d291f4c`) is a historical lead only. Evidence classes: **S** = source-verified, **H** = historical, **not re-probed** for runtime.

Severity keys: Critical (core-loop blocker / corruption / mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/doc/helper drift).

## Severity summary

| ID | Severity | Title | Evidence |
|---|---|---|---|
| F-01 | **High** | `no_collateral_sale_without_consent` covenant has no writer and can never breach | S |
| F-02 | **Medium** | Livestock counted as eligible collateral but cannot be pledged through `pledge_collateral` | S |
| F-03 | **Medium** | `request_credit` pending-pledge path bypasses the warehouse-receipt eligibility gate | S |
| F-04 | **Low** | Alias tool names lack explicit per-tool fallback argument keys | S |
| F-05 | **Low** | `whatIf` lender/credit readouts publish caller-influenced top-level fields (disclosed by `basis`) | S |
| F-06 | **Informational** | Sale-outlet enumeration is informational; no new mint path found (LIEN-03) | S |

Critical 0 · High 1 · Medium 2 · Low 2 · Informational 1.

---

## F-01 — High [source-verified] — the seventh covenant can never breach

- **Where:** `src/farmbench/engine/lender.ts#LENDER_COVENANTS:83` publishes `no_collateral_sale_without_consent`; `covenantInputsFromState:1062–1066` reads `hasCovenantMarker(applications, COVENANT_COLLATERAL_SALE_MARKER, year)`; `covenantResults:525–529` reports its breach. `src/farmbench/engine/covenant-markers.ts#withCovenantMarker:68` is the only writer of year-scoped covenant markers, and its only call site is `src/farmbench/tools/registry/finance.ts:467` for `COVENANT_NEW_DEBT_MARKER`. A repo-wide search for the literal `collateral_sold_without_consent` finds only its declaration (`covenant-markers.ts:32`), a read (`finance.ts:446`, `lender.ts:1064`) and an invariant prefix check (`invariants-extra.ts:1966`). No code writes `collateral_sold_without_consent:<year>`.
- **Why:** the covenant is advertised in `LENDER_COVENANTS` and published to the agent in `get_lender_status.covenants`/`lenderObservation.enforcementActive`, but it is structurally always green. An agent relying on it to detect unconsented collateral sales gets a false all-clear — a major compliance/observability gap. The prior LIEN-A fix correctly removed the marker from *refused* sale branches but left no writer of any kind.
- **Exact fix:** either (a) add a single authoritative writer `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` in the **completed** unconsented-sale path if such an outlet exists, and clear it on `recordLienRelease` (already done at `lender.ts:807–811`); or (b) if the sale guard makes a completed unconsented sale unreachable by design, remove `'no_collateral_sale_without_consent'` from `LENDER_COVENANTS` and document that this constraint is enforced by `lienSaleGuard`, and drop its read branch from `covenantResults`/`covenantInputsFromState` so the readout is honest. Do not reintroduce the marker on a refused sale.
- **Positive regression:** with option (a), a deliberately unconsented completed sale of a pledged asset produces `covenant_breach_open:<year>:no_collateral_sale_without_consent`, is priced once at day 306, and a subsequent `release_lien` clears the marker so the next year is clean. With option (b), `get_lender_status.covenants` contains exactly six names and no permanently-green seventh row.
- **Negative regression:** a sale refused by `lienSaleGuard` leaves `programsState.applications` byte-identical (no marker) in both options; a pledged asset still cannot be sold until payoff + release.

## F-02 — Medium [source-verified] — livestock eligible but not pledgeable

- **Where:** `src/farmbench/engine/lender.ts#eligibleCollateralFromState:260–265` adds `livestockWithIdCents` (herds with `animalTag`) to `eligibleCollateralCents`, which `borrowingBaseFromState:314` uses. The only public pledge opener, `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral:830–845`, resolves ids through `lender.ts#resolveCollateralValueCents:706–741`, which searches machines (`machineId`/`equipmentId`), structures (`id`) and inventory lots (`id`) only — no herd lookup. A herd id therefore returns `UNKNOWN_COLLATERAL`.
- **Why:** the borrowing base advertises livestock collateral, but the agent cannot record, lock or release a livestock pledge, so the advertised eligibility line is dead as an instrument action and livestock sales carry no lien gate.
- **Exact fix:** extend `resolveCollateralValueCents` to resolve a real herd id from `state.livestock` (bounded, non-negative `herd.valueCents`, requiring `animalTag`), then add a livestock sale guard call (e.g. reuse `lienSaleGuard(applications, herdId)` in the live-animal/cull/processor outlet in `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`) so a pledged herd is blocked until payoff + release. If livestock pledging is intentionally out of scope, remove `livestockWithIdCents` from `eligibleCollateralCents`/`eligibleCollateralFromState` and its documentation so the advertised base matches the pledgeable set.
- **Positive regression:** `pledge_collateral` with a real, tagged herd id returns `OK`, records `collateral_pledge:<herdId>`, raises headroom by 60% of its value, and a live sale of that herd returns `SALE_REQUIRES_LIEN_RELEASE` until `pay_off_lien` → `release_lien`.
- **Negative regression:** an unknown herd id or an untagged herd still returns `UNKNOWN_COLLATERAL`/`INELIGIBLE_COLLATERAL` and posts nothing; an unpledged herd sale is unaffected.

## F-03 — Medium [source-verified] — `request_credit` pending pledge bypasses the warehouse-receipt gate

- **Where:** `src/farmbench/tools/registry/finance-credit.ts:492–514` accepts a caller-supplied `collateralId` and calls `recordPendingPledge` with only a blank-id check; `src/farmbench/engine/finance.ts:998–1015` converts that pending pledge into a live `collateral_pledge:` marker at disbursement without calling `hasWarehouseReceipt` or `resolveCollateralValueCents`. The canonical opener enforces both (`finance-credit.ts:808–845`; `lender.ts#hasWarehouseReceipt:169`).
- **Why:** a stored lot can be pledged without a state-recorded warehouse receipt by using `request_credit` instead of `pledge_collateral`. No value funds key is created (`deriveCollateralFunds` resolves null), so headroom is not inflated, but the lot becomes unsellable with a lien the agent did not intentionally open, and the current receipt-gate remediation is inconsistent across the two writers.
- **Exact fix:** in `request_credit`, before `recordPendingPledge`, apply the same gate as `pledge_collateral`: reject a stored lot without `hasWarehouseReceipt` with `INELIGIBLE_COLLATERAL` + `enablingTool: record_warehouse_receipt`, and reject any id for which `resolveCollateralValueCents` returns null with `UNKNOWN_COLLATERAL`. Alternatively, make `recordPendingPledge` itself validate against state. Add a defensive re-check in `engine/finance.ts:998–1015` before writing the live pledge.
- **Positive regression:** `request_credit` with a receipted lot id records a pending pledge that becomes a live pledge at disbursement and raises headroom; `pledge_collateral` and `request_credit` agree on the same collateral set.
- **Negative regression:** `request_credit` with an un-receipted stored lot or a fabricated id is rejected with unchanged state and no pending-pledge marker; a later sale of that lot is not blocked.

## F-04 — Low [source-verified] — alias tool names lack explicit fallback argument keys

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:297` has no entries for `record_collateral_pledge` or `record_lien_release`; `#fallbackArgKeysFor:1401` falls back to `['action']` plus `COMMON_TOOL_ARG_KEYS`. `collateralId`/`collateral_id` survive only because they are in `#V3_HANDLER_ARG_KEYS:1074–1075` merged into `#COMMON_TOOL_ARG_KEYS:1199`.
- **Why:** today the aliases still admit the handler's id keys, so this is drift, not a live break; a future narrowing of `COMMON_TOOL_ARG_KEYS` would silently drop them (prompt caveat LIEN-04 / prior LIEN-C).
- **Exact fix:** add `record_collateral_pledge: ['collateralId','collateral_id','loanId','loan_id']` and `record_lien_release: ['collateralId','collateral_id']` to `TOOL_ARG_KEYS_BY_NAME` (or to a `FINANCE_CREDIT_HANDLER_ARG_KEYS` map included in `HANDLER_ARG_KEY_MAPS:282`), mirroring the canonical entries.
- **Positive regression:** the provider schemas for both aliases declare `collateralId`/`collateral_id`; dispatch accepts either spelling and forwards to the canonical handler.
- **Negative regression:** an unrelated key (e.g. `collateralValueCents`) is not silently admitted as a new alias argument without an explicit echoed-ignore contract.

## F-05 — Low [source-verified] — `whatIf` readouts publish caller-influenced top-level fields

- **Where:** `src/farmbench/tools/registry/finance.ts#get_lender_status:1500`: with `whatIf === true`, top-level `borrowingBaseCents`, `covenantBreached`, `standingBand`, `rating`, `lineLimit`, `rollover`, `reviewWindowOpen` and `enforcementActive` derive from caller overrides (`:1552–1635`) while the tool publishes `basis: 'hypothetical'` (`:1700`) and a separate `recorded` block. `get_credit_status:1262` similarly publishes caller-influenced top-level `rating`/`product`/`amountCents`/decision under `whatIf` (`:1342–1358`, `:1414–1418`) without a top-level `basis` label. Top-level `rateBps` is **not** caller-influenced in either tool (`:1750` and `:1425` use persisted/authoritative values).
- **Why:** a provider that reads top-level fields without checking `basis` can mistake a hypothetical for recorded state — material but disclosed in `get_lender_status`; underexposed in `get_credit_status`.
- **Exact fix:** add `basis: whatIf ? 'hypothetical' : 'recorded'` to the `get_credit_status` data block and namespace its caller-influenced top-level decision fields under `hypothetical`/`whatIf` (mirroring `get_lender_status`), leaving `rateBps`, `authoritativeProduct` and `authoritativeRating` authoritative. No change is needed to `get_lender_status.rateBps`.
- **Positive regression:** both read tools publish `basis`; with `whatIf: false`, every caller-supplied rate/rating/deadline key appears in `ignoredArgs` and top-level terms equal the `recorded` block.
- **Negative regression:** with `whatIf: true`, the recorded rate/rating remains readable and unchanged; the caller-influenced fields are confined to the hypothetical label.

## F-06 — Informational [source-verified] — outlet enumeration (LIEN-03)

The 22 enumerated lien call sites (stage 3) are informational evidence of coverage; no new money-mint path was found. `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE` stays `memo_only` and explicitly notes `lienSaleGuard` handles sales, so no second hard lock is applied. No fix; keep the enumeration as a regression inventory.

---

## Resolved since prior audit

All items below were checked against current source and are **not** re-reported as open.

- **LIEN-A (prior report folder, High)** — "a refused sale records a covenant breach": resolved. No sale-outlet refusal calls `withCovenantMarker(COVENANT_COLLATERAL_SALE_MARKER)`; `withCovenantMarker` is only called at `finance.ts:467` for the new-debt marker on a completed draw. Each representative refusal returns `state` unchanged (`structures.ts:236`, `machinery.ts:1495`, `market-channels.ts:818`). **Side effect:** the removal left no writer at all, which is now F-01.
- **LIEN-B (prior report folder, Medium)** — "covenant markers are permanent": resolved. `covenant-markers.ts#covenantMarkerKey:35` scopes markers per crop year, `hasCovenantMarker:40` reads the year-scoped key, and `lender.ts#recordLienRelease:807–811` clears the collateral-sale marker on release; `checkLenderCovenants:1109–1127` clears cured markers and resets the spread step-up.
- **LIEN-01 (prompt note)** — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit handler-read aliases: resolved; `input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS:124` + `#V3_HANDLER_ARG_KEYS:1029` carry `loanId`/`loan_id`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent`, the three RMA deadline labels, and `collateralId`/`collateral_id`. Aliases are distinct registered names forwarding through `finance-credit.ts#creditAliasInvoke:98`.
- **LIEN-02 (prompt note)** — "caller-influenced top-level `rateBps`": resolved for `rateBps` specifically. `get_lender_status` top-level `rateBps` (`finance.ts:1750`) uses `persistedRating`; `get_credit_status` top-level `rateBps` (`1425`) uses authoritative values; caller ratings are confined to `hypothetical` with `basis: 'hypothetical'`. The remaining (disclosed) top-level whatIf fields are F-05.
- **LIEN-03 (prompt note)** — sale-outlet enumeration informational; confirmed as F-06, no new mint path.
- **Warehouse-receipt gate (new in current notes)** — `lender.ts#hasWarehouseReceipt:169`, `#warehouseReceiptKey:164`, `#recordWarehouseReceipt:178`, `#eligibleCollateralFromState:242–248` and `#resolveCollateralValueCents:730` are present and live; the enabling tool is registered (`finance-credit.ts:1362`). Verified present, not re-reported.
- **LIEN-04 (prompt note)** — alias fallback arg keys: still open as F-04 (Low).
