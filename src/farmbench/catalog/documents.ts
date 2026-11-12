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
        ?.map(
          (validationError) =>
            `${validationError.instancePath || '/'} ${validationError.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid documents catalog: ${details}`);
  }
  const catalog = value as DocumentsCatalog;
  assertDocumentReferences(catalog);
  return catalog;
}

/** Maximum retrievable document body in words. */
export const MAX_DOCUMENT_WORDS = 5000;

/** Counts whitespace-separated words in a document body. */
export function countDocumentWords(body: string): number {
  const words = body
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  return body.trim().length === 0 ? 0 : words.length;
}

/** Retrieves a document by id or throws with a precise path. */
export function getDocument(
  catalog: DocumentsCatalog,
  id: string,
): DocumentsCatalog['documents'][number] {
  const document = catalog.documents.find((entry) => entry.id === id);
  if (document === undefined) {
    throw new RangeError(`documents.documents references unknown id "${id}"`);
  }
  const words = countDocumentWords(document.body);
  if (words > MAX_DOCUMENT_WORDS) {
    throw new RangeError(
      `documents.documents "${id}" exceeds word-count limit ${MAX_DOCUMENT_WORDS} (has ${words})`,
    );
  }
  return document;
}

/** Enforces unique IDs and word-count limits at load time. */
function assertDocumentReferences(catalog: DocumentsCatalog): void {
  const seen = new Set<string>();
  for (const [index, document] of catalog.documents.entries()) {
    if (seen.has(document.id)) {
      throw new TypeError(
        `documents.documents[${index}].id duplicates "${document.id}"`,
      );
    }
    seen.add(document.id);
    const words = countDocumentWords(document.body);
    if (words > MAX_DOCUMENT_WORDS) {
      throw new TypeError(
        `documents.documents[${index}] exceeds word-count limit ${MAX_DOCUMENT_WORDS} (has ${words})`,
      );
    }
  }
}
