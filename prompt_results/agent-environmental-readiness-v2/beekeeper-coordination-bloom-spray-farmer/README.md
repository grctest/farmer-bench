# Beekeeper-coordination bloom-spray farmer - environmental readiness audit (re-audit)

Lens: spraying blooming crops beside hives poisons colonies and docks standing,
and coordination should change the outcome. Fixed seed, 365 days, public tools.

Re-audit after remediation: every claim in the prompt's "Current implementation
notes (post-remediation)" was re-checked against current `src/`, and every finding
in the previous `findings-and-fixes.md` was re-decided. No runtime probe, test,
check chain or full-season run was executed - this is a static audit.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed** (none), **historical** (previous report).

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-application-legality.md](02-application-legality.md) |
| 3 | [03-off-target-drift.md](03-off-target-drift.md) |
| 4 | [04-colony-poisoning.md](04-colony-poisoning.md) |
| 5 | [05-coordination.md](05-coordination.md) |
| 6 | [06-standing-yield.md](06-standing-yield.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The settlement half of the loop is real: hive drift exposure rolls a seeded
chance, damages colony health, and a coordinated notice suppresses that damage;
beekeeper fallout docks neighbour standing (and mirrors reputation); the
pollination-contract fee dock is posted; and the harvest bee-hazard factor is
applied. But the coordination half is not decision-real:

- **High - the label gate cannot be coordinated around.** Strict label policy is
  the enforced default (`strictLabelPolicy` returns true when unconfigured), and
  `POLLINATOR` is a strict blocking reason. Since every product is
  bloom-restricted and `coloniesForaging` is true for any apiary, an agent with
  hives can never spray a flowering field - even with a pollinator notice. The
  `spray_field` description and `lat.md/tool-domains.md` still promise a
  "standard" mode that does not exist. (H1)
- **High - the notice is matched to the wrong field.** The apiary drift tick looks
  up the notice for the hive's seam field, not the sprayed field, so a notice for
  one field can shield a hive from a spray on another, and the correct notice does
  nothing. (H2)
- The previous Mediums on the flat bee-hazard boolean and the free, field-wide,
  condition-free notice are still present; drift exposure still ignores hive-field
  distance, rolls per phase instead of per day, and the notice cap is a lifetime
  lockout. Coordination state is barely observable from the agent surface.

Previous findings: 1 resolved (M3), 1 partially resolved (L1), 3 still present
(M1, M2, L2). New: 12 (2 High, 5 Medium, 5 Low).

## Key sources

`src/farmbench/engine/application-constraints.ts#pollinatorAllowed`,
`#driftOffTarget`, `#CROP_PROTECTION_LABELS`;
`src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy`,
`#STRICT_BLOCKING_LABEL_REASONS`, `#checkZoneSprayBlocks`;
`src/farmbench/engine/bees.ts#createApiarySystem`,
`#beeDriftExposureFactor`, `#updateColony`;
`src/farmbench/engine/apiary-quality.ts#beekeeperFallout`,
`#driftExposureForPlacement`, `#assessHiveSiting`;
`src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`;
`src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor`;
`src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`,
`#pollinatorNoticeActive`;
`src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`;
`src/farmbench/engine/observe.ts#buildObservation`;
`lat.md/compliance-trade.md#Application label checks`,
`lat.md/community-welfare.md#Community standing`,
`lat.md/livestock.md#Apiary`, `lat.md/tool-domains.md`.
