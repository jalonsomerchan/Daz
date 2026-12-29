import { test, expect } from "vitest";
import { fresh, progress } from "../src/store";
test("terminar un nivel aislado conserva el avance normal", () => {
  expect(progress(1, [42], 42, {})).toEqual({ open: 1, unlocked: [42, 43] });
  expect(progress(4, [8], 1, {})).toEqual({ open: 4, unlocked: [8] });
  expect(progress(0, [1, 2], 0, { 1: fresh() })).toEqual({
    open: 2,
    unlocked: [],
  });
});
