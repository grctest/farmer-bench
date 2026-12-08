# Consequence audit — combines and headers

Scope: `combine_class7`, `combine_class9`, `grain_header_20ft`, `corn_header_8row`;
trucks, bins, dryer, fields and markets only as coupling paths.

## Run identity

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd, baseline,
standard, pragmatist, 365 days (730 for stored-lot/year memory). **Runtime not
re-probed.**

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional**.

Enhancement pass: 3 findings re-derived - 0 confirmed, 0 corrected, 3
invalidated (FB-EQ04-01: settlement already applies the base rotor loss and
stamps the lot; FB-EQ04-02: wrong-header settlement is reachable by design
through `mismatchOverride`; FB-EQ04-03: rock presence is wired from
`field.stoneLoad`), 0 new. Runtime was not re-probed.

Technical support: combine settings convert to rotor loss and cracked-grain
dockage and are applied once to the harvest lot (`combineLossFromSettings`,
`hasCombineLossApplied`; the machinery-side `applyCombineLoss` is redundant for
settlement lots). Header mismatch is refused at order creation unless the caller
explicitly acknowledges it with `mismatchOverride`, in which case the mismatch
is priced (`headerMismatchAtOrder`, `headerMismatchOutcome`). Rock ingestion
prices damage + 2-day downtime from persisted stone load (`rockIngestionOutcome`,
`applyHarvestDowntime`). Headers take their own cutterbar breakage hazard from
cutting hours (`headerBreakageHazard`, `workingHeaderMachineId`). Fire/spill/sale
use the shared machinery seams.

Economic result: no confirmed economic defect remains. The harvest settlement
applies the 2% base rotor loss for an overdue combine even with no configured
settings (`crop-completion-harvest.ts:802-816`, `:1319`) and stamps the lot so
the machinery-side `applyCombineLoss` cannot double-apply
(`machinery-system.ts:1521`); that secondary pass is therefore dead for
settlement lots. Buyer refusal across all grain outlets remains unverified.

## Files

`gate-01…10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Opening fleet has `combine_class7` and both headers; `combine_class9` is
  purchase-only (T2, 35-day lead).
- `combine_class7` catalog fuel tank is 500 L (grain tank 350 bu); `combine_class9`
  is 700 L (420 bu).
