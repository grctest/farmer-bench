# Findings and fixes — machine-age-condition farmer

**Evidence legend.** `[SV]` source-verified. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed reference artifact. No live provider invoked.

## F-01 — HIGH (open): repairs collapse NAV despite a reported positive value gain
`[SV][RP]` `withRecomputedResale` (`engine/machinery.ts:453-466`) writes the haircut basis over an opening-fleet condition-only resale; seed-1 repair changed resale 1,800,000→467,308 (−1,332,692) while `repairValueGainCents` (`:896-909`) reported +129,808. `collectRawSums` (`engine/scoring.ts:549-552`) consumes the field, so NAV moves opposite to the readout.
**Fix:** stamp opening fleet on the same basis and compute reported gain from the persisted pre-write `resaleValueCents`; add a NAV-delta regression test.

## F-02 — MEDIUM (open): no machinery valuation opportunity in `buildObservation`
`[SV][RP]` Seed-1 sales slice lacked machine rows; valuation requires `get_machinery_status`.
**Fix:** publish a machinery valuation/sale slice with enabling tools.

## F-03 — LOW (open): caller price silently ignored on machine sale
`[SV][RP]` `sell_machine` (`tools/registry/machinery.ts:1502-1637`) does not echo ignored price keys.
**Fix:** add `ignoredArgs` reporting as in `sell_structure`.

## Now fixed (not counted as open)
- `machineAgeYears` / `AUCTION_AGE_DEPRECIATION_PER_YEAR` are live settlement callers (`engine/machinery.ts:488,1593-1611`).
- `fullConditionValueCents` is a stable stamped basis (`:386-397,459-465`); `USED_MACHINE_CONDITION` is a live buy stamp (`machinery.ts:1204-1233`).
- `collectRawSums` uses live `resaleValueCents`, not stale purchase cost (stale v2 suspicion resolved).
- `evaluateValidityGates` is a publication gate and never gated valuation; the prompt's validity suspicion is not applicable in current source.

## Runtime status
F-01/F-02/F-03 `[RP]` executed with local Bun 1.4.5 on `seed:'1'`; `[CA]` lens delta is a proxy transform (stage 8).
