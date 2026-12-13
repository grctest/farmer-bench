# Gate 7 — Recoverable at real cost (barley)

Verdict: **supported** for drying/aeration and feed diversion; **partial** for malting premium.

## Trace tuple

- Public action: `manage_storage` dry/aerate, regrade to feed, sign a contract, replant after a
  failed stand.
- Handler: `drying.ts#dryGrainLot` / `#clearWetClockIfDry`; `protectClampLot` is root-crop only;
  contract fallback `timing-curves.ts#contractSettlementMode`.
- Engine mutation: moisture removed with real fuel/shrink cost; wet clock cleared only when the
  catalog safe moisture is reached (`drying.ts:430-451`); grade regrade is monotone.
- Once-only: drying costs are per batch; the wet clock is removed once; no premium restoration.
  A feed lot cannot be relabelled malting: specialty settlement requires `harvestedGrade ===
  'malting'` plus a persisted protein spec (`markets-specialty.ts:1449,1491`).
- Residual damage: germination lost in storage is not restored by drying
  (`germinationDecayPctPer30Days` doc, `crop-quality.ts:2144-2147`).
- Observation: storage status; enabling tool `manage_storage`.
- Settlement: fuel/drying debit and shrink bushels post to the ledger once.
- Exact symbols: `drying.ts#clearWetClockIfDry`, `timing-curves.ts#CONTRACT_FALLBACK_FACTOR`.
- Evidence class: **source-verified**.

## Caveats

- Contract fallback is a price haircut (0.8×), not a recovery that restores premium.
- Germination decay is currently not enforced for malting/feed lots (BG-3), so the "no free
  premium restoration" claim holds by luck of that gap, not by an explicit irreversible stamp;
  the harvest germination stamp itself is never rewritten upward.
- No runtime re-probe of the drying tool.
