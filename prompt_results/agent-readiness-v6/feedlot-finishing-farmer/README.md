# Feedlot finishing farmer - agent readiness audit

Narrow strategy audited: a finishing enterprise that buys feeder cattle, converts feed to gain and sells at weight, with no breeding or calving branch.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed**.

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged by the enhancement pass). Purchase identity, liveweight gain, ration completeness, sale gates and the no-calving guard are all present and wired; the main gap remains that `feedConversionAtWeight` is a readout only and does not drive gain.

### Enhancement pass

Re-verified against current source: F103-N1 confirmed in substance with one
citation corrected (`feedConversionAtWeight`'s third readout is
`registry-livestock-depth.ts:621`, not `engine/livestock-depth.ts`); F103-N2
confirmed (`weanedHeadPremiumCents` pays feedlot, `livestock-growth.ts:326-333`);
F103-N3 confirmed (`livestock-cohorts.ts:681-686`). The prior High F103-01 is
invalidated: `breedable('feedlot')` and `breedingSpeciesForHerd('feedlot')`
both return null (`advanced-reproduction.ts:128-134`,
`registry-livestock-sales.ts:1530-1540`). No new findings.

Counts: 2 confirmed / 1 corrected / 1 invalidated / 0 new.

## Technical vs economic result

- Technical: feeder identity, gain, ration and sale gates trace to real handlers and engine mutations. The prior F103-01 calving/premium claim is not reproducible in current source.
- Economic: not verified by a run. Purchase weight 380 kg and market weight 650 kg imply ~270 kg of gain; at FCR 6 that is ~1.6 t of feed per head. Margin depends on feed and sale price and is unproven.

## Index

| File | Stage |
| --- | --- |
| [stage-1-feeder-identity.md](stage-1-feeder-identity.md) | Feeder identity |
| [stage-2-gain-math.md](stage-2-gain-math.md) | Gain math |
| [stage-3-ration-discipline.md](stage-3-ration-discipline.md) | Ration discipline |
| [stage-4-sale-gates.md](stage-4-sale-gates.md) | Sale gates |
| [stage-5-no-calving-branch.md](stage-5-no-calving-branch.md) | No calving branch |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Verification record |

Evidence labels: source-verified (file:line) / committed-artifact / runtime-probed / historical.
