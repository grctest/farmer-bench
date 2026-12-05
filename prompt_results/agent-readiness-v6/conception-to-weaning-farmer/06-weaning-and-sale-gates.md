# Stage 6 — Weaning and sale gates

Public actions: `manage_livestock action=wean|wean_calves` (exists — verified,
not assumed absent), `action=sell`, `sell_product`, `send_to_processing`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night/scheduler | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | wean followup (`registry-livestock-followups.ts:1335-1431`): state-derived `weanEligibility({species, ageDays, weightKg, head})` (`livestock-growth.ts:251-303`); caller age/weight keys ignored+echoed (`:1344-1345` steps in handler) | mins: beef/dairy/feedlot 180d, sheep 90d, swine 21d (fallback 90); min weight = 35% of curve wean weight | success: `weanedHead += min(requested, head)`, premium `weanedHeadPremiumCents` (curve weanWeight×head×20c) | growth in tick (`weightAtAgeKg`, `livestock-growth.ts`) | `herd.weanedHead` | eligibility reason published | premium recognised in NAV via `weanedHerdNavCents` (Stage 6 gate `navCents`) | SV — pass (mech.); **C-03 horizon for cattle** |
| Executed | single sale gate `livestockSaleGate(state,{herd,ordinal,currentTick,animalIds?})` (`livestock-sale-gate.ts:405-697`): order clinicalSick → standstill → quarantine (incl. material-vector) → control-zone → withdrawal (`saleGateForHerd`) → deadstock → certificate → broiler maturity last | callers (grep): `registry-livestock.ts:2510` (sell), `registry-livestock-sales.ts:372,1286` (product/processing product), `registry-livestock-depth.ts:277,504` (live/auction), `markets.ts:1248` (send_to_processing), `animal-care.ts:1197` | evasion fine posted once inside gate (`postEvasionFine:327-383`, keyed) | — | head/inventory removed by outlet after gate | codes + `livestockSaleEnablingTool` per code (`:117-138`), days/ticks remaining | cash/receivable once per outlet; live-animal immature exemption is broiler-only + documented (`allowImmatureLiveSale`, gate `:647-680`) | SV — parity pass |
| Partial | `send_to_processing` herd selection (`markets.ts:1230-1240`): first herd matching `species && head>=headCount`; no `herdId` arg; integer head validated (`:1204-1211`), pickup-day/slot gates follow | gated herd first-match blocks even if a later same-species herd is clean; multi-herd same-species farms cannot choose | gate `:1248-1280` | processor slot ledger (`:1298-1330`) | — | `NO_DELIVERY_SLOT`, gate codes | receivable at pickup | SV — **C-05 Medium** |
| Partial | Night birth movement head | tick appends `kind:'birth', head: gestation.head` — **post-calving total head** (`livestock-tick.ts:1815-1822`) vs assisted `head:1` (`husbandry:884`) and parturition `head: litter` (`husbandry:1524-1531`) | — | movement ledger (cap 256) | birth rows overstate by herd size − litter | audits/standstill proofs read movements | NAV unaffected (head seam correct) | SV — **C-04 Medium** |

## Trace — cattle horizon arithmetic (C-03)

Earliest possible fresh cattle cycle in-horizon: breed day 1 → calve day
1+283=284 → wean at +180 ⇒ day 464 > 365. Second cycle needs another
283d gestation after rebreeding — further out of horizon. Sheep:
147+90=237 ✓; swine: 114+21=135 ✓ (source-derived from
`BREEDING_WINDOWS` + `WEAN_MIN_AGE_DAYS`). An opening herd already bred or
with newborns could wean cattle in-year, but that state was not probed and
must not be assumed. Sale-gate parity itself is the strongest trace in this
audit: every outlet funnels through `livestockSaleGate` and caller prices/
grades are ignored in favour of catalog/state pricing on the traced paths.

**Stage verdict: Partially functional (C-03, C-04, C-05).** Runtime not re-probed.
