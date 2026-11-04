import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type LabourMarketCatalog, LabourMarketSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(LabourMarketSchema);

export async function loadLabourMarketCatalog(): Promise<LabourMarketCatalog> {
  const dir = fileURLToPath(new URL('./data/labour/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'labour.json')).json();
  return parseLabourMarketCatalog(catalog);
}

export function parseLabourMarketCatalog(value: unknown): LabourMarketCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map((e) => `${e.instancePath || '/'} ${e.message ?? 'is invalid'}`)
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid labour catalog: ${details}`);
  }
  return value as LabourMarketCatalog;
}
