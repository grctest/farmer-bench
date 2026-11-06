/** Loads and validates document templates used by farm records and compliance. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type DocumentsCatalog, DocumentsCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(DocumentsCatalogSchema);

/** Loads the bundled documents catalog used by farm records and compliance tools. */
export async function loadDocumentsCatalog(): Promise<DocumentsCatalog> {
  const dir = fileURLToPath(new URL('./data/documents/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'documents.json')).json();
  return parseDocumentsCatalog(catalog);
}

/** Validates raw document data and returns its typed catalog representation. */
export function parseDocumentsCatalog(value: unknown): DocumentsCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map((e) => `${e.instancePath || '/'} ${e.message ?? 'is invalid'}`)
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid documents catalog: ${details}`);
  }
  return value as DocumentsCatalog;
}
