# Gate 4 - Propagating

Real paths reach fields, crops, ditches/culverts/lanes/fences, drainage, workers,
neighbors and shared capacity.

## Verified propagation (source-verified)

- **Asset -> field access:** `infrastructureBlocksField` blocks work only for
  failed access/drainage asset kinds; `infrastructureFieldGate` names the asset
  ids, kinds and repair tool (`infrastructure-assets.ts:1249+`).
- **Asset -> drainage:** `effectiveDrainageCoefficientMmPerDay` derates for
  failed ditch/culvert/lane/entrance assets (`tile-drainage.ts`), reaching
  waterlogging, trafficability and yields.
- **Storm/flood -> assets/machines/structures:** event callers at
  `events.ts:1192-1230` write condition and resale loss once per event.
- **Machine -> crops:** harvest stone damage and compaction reach field and lot
  truth; a failed machine pauses its orders and blocks rebinding.
- **Worker:** fatigue/injury gates assignment; the loader safety gate computes
  injury risk (but has no live order path - F2).
- **Neighbour:** drift/crop-damage complaints move standing; construct defects
  in shared ditches can only affect the farm's own assets.
- **Shared capacity:** a broken loader consumes the same crew/machine slots and
  pauses every construct order it was bound to.

## Verdict

Propagation is real for infrastructure/drainage/access, storm, machine
breakdown and worker availability. Misuse/overload and tip hazard do not
propagate because they are never settled.
