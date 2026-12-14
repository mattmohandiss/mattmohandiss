import { paintSmokies } from './smokies';

let paint: ReturnType<typeof paintSmokies>;

self.onmessage = ({ data }) => {
  if (data.canvas) {
    paint = paintSmokies(data.canvas);
    return;
  }
  const { elapsed, width, height, dark } = data;
  const hour = (17.1 + elapsed * 24 / 180) % 24;
  paint(hour, elapsed, width, height, dark);
  self.postMessage('painted');
};
