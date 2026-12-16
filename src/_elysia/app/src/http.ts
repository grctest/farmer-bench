// @lat: [[operator-dashboard#Operator dashboard#Server entry and HTTP#Request context#HTTP context types]]
export interface HttpSet {
  status?: number | string;
  headers: Record<string, string | number>;
}

export interface RequestContext {
  request: Request;
}

export interface RouteContext extends RequestContext {
  params: Record<string, string>;
  set: HttpSet;
}

export interface HandleContext extends RequestContext {
  set: HttpSet;
}

export interface ErrorContext extends RequestContext {
  error: unknown;
  set: HttpSet;
}

export interface AuthContext extends RequestContext {
  operatorJwt: { verify(token: string): unknown };
  set: HttpSet;
}

export function routeParam(
  params: Record<string, string>,
  name: string,
): string {
  const value = params[name];
  if (value === undefined || value.length === 0) {
    throw new RangeError(`missing route parameter ${name}`);
  }
  return value;
}
