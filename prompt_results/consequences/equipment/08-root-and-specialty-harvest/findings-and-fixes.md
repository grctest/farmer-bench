# Findings and fixes - root and specialty harvest

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-08-01 - Medium - Beet lifter is power-gated behind a second major purchase

- File/symbol: `equipment.json` (`beet_defoliator_lifter.required_power_hp = 200`)
  and `scheduler/machine-capability.ts#machineCapabilityVerdict` (hp check).
- Caller chain: beet harvest order -> capability verdict compares the bound
  power unit's `power_hp` with 200; the largest opening tractor is 150 hp and
  the 300 hp unit is a 21-day lead at 16,000,000c.
- Before/after: with the lifter bought but no 300 hp tractor, every beet order
  is refused `IMPLEMENT_INCOMPATIBLE`; the 8,500,000c lifter sits idle.
- Ledger/NAV: idle capital and depreciation.
- Fix: none required in code; disclose the joint requirement in the equipment
  advisory and the prompt (buyer guidance), or lower the lifter's required hp to
  the 150 hp unit if that is the modelled intent.
- Regressions:
  - Negative: lifter + 150 hp tractor -> refusal names the hp shortfall.
  - Positive: lifter + 300 hp tractor -> order activates.

### F-08-02 - Medium - 35/42-day specialist leads cannot relieve an in-season breakdown

- File/symbol: `equipment.json` lead times; `machinery.ts#repairPartsDelayDays`
  (2/5 days); `shop.ts#quoteCustomHireReplacement`.
- Before/after: a broken specialist in its only window is out for the repair
  downtime plus parts, and a purchased replacement cannot arrive within the
  window.
- Fix: rely on custom-hire cover (already priced) or disclose the lead in the
  breakdown alert.
- Regressions: Negative: break the lifter mid-window -> order pauses and the
  alert names custom hire. Positive: hire cover within the window -> window
  preserved without minting capacity.

### F-08-03 - Low - Root frost loss is capped per exposure call

- File/symbol: `crop-quality.ts#rootFrostExposureLossPct` (0.5%/degree, cap 5)
  and `#applyRootFrostExposure`.
- Before/after: each Night call re-caps at 5%, so a multi-night freeze applies up
  to 5% per night rather than a single bounded event.
- Fix: accumulate against a per-lot seasonal cap or document per-night semantics.
- Regressions: Negative: two cold nights -> cumulative loss disclosed; Positive:
  protected clamp -> zero loss.
