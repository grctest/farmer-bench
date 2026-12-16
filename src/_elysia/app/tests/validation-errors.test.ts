import { describe, expect, test } from 'bun:test';
import { Type } from '@sinclair/typebox';
import { ParseError, ValidationError } from 'elysia';
import { ApiError, toApiError } from '../src/errors.ts';

// @lat: [[operator-dashboard#Protocol and errors#OpenAPI contract]]
interface FieldDetail {
  readonly path: string;
  readonly message: string;
}

function fieldsOf(error: ApiError): FieldDetail[] {
  return (error.details as { fields: FieldDetail[] }).fields;
}

describe('Elysia validation error mapping', () => {
  test('maps a body ValidationError to a BAD_REQUEST with field details', () => {
    const schema = Type.Object({
      name: Type.String(),
      count: Type.Integer({ minimum: 1 }),
    });
    const mapped = toApiError(
      new ValidationError('body', schema, { count: 0 }),
    );
    expect(mapped).toBeInstanceOf(ApiError);
    expect(mapped.code).toBe('BAD_REQUEST');
    expect(mapped.status).toBe(400);
    const fields = fieldsOf(mapped);
    expect(fields.length).toBeGreaterThan(0);
    for (const field of fields) {
      expect(typeof field.path).toBe('string');
      expect(typeof field.message).toBe('string');
    }
  });

  test('bounds the field list to ten entries', () => {
    const schema = Type.Object(
      Object.fromEntries(
        Array.from({ length: 12 }, (_, index) => [`k${index}`, Type.String()]),
      ),
    );
    const value = Object.fromEntries(
      Array.from({ length: 12 }, (_, index) => [`k${index}`, index]),
    );
    const mapped = toApiError(new ValidationError('body', schema, value));
    expect(fieldsOf(mapped)).toHaveLength(10);
  });

  test('maps a parse failure to a BAD_REQUEST', () => {
    const mapped = toApiError(new ParseError(new Error('malformed')));
    expect(mapped.code).toBe('BAD_REQUEST');
    expect(mapped.status).toBe(400);
  });
});
