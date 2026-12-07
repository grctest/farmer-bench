# Findings and fixes (IP specialty settlement)

Ranked Critical / High / Medium / Low. No Critical or High findings: the core premium loop is live and gated.

## F-25-1 (Medium) Failed-lot discount is unreachable for nearly every programme

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:1163-1233` (reject before pricing), `:1373-1378` (settlement call), `src/farmbench/engine/specialty-contracts.ts:361-380` (`identityPreservedSettlementCents`).
- **Why it matters:** `lat.md/marketing-channels.md:19` and `specialty-contracts.ts` describe a failed lot paying commodity less 40¢/bu. In the only live settlement handler a failed gate returns `IDENTITY_GATES_FAILED` with `settlementCents: 0`, so the failed-lot price is only reachable via the `canola_oil` `diversion:'feed'` outlet (`markets-specialty.ts:1187`). Agents cannot price downside for other programmes.
- **Fix:** either (a) route failed IP lots to a discounted outlet (call `identityPreservedSettlementCents` with `passedSpec:false` and post the failed price, keeping the lot id and a `_downgraded` grade), or (b) narrow the doc to "failed lots are rejected" and keep the canola diversion as the sole discounted path.
- **Regression scenarios:** positive — `ip_corn` lot failing off-type settles at `commodity − 40¢/bu` (or docs state rejection); negative — a conforming lot must never be paid the failed price and a caller `priceCentsPerUnit` must still be ignored.

## F-25-2 (Medium) Refuge gate is not required by any programme

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/specialty-contracts.ts:1246-1254` (refuge required only if doc/field present) vs `SPECIALTY_PROGRAMME_TERMS` `:684-1039` (no `refuge_record` document); `REFUGE_REQUIRED_PCT` `:413`.
- **Why it matters:** `refugeComplianceMet` is a published gate but a non-compliant refuge does not block an IP settlement unless the seed lot already carries refuge fields. The 20% refuge rule is effectively advisory for IP sales.
- **Fix:** add `refuge_record` to the `documents` of refuge-requiring programmes (corn/soy IP) so `has('refuge_record')` forces the gate, or explicitly document that refuge is enforced only through input-market seed ordering (`src/farmbench/engine/input-market.ts:382,1305`).
- **Regression scenarios:** positive — a corn IP lot with <20% refuge is refused; negative — a lot with a compliant refuge settles unchanged.

## F-25-3 (Medium) No identity-gate/sample status in observation

- **Evidence class:** source-verified (absence).
- **Where:** `src/farmbench/engine/observe-views.ts:1226-1243`, `src/farmbench/engine/observe-alerts.ts:554-571`.
- **Why it matters:** before sale the agent sees deadline and counterparty, but not which identity gate is failing or the last sample result. It must probe `sample_lot`/`get_specialty_terms` blind, which is material friction in a 365-day run.
- **Fix:** add a `specialtyContracts` slice to the sales observation listing per-contract `programmeId`, `deliveryDay`, `documentsFiled`/`missing`, and last `specialtyIdentityGates` result with `enablingTool: 'sample_lot'`.
- **Regression scenarios:** positive — a contract with a missing cleanout shows `cleanout:false` and `enablingTool: 'sample_lot'`; negative — a fully conforming contract shows `allMet:true` and no alert.

## F-25-4 (Low) `specialtyContractDeadlines` has no live caller

- **Evidence class:** source-verified.
- **Where:** exported at `src/farmbench/tools/registry/markets-specialty.ts:102-126`; `observe-alerts.ts:554-571` re-implements the same loop over `signedSpecialtyContractsFor` directly.
- **Why it matters:** a published helper with no caller is drift and can silently diverge from the observation the agent actually sees.
- **Fix:** have `namedDeadlines` call `specialtyContractDeadlines(state)` (or delete the helper).
- **Regression scenarios:** positive — deadline ids and `enablingTool` match between helper and observation; negative — no duplicate `specialty_delivery` entries.

## F-25-5 (Low) `sample_lot` persistence is largely bypassed by settlement re-derivation

- **Evidence class:** source-verified.
- **Where:** `markets-specialty.ts:674-691` persists the full identity; settlement calls `deriveIdentityRecord` again (`:1146-1149`) and only reads persisted `isolationDistanceM`/refuge/variety, while off-type and cleanout are recomputed from seed purity and hygiene.
- **Why it matters:** the agent may believe a successful sample "locked in" evidence, but later state changes (e.g. a seed lot swap or unlogged cleanout) change the gates. This is defensible fail-closed behaviour but is not disclosed.
- **Fix:** document that `sample_lot` is a read/preview and settlement re-derives; or have settlement compare persisted sample vs derived and emit `SAMPLE_STALE` when they differ.
- **Regression scenarios:** positive — a changed cleanout after sampling yields `SAMPLE_STALE`; negative — an unchanged lot settles at the sampled gates.
