/** Loads and validates the lifecycle-chain data file used by CI and tools. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Type } from '@sinclair/typebox';
import Ajv from 'ajv';

const ChainDutySchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    title: Type.String({ minLength: 1 }),
    tool_names: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    time_cost_minutes: Type.Integer({ minimum: 0 }),
    consequence: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the chains catalog section of the catalog. */
export const ChainsCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    chains: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          title: Type.String({ minLength: 1 }),
          season_start_day: Type.Integer({ minimum: 1, maximum: 365 }),
          season_end_day: Type.Integer({ minimum: 1, maximum: 365 }),
          duties: Type.Array(ChainDutySchema, { minItems: 1 }),
        },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
    provenance: Type.Object(
      {
        source: Type.String({ minLength: 1 }),
        confidence: Type.String({ minLength: 1 }),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

/** Validated chains catalog record derived from its TypeBox schema. */
export type ChainsCatalog = import('@sinclair/typebox').Static<
  typeof ChainsCatalogSchema
>;

const validate = new Ajv({ allErrors: true }).compile(ChainsCatalogSchema);

/** Loads and validates the bundled lifecycle-chain data file. */
export async function loadChainsCatalog(): Promise<ChainsCatalog> {
  const dir = fileURLToPath(new URL('./data/chains/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'chains.json')).json();
  return parseChainsCatalog(catalog);
}

/** Validates raw chain data and rejects duplicate chain/duty IDs. */
export function parseChainsCatalog(value: unknown): ChainsCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid chains catalog: ${details}`);
  }
  const catalog = value as ChainsCatalog;
  const chainIds = new Set<string>();
  for (const chain of catalog.chains) {
    if (chainIds.has(chain.id)) {
      throw new TypeError(`Duplicate chain ID: ${chain.id}`);
    }
    chainIds.add(chain.id);
    const dutyIds = new Set<string>();
    for (const duty of chain.duties) {
      if (dutyIds.has(duty.id)) {
        throw new TypeError(`Duplicate duty ${duty.id} in chain ${chain.id}`);
      }
      dutyIds.add(duty.id);
    }
  }
  return catalog;
}
