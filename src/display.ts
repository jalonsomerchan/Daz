// Keep the physics viewport fixed. Only the backing canvas uses device pixels.
export const view = { width: 480, height: 270 };

export function displaySize(width: number, height: number, density: number) {
  const scale = Math.min(width / view.width, height / view.height);
  const zoom = Math.max(2, Math.min(4, Math.ceil(scale * density)));
  return {
    zoom,
    width: view.width * zoom,
    height: view.height * zoom,
    left: (view.width * (zoom - 1)) / 2,
    top: (view.height * (zoom - 1)) / 2,
  };
}

// A smaller follow offset keeps Daz higher in the viewport, revealing the landing.
export function verticalOffset(height: number, fallSpeed: number) {
  const high = Math.max(0, Math.min(1, (height - 28) / 110));
  const falling = Math.max(0, Math.min(1, fallSpeed / 460));
  return 34 - 38 * high - 14 * falling;
}
