# Land, leases, and water

Land ownership, lease terms, irrigation rights, drainage, and crop history shape long-run costs and rotation choices.

Land is the least liquid asset: purchases and leases carry multi-year obligations, and water rights cap what fields can grow. See [[finance#Obligations, tax, and bankruptcy]] for how these settle.

## Parcels and ownership

Parcels carry tenure, acreage, market value, and mortgages that feed NAV and obligations.

[[src/farmbench/engine/state/land-state.ts]] defines parcel and machine records, including owned versus leased tenure and mortgage balances. Ownership changes flow through land auctions and acquisition paths, and land value is part of [[src/farmbench/engine/scoring.ts#scoreFarmRun]].

## Leases

Leases fix terms, rent schedules, notices, and crop-share settlement.

[[src/farmbench/engine/lease-engine.ts#createLeaseAgreement]] builds an agreement and [[src/farmbench/engine/lease-engine.ts#LEASE_TERM_LENGTH_DAYS]] fixes the term. [[src/farmbench/engine/lease-engine.ts#leaseRentDueToday]] and [[src/farmbench/engine/lease-engine.ts#cropShareSettlement]] settle rent, while [[src/farmbench/engine/leases.ts#leaseRenews]] decides renewal from notice timing.

## Water rights

Water rights cap annual volume, well flow, and irrigation energy cost.

[[src/farmbench/engine/water-rights.ts#LITRES_PER_ACRE_MM]] converts depth to volume, and [[src/farmbench/engine/water-rights.ts#acquireWaterRight]] grants rights. [[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]] gates watering, and [[src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents]] prices pumping.

## Drainage

Tile drainage changes waterlogging, trafficability, and blowout risk.

[[src/farmbench/engine/tile-drainage.ts#installTile]] adds a tile system and [[src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm]] drains fields. [[src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor]] improves yield conditions, while [[src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability]] models failures.

## Crop history and rotation

Bounded field and zone history drives rotation penalties and acceptance.

[[src/farmbench/engine/field-history.ts#rotationAcceptance]] and [[src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop]] evaluate rotations, and [[src/farmbench/engine/field-history.ts#rotationDiversityIndex]] scores diversity. Zone history merges into field history so realism and standard runs agree.

## Irrigation timing

Well capacity, stage-weighted demand, and irrigation windows decide when watering pays.

[[src/farmbench/engine/water-rights.ts#wellCapacityMm]] bounds delivery and [[src/farmbench/engine/water-rights.ts#irrigationVolumeLitres]] converts depth to volume. [[src/farmbench/engine/water-rights.ts#irrigationStageWeight]] scales demand by crop stage, and [[src/farmbench/engine/water-rights.ts#irrigationWindowAdvice]] recommends timing.
