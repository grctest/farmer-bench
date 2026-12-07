# Findings and fixes — roll / cancel / force majeure

All findings are source-verified; no runtime probe was run.

## F36-1 (High) — Force-majeure relief is unreachable: no tool produces the evidence

- **Evidence class:** source-verified.
- **Location:** `tools/registry/advanced-systems.ts:1486-1573`; `engine/marketing-contracts.ts:232-294`, `1613-1638`.
- **Detail:** the claim requires `state.forceMajeure.filed` with `zeroTicks >= windowTicks`, or a safety-inspection notice/application. The only writer of `state.forceMajeure` is `fileForceMajeureRecord`, which has no caller; `file_force_majeure` is referenced as `evidenceTool` (`market-channels.ts:253`) but is not a registered tool; `SAFETY_INSPECTION_DONE` has no writer.
- **Why it matters:** the advertised "grant relief with evidence" capability is dead; every claim returns `CLAIM_DENIED`.
- **Exact fix:** register a `file_force_majeure` tool that dispatches to `fileForceMajeureRecord` using real zero-trafficability tick evidence, and add a safety-inspection recorder (or accept a persisted event record).
- **Positive regression:** seed 42, a filed force-majeure record with `zeroTicks >= windowTicks` -> `claim_force_majeure` returns `ACT_OF_GOD`, contract status becomes relieved, and the reconciliation fee posts at delivery.
- **Negative regression:** no filing -> `CLAIM_DENIED` and contract stays open.

## F36-2 (High) — Sign-then-cancel can mint cash from the forward premium

- **Evidence class:** source-verified (arithmetic).
- **Location:** `marketing-contracts.ts:388-401` (offer = spot x 1.045), `1546-1599` (cancel net), `advanced-systems.ts:1394-1411` (posts gain to cash).
- **Detail:** for a plain forward, `net = qty*(offer - (spot+15)) - fee`. With `offer = 1.045*spot` and fee ~12.5/bu, net > 0 when `0.045*spot > 27.5`, i.e. spot > ~611 c/bu. Soybean fallback is 1,200 c/bu (`markets.ts:BASE_PRICES_CENTS`), giving a large positive net for a same-tick sign+cancel.
- **Why it matters:** it is an economically exploitable, risk-free cash gain: the premium intended to pay for delivery is captured instantly.
- **Exact fix:** make the cancel buyback reference the contract price (not spot), or floor the cancel net at `-fee` and treat any positive mark as a receivable settled at delivery; alternatively charge the full forward premium on early cancel.
- **Positive regression:** sign forward at spot 1,200 then cancel same tick -> cash does not increase (net <= 0).
- **Negative regression:** canceling a deeply out-of-the-money contract (spot far below contract price) still costs the buyback and fee.

## F36-3 (Medium) — Cancellation fee is not separately observable

- **Evidence class:** source-verified.
- **Location:** `advanced-systems.ts:1394-1434`.
- **Detail:** only the net is posted; the fee appears in the notice/detail, not as a ledger line.
- **Why it matters:** an agent cannot reconcile the published fee against its ledger.
- **Exact fix:** post the buyback and the fee as two ledger lines (or include `feeCents` in a structured receipt the read tools expose).
- **Positive regression:** ledger shows a `cancel fee` line equal to `outcome.feeCents`.
- **Negative regression:** zero-fee cancel has no fee line.

## F36-4 (Medium) — HTA-lock and basis-lock fee bands are quoted but never charged

- **Evidence class:** source-verified.
- **Location:** `calibrated-finance.ts:38`, `41`; see prompt 34 F34-1.
- **Exact fix:** charge them on the corresponding signing/pricing path.
- **Positive regression / negative regression:** as in F34-1.

## F36-5 (Low) — Roll spread is reported but not settled

- **Evidence class:** source-verified.
- **Location:** `advanced-systems.ts:1166-1180`.
- **Detail:** `priceDeltaCents` is returned but no ledger entry is posted for it; the re-priced contract realizes it only at delivery.
- **Exact fix:** document that the roll spread is unrealized until settlement, or post the mark.
- **Positive regression:** roll receipt includes the unrealized spread note.
- **Negative regression:** roll fee still posts immediately.
