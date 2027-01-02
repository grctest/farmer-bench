/** Defines machine and implement data, then validates operation compatibility across the fleet. */
import { type Static, Type } from '@sinclair/typebox';
import { CropIdSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Operations catalogs]]
/** Field, transport and facility operations that require a machine chain. */
export const EQUIPMENT_OPERATIONS = [
  'till',
  'plant',
  'fertilize',
  'spray',
  'weed',
  'terminate_cover',
  'irrigate_run',
  'winterise_irrigation',
  'harvest',
  'unload_grain',
  'roll',
  'mulch',
  'stone_pick',
  'bale_straw',
  'mow_forage',
  'rake_forage',
  'bale_forage',
  'haul',
  'transport_machine',
  'construct',
  'cut_flowers',
] as const;

/** Named equipment operation variant used across equipment. */
export type EquipmentOperation = (typeof EQUIPMENT_OPERATIONS)[number];

const OperationSchema = Type.Union(
  EQUIPMENT_OPERATIONS.map((operation) => Type.Literal(operation)),
);

const EquipmentKindSchema = Type.Union([
  Type.Literal('tractor'),
  Type.Literal('planter'),
  Type.Literal('sprayer'),
  Type.Literal('combine'),
  Type.Literal('truck'),
  Type.Literal('tillage'),
  Type.Literal('spreader'),
  Type.Literal('weeder'),
  Type.Literal('roller'),
  Type.Literal('mulcher'),
  Type.Literal('stone_picker'),
  Type.Literal('mower'),
  Type.Literal('baler'),
  Type.Literal('header'),
  Type.Literal('loader'),
  Type.Literal('irrigation'),
  Type.Literal('specialist'),
]);

const MountSchema = Type.Union([
  Type.Literal('tractor'),
  Type.Literal('combine'),
  Type.Literal('loader'),
  Type.Literal('self_propelled'),
]);

const ProvenanceSchema = Type.Object(
  {
    source: Type.Union([
      Type.Literal('estimate'),
      Type.Literal('fs25_reference'),
      Type.Literal('isu_extension'),
      Type.Literal('usda_nass'),
    ]),
    confidence: Type.Union([
      Type.Literal('low'),
      Type.Literal('medium'),
      Type.Literal('high'),
    ]),
  },
  { additionalProperties: false },
);

const NullableNumberSchema = Type.Union([
  Type.Number({ exclusiveMinimum: 0 }),
  Type.Null(),
]);

