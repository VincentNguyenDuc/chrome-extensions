import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { counter, incrementCounter } from './counter';

describe('counter', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('starts at 0 and increments', async () => {
    expect(await counter.getValue()).toBe(0);
    expect(await incrementCounter()).toBe(1);
    expect(await incrementCounter()).toBe(2);
  });
});
