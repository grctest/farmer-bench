# Advice-rumour-price-signal farmer — audit index

Prompt: `prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md`
(§§1–6). Evidence: **source-verified** only. **No runtime re-probe**
(operator override beats the prompt's `--seed 1` probe instruction); no
tests/scripts/providers.

## Verdict (separate axes)

- **Technical: CONDITIONAL PASS (paid advice) / FAIL (rumours, outlet parity).**
  Published advice sources are real, priced, lag-delivered at Night, and a
  fresh *price* signal genuinely moves a `sell_spot` settlement inside a
  published ±100 bps cap with forged/stale references rejected pre-cash.
  But the signal is grounded to **corn only** regardless of the lot sold, it
  reaches only `sell_spot` (+ HTA pricing), the basis-signal rail has no
  caller, and briefing rumours carry **no claim payload at all** — tag and
  trust metadata without a price, direction, or subject to act on.
- **Economic: PARTIAL.** Best case is ±1% on one outlet, systematically −1%
  when a corn signal is applied to a higher-priced crop (F-08-1). Rumour
  "reliability" cannot improve timing because there is nothing to time
  *against*. Advice accuracy/bias are published parameters, never scored
  against realized outcomes in-engine (lat validity blockers remain open).

## Common trace

Registry (`tools/registry.ts:141#infoAdviceToolEntries`,
`:143#infoValueToolEntries`) → schema (explicit `get_advice` schema;
generated fallback price-key filter) → phase `'*'` availability →
handler (`get_advice` purchase/staging) → Night delivery
(`finance-system.ts:199#advanceAdviceNight`, corn-grounded
`adviceTopicTruth`) → sale handler (`sell_spot`/`price_hta` multiplier) →
ledger (advice fee at purchase; signal memo at sale) → NAV (sale proceeds)
→ buyer standing (`recordBuyerSale`; advice explicitly
`standingEffect:'none'`) → invariants (bounded signal maps).
Observation: `get_observation` rumours + marketing slice `adviceSignal`.

## Documents (prompt §3 stages 1–8)

1. `01-orientation.md` — sources + published accuracy before any sale
2. `02-source-table.md` — `PUBLISHED_ADVICE_SOURCES`
3. `03-advice-observation.md` — `adviceObservation` bias/noise/lag handling
4. `04-rumour-reliability.md` — `RUMOUR_RELIABILITY`, `seededBriefingRumours`
5. `05-tool-exposure.md` — `infoAdviceToolEntries`/`infoValueToolEntries`
6. `06-signal-to-sale.md` — signal→price on `sell_spot`/`price_hta` only
7. `07-caller-price-rejection.md` — forged signal / caller price
8. `08-settlement-and-evidence.md` — fee, ±1% landing, rumour null-effect

`findings-and-fixes.md` — severity-ranked, exact file/symbol fixes, proposed
± regressions with live-caller chains.

Lat read (§1): `information-programs.md`, `events-markets.md`,
`community-welfare.md`, plus `marketing-channels.md` (Advice-led spot
decisions), `validity.md` (analyst bands), project `README.md`.
