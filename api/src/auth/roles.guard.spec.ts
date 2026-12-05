import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: { getAllAndOverride: jest.Mock };
  let guard: RolesGuard;

  // Builds the minimal ExecutionContext the guard reads from.
  const contextFor = (user?: { role: string }) =>
    ({
      getHandler: () => () => undefined,
      getClass: () => class {},
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows any logged-in user on a route with no @Roles', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(contextFor({ role: Role.PATRON }))).toBe(true);
  });

  it('allows a librarian on a librarian-only route', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);
    expect(guard.canActivate(contextFor({ role: Role.LIBRARIAN }))).toBe(true);
  });

  it('blocks a patron from a librarian-only route', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);
    expect(guard.canActivate(contextFor({ role: Role.PATRON }))).toBe(false);
  });

  it('blocks a request with no user on a librarian-only route', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);
    expect(guard.canActivate(contextFor(undefined))).toBe(false);
  });

  it('reads @Roles from the handler first, then the controller', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);
    guard.canActivate(contextFor({ role: Role.LIBRARIAN }));
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      'roles',
      expect.any(Array),
    );
  });
});
