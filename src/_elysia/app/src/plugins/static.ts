import { staticPlugin } from '@elysia/static';
import type { Elysia } from 'elysia';

export async function staticRoutes(assets: string): Promise<Elysia> {
  return staticPlugin({
    assets,
    prefix: '/',
    indexHTML: true,
  });
}
