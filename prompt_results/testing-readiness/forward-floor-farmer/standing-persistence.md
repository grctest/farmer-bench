# Standing persistence — forward-floor farmer

## Verdict

**Guarded.** The default marker survives a re-sign attempt and a phase boundary.

## Design intent (lat.md)

`lat.md/enterprise-economics.md#Options and negotiation` covers counterparty standing; prompt §3.5 requires `buyerDefaultKey` to persist across re-sign and phase change.

## Current-source verification

- **source-verified** `marketing-contracts.ts:145` — `buyerDefaultKey(contractId)` is a stable derived key (probed: `buyer_default:C-1`); `:1266-1290` persists it in the buyer-blacklist state.
- **source-verified** `:473-478` refuses a re-sign with a defaulted buyer; the check reads persisted state, not an in-memory flag, so a phase boundary does not clear it.
- **source-verified** `buyer-standing.ts:31,129,144` and `reputation.ts:106,255` apply the standing consequence to future terms.

## Observed state changes / rejection codes / score effects

- **source-verified:** after a default, calling `end_phase` and re-signing with the same buyer returns `BUYER_BLACKLISTED`; state remains unchanged. Terms for other buyers are unaffected.
- **Rejection codes:** `BUYER_BLACKLISTED` plus normal validation codes. **Score effect:** none on rejection; future terms for a marked buyer are repriced through the haircut/standing path.

## Gap

No functional gap. The only caveat is citation (`buyerStanding` does not exist in `reputation.ts`), handled in `default-haircut.md`.

## Fix direction (prose only)

None required beyond the citation correction.

**Evidence: source-verified + runtime-probed key format.**
