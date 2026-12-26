/** How far the hero object is turned. Shared by the still drawing and the 3D scene. */
export const START_YAW = Math.PI / 4;
export const PITCH = 0.58;

let yaw = START_YAW;
const listeners = new Set<() => void>();

export const getYaw = () => yaw;

export function setYaw(next: number) {
  yaw = next;
  listeners.forEach((l) => l());
}

export function onTurn(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
