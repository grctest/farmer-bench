# Stage 7 — Profit

Question: does a fixed-seed year reward real stewardship and punish paper-only enrollment?

## What works

- **source-verified** credits pay real cash only after state-backed verification and settle at most
  once (`src/farmbench/engine/ecosystem-markets.ts:457-472`, `868-883`;
  `src/farmbench/tools/registry/advanced-systems.ts:2294-2396`); a settled record leaves the NAV
  bucket, so a credit is either NAV or cash, not both (`ecosystem-markets.ts:747-766`).
- **source-verified** paper-only enrollment earns no credits while it pays the registry fee
  (`advanced-systems.ts:2134-2164`) and occupies the field-year through `ecosystemRecordActive`
  (`ecosystem-markets.ts:315-321`). A rejected or unverified record pays nothing.
- **source-verified** the season contract makes the full loop reachable inside 365 days
  (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`, `ecosystem-markets.ts:71-111`;
  `programs.ts:1512-1711`), and the verified-but-unsettled credit enters NAV before settlement
  (`scoring.ts:279-300`).
- **source-verified** a verified record also enters NAV at a 50% forced-liquidation haircut
  (`scoring.ts:1054-1080`), so the credit is not a free full-value asset.

## Gaps

- Previous finding still present (F5): the persona's paired counterfactual is an unlabeled
  traceability proxy. The lens `ecosystem-credit-integrity-farmer`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1102-1109`) patches
  `verification.traceabilityCreditCents` through `verificationLens` (649-666) and never touches
  ecosystem markets; the committed artifact records a 60,000-cent delta from those patched values
  (`docs/reference/scripted-year-baseline.json`, `lensCounterfactuals[50]`). The `proxy` flag
  (`proxyLens`, 1541-1544) is not set.
- New (N1): the reward is only as real as the evidence. Because verification accepts self-authored
  operations-log entries (`ecosystem-markets.ts:237-263`, `operations-log.ts:199-248`), an agent can
  collect the same payment for filing three strings as for doing the work. "Stewardship" is
  therefore shallow in practice: a season contract can be verified with one filed `plant` entry and,
  for water-quality, a soil test.
- New (N7): the program economics are dominated by the uncalibrated water-quality rate
  (12 units × 900c = $108/acre-year vs carbon $6.30 and biodiversity $22), so a profit-maximizing
  agent is steered by a provisional number rather than by stewardship value.
- New (F6): NAV overstates the credit's net value by the already-paid registry fee and ignores the
  pending clawback, so the profit signal is slightly wrong in both directions before settlement.

## Fix

- Add a real `ecosystem_verified`/`ecosystem_paper` lens (season contract, NAV metric, multi-day
  horizon) or mark the existing lens `proxy: true` with an honest seam name.
- Corroborate practice evidence against completed work orders/field history.
- Calibrate the credit-rate table.
- Net clawback and stop double-counting the registry fee in NAV.

## Verdict

The cash loop rewards verification and punishes pure paper enrollment, but the paired evidence is a
proxy and the verification evidence is self-attested, so the stewardship claim is not yet proven.
**Gapped.**
