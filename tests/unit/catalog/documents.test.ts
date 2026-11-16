/** Documents catalog retrieval. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  countDocumentWords,
  getDocument,
  loadDocumentsCatalog,
  MAX_DOCUMENT_WORDS,
  parseDocumentsCatalog,
} from '../../../src/farmbench/catalog/documents.ts';

/** Retrieval and word-count limits work. */
// @lat: [[unit-catalog#Catalog unit tests#documents catalog retrieval]]
describe('documents catalog retrieval', () => {
  test('retrieves shipped documents by id within the word-count limit', async () => {
    const catalog = await loadDocumentsCatalog();
    expect(catalog.documents.length).toBeGreaterThan(0);
    for (const entry of catalog.documents) {
      const retrieved = getDocument(catalog, entry.id);
      expect(retrieved.title.length).toBeGreaterThan(0);
      expect(countDocumentWords(retrieved.body)).toBeLessThanOrEqual(
        MAX_DOCUMENT_WORDS,
      );
    }
  });

  test('counts words with whitespace splitting', () => {
    expect(countDocumentWords('40-acre home place lease')).toBe(4);
    expect(countDocumentWords('  spaced   out  ')).toBe(2);
    expect(countDocumentWords('')).toBe(0);
  });

  test('rejects unknown document ids', async () => {
    const catalog = await loadDocumentsCatalog();
    expect(() => getDocument(catalog, 'DOC-999')).toThrow(/unknown id/);
  });

  test('rejects documents exceeding the word-count limit', async () => {
    const catalog = await loadDocumentsCatalog();
    const oversized = structuredClone(catalog);
    const first = oversized.documents[0];
    if (first === undefined) throw new Error('Documents fixture is empty');
    first.body = Array.from(
      { length: MAX_DOCUMENT_WORDS + 1 },
      () => 'word',
    ).join(' ');
    expect(() => parseDocumentsCatalog(oversized)).toThrow(/word-count limit/);
  });

  test('rejects duplicate document ids', async () => {
    const catalog = await loadDocumentsCatalog();
    const duplicate = structuredClone(catalog);
    const first = duplicate.documents[0];
    const second = duplicate.documents[1];
    if (first === undefined || second === undefined) {
      throw new Error('Documents fixture has too few entries');
    }
    second.id = first.id;
    expect(() => parseDocumentsCatalog(duplicate)).toThrow(/duplicates/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MAX_DOCUMENT_WORDS).not.toBeAny();
expectTypeOf(countDocumentWords).not.toBeAny();
expectTypeOf(getDocument).not.toBeAny();
expectTypeOf(loadDocumentsCatalog).not.toBeAny();
expectTypeOf(parseDocumentsCatalog).not.toBeAny();
