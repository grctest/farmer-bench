import { Elysia } from 'elysia';
import type { ServerContext } from '../context.ts';
import { notFound, ok } from '../errors.ts';
import type { RequestContext } from '../http.ts';
import { readLensEvidence } from '../lens-evidence.ts';

// @lat: [[operator-dashboard#Operator dashboard#Read-only evidence routes#Run, season and lens routes#Lens evidence routes]]
/**
 * The committed lens counterfactual artifact, reconciled read-only. There is
 * deliberately no replay endpoint: a replay runs the engine for minutes and
 * belongs to the CLI, so the desk reports `not-replayed` instead.
 */
export function createLensRoutes(_context: ServerContext) {
  return new Elysia({ name: 'lens-routes' }).get(
    '/api/reference/lenses',
    async ({ request }: RequestContext) => {
      const evidence = await readLensEvidence();
      if (evidence === undefined) {
        throw notFound('Reference lens artifact is not available');
      }
      return ok(request, evidence);
    },
  );
}
