/**
 * `bun:test` 的最小环境声明。
 * 不引入 @types/bun，保持模板依赖清单最小；运行时由 Bun 提供实现。
 */
declare module 'bun:test' {
  export interface Matchers {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    toBeTruthy(): void;
    toBeFalsy(): void;
    toBeNull(): void;
    toBeUndefined(): void;
    toBeDefined(): void;
    toContain(expected: string): void;
    toMatch(expected: string | RegExp): void;
    toHaveLength(expected: number): void;
    toBeGreaterThan(expected: number): void;
    toBeGreaterThanOrEqual(expected: number): void;
    toBeLessThan(expected: number): void;
    toMatchObject(expected: object): void;
    toThrow(expected?: string | RegExp | Error): void;
    not: Matchers;
  }

  export function describe(name: string, run: () => void): void;
  export function test(name: string, run: () => void | Promise<void>): void;
  export function it(name: string, run: () => void | Promise<void>): void;
  export function beforeEach(run: () => void): void;
  export function afterEach(run: () => void): void;
  export function expect(actual: unknown): Matchers;
}