/** TypeBox schema validating the machine section of the catalog. */
export const MachineSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    kind: EquipmentKindSchema,
    tier: Type.Union([
      Type.Literal('T1'),
      Type.Literal('T2'),
      Type.Literal('T3'),
    ]),
    mount: MountSchema,
    power_hp: NullableNumberSchema,
    required_power_hp: NullableNumberSchema,
    working_width_m: NullableNumberSchema,
    working_speed_kph: NullableNumberSchema,
    acres_per_hour: NullableNumberSchema,
    fuel_l_per_hour: NullableNumberSchema,
    fuel_l_per_km: NullableNumberSchema,
    grain_tank_bu: NullableNumberSchema,
    payload_tons: NullableNumberSchema,
    /**
     * Unladen truck + trailer tare weight in pounds. Purpose: the GVW gate
     * adds the published tare to the grain load so the 80,000 lb legal limit
     * binds at the 25-short-ton payload. Owner: catalog/equipment; Sync:
     * matches `tare_lb` in equipment.json.
     */
    tare_lb: Type.Optional(
      Type.Union([Type.Number({ exclusiveMinimum: 0 }), Type.Null()]),
    ),
    purchase_price_cents: Type.Integer({ minimum: 1 }),
    used_price_cents: Type.Union([Type.Integer({ minimum: 1 }), Type.Null()]),
    lease_cents_per_month: Type.Union([
      Type.Integer({ minimum: 1 }),
      Type.Null(),
    ]),
    /** Dealer lead time in days for a new unit; 0 means yard-immediate. */
    lead_time_days: Type.Integer({ minimum: 0, maximum: 365 }),
    /** On-board fuel tank in litres; null for implements that burn via the tractor. */
    fuel_capacity_l: Type.Union([Type.Integer({ minimum: 1 }), Type.Null()]),
    /** Concurrent animal stalls for a milking parlor; absent on other machines. */
    stalls: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
    /**
     * Rated loader lift capacity in tonnes. Purpose: overload and tip-hazard
     * settlement reads the catalog rating instead of a caller argument.
     * Owner: catalog/equipment; Sync: matches `ratedLoadT` in equipment.json.
     */
    ratedLoadT: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    /**
     * Construct sub-tasks this loader/attachment is suitable for.
     * Purpose: the construct gate reads suitability from the catalog row.
     * Owner: catalog/equipment; Sync: values come from `CONSTRUCT_SUB_TASKS`.
     */
    suitableConstructTasks: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    ),
    /** Bulk liquid capacity in litres; absent on machines without a tank. */
    milk_capacity_l: Type.Optional(Type.Integer({ minimum: 1 })),
    /**
     * Provisional bare implement weight in kg. Owner: catalog estimate (low
     * confidence); Sync: only tractor-drawn implements carry it, and the
     * planting compaction fold reads it when no configured weight is stamped.
     */
    implement_weight_kg: Type.Optional(
      Type.Integer({ minimum: 1, maximum: 20_000 }),
    ),
    capabilities: Type.Array(OperationSchema, {
      minItems: 1,
      uniqueItems: true,
    }),
    crop_scope: Type.Array(CropIdSchema, { uniqueItems: true }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the starting machine section of the catalog. */
export const StartingMachineSchema = Type.Object(
  {
    machine_id: Type.String({ minLength: 1 }),
    condition: Type.Integer({ minimum: 0, maximum: 100 }),
    engine_hours: Type.Union([Type.Number({ minimum: 0 }), Type.Null()]),
    resale_value_cents: Type.Integer({ minimum: 0 }),
    provenance: Type.Optional(ProvenanceSchema),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the equipment catalog section of the catalog. */
export const EquipmentCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    machines: Type.Array(MachineSchema, { minItems: 1 }),
    starting_fleet: Type.Array(StartingMachineSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated machine record derived from its TypeBox schema. */
export type Machine = Static<typeof MachineSchema>;
/** Validated starting machine record derived from its TypeBox schema. */
export type StartingMachine = Static<typeof StartingMachineSchema>;
/** Validated equipment catalog record derived from its TypeBox schema. */
export type EquipmentCatalog = Static<typeof EquipmentCatalogSchema>;

/** Loads the machine and implement catalog shipped with the benchmark. */
export async function loadEquipmentCatalog(): Promise<EquipmentCatalog> {
  const input: unknown = await Bun.file(
    new URL('./data/equipment.json', import.meta.url),
  ).json();
  return parseEquipmentCatalog(input);
}

/** Validates machine records and the implement/operation compatibility graph. */
export function parseEquipmentCatalog(value: unknown): EquipmentCatalog {
  const catalog = validateCatalogValue<EquipmentCatalog>(
    EquipmentCatalogSchema,
    value,
    'equipment catalog',
  );
  const byId = new Map<string, Machine>();
  for (const [index, machine] of catalog.machines.entries()) {
    if (byId.has(machine.id)) {
      throw new TypeError(`Duplicate machine ID: ${machine.id}`);
    }
    byId.set(machine.id, machine);
    validateMachine(index, machine);
  }

  const startingIds = new Set<string>();
  for (const [index, starting] of catalog.starting_fleet.entries()) {
    if (startingIds.has(starting.machine_id)) {
      throw new TypeError(
        `equipment.starting_fleet[${index}].machine_id duplicates "${starting.machine_id}"`,
      );
    }
    startingIds.add(starting.machine_id);
    if (!byId.has(starting.machine_id)) {
      throw new TypeError(
        `equipment.starting_fleet[${index}].machine_id references unknown machine "${starting.machine_id}"`,
      );
    }
  }

  assertNoOrphanImplements(catalog);
  assertOperationCoverage(catalog);
  return catalog;
}

/** Checks per-machine numeric ranges and crop scope consistency. */
export function validateMachine(index: number, machine: Machine): void {
  if (machine.kind === 'header' && machine.mount !== 'combine') {
    throw new TypeError(
      `equipment.machines[${index}].mount must be "combine" for a header`,
    );
  }
  if (machine.crop_scope.length === 0 && machine.kind === 'header') {
    throw new TypeError(
      `equipment.machines[${index}].crop_scope must list compatible crops for a header`,
    );
  }
  if (machine.mount === 'tractor' && machine.required_power_hp === null) {
    throw new TypeError(
      `equipment.machines[${index}].required_power_hp is required for a tractor-mounted implement`,
    );
  }
  if (machine.power_hp !== null && machine.power_hp <= 0) {
    throw new TypeError(
      `equipment.machines[${index}].power_hp must be positive`,
    );
  }
  // Published capacity is authoritative for work orders: a positive speed
  // disciplines deep-draft implements so a caller cannot double their acres/h.
  if (
    machine.working_speed_kph !== null &&
    machine.working_speed_kph !== undefined &&
    !(machine.working_speed_kph > 0)
  ) {
    throw new TypeError(
      `equipment.machines[${index}].working_speed_kph must be positive when published`,
    );
  }
}

/** Requires every tractor-mounted implement to have a tractor that can pull it. */
function assertNoOrphanImplements(catalog: EquipmentCatalog): void {
  const tractors = catalog.machines.filter(
    (machine) => machine.kind === 'tractor' && machine.power_hp !== null,
  );
  for (const machine of catalog.machines) {
    if (machine.mount !== 'tractor') {
      continue;
    }
    const requiredPower = machine.required_power_hp ?? 0;
    const hasCompatibleTractor = tractors.some(
      (tractor) => (tractor.power_hp ?? 0) >= requiredPower,
    );
    if (!hasCompatibleTractor) {
      throw new TypeError(
        `equipment machine "${machine.id}" requires ${requiredPower} hp but no tractor is powerful enough`,
      );
    }
  }
}

/** Requires at least one direct or tractor-implement chain per field operation. */
function assertOperationCoverage(catalog: EquipmentCatalog): void {
  const direct = new Set<EquipmentOperation>();
  const implement = new Set<EquipmentOperation>();
  for (const machine of catalog.machines) {
    for (const capability of machine.capabilities) {
      if (machine.mount === 'tractor') {
        implement.add(capability);
      } else {
        direct.add(capability);
      }
    }
  }

  const missing = EQUIPMENT_OPERATIONS.filter(
    (operation) => !direct.has(operation) && !implement.has(operation),
  );
  if (missing.length > 0) {
    throw new TypeError(
      `equipment catalog has no machine chain for operations: ${missing.join(', ')}`,
    );
  }
}
