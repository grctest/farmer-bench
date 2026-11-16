/** Shared catalog validator: typed decode and stable error codes. */
import { describe, expect, test } from 'bun:test';
import { Type } from '@sinclair/typebox';
import { expectTypeOf } from 'expect-type';
import { parseEventsCatalog } from '../../../src/farmbench/catalog/events.ts';
import { validateCatalogValue } from '../../../src/farmbench/catalog/validate.ts';
import {
  FarmBenchError,
  FarmBenchValidationError,
} from '../../../src/farmbench/core/errors.ts';

const WidgetSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    count: Type.Integer({ minimum: 0 }),
  },
  { additionalProperties: false },
);

interface Widget {
  readonly id: string;
  readonly count: number;
}

// @lat: [[unit-catalog#Catalog unit tests#validateCatalogValue]]
describe('validateCatalogValue', () => {
  test('returns the typed value when the schema matches', () => {
    const value: unknown = { id: 'w-1', count: 3 };
    const decoded: Widget = validateCatalogValue<Widget>(
      WidgetSchema,
      value,
      'widget catalog',
    );
    expect(decoded).toEqual({ id: 'w-1', count: 3 });
  });

  test('throws a catchable FarmBenchValidationError on mismatch', () => {
    try {
      validateCatalogValue<Widget>(
        WidgetSchema,
        { id: '', count: -1, extra: true },
        'widget catalog',
      );
      throw new Error('unreachable: invalid catalog must throw');
    } catch (error) {
      expect(error).toBeInstanceOf(FarmBenchValidationError);
      expect(error).toBeInstanceOf(FarmBenchError);
      expect((error as FarmBenchValidationError).code).toBe('VALIDATION_ERROR');
      expect((error as Error).message).toContain('Invalid widget catalog:');
    }
  });

  test('catalog loaders surface the stable code, not just the message', () => {
    try {
      parseEventsCatalog({ nope: true });
      throw new Error('unreachable: invalid events must throw');
    } catch (error) {
      expect(error).toBeInstanceOf(FarmBenchValidationError);
      expect((error as FarmBenchValidationError).code).toBe('VALIDATION_ERROR');
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(FarmBenchError).not.toBeAny();
expectTypeOf(FarmBenchValidationError).not.toBeAny();
expectTypeOf(parseEventsCatalog).not.toBeAny();
expectTypeOf(validateCatalogValue).not.toBeAny();
