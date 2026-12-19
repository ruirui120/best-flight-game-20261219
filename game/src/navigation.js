// Positions are in metres, with +z north. Angles in the flight model are radians.
export const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = k => clamp(k) ** 2 * (3 - 2 * clamp(k));
export const angle = r => Math.atan2(Math.sin(r), Math.cos(r));
export const heading = r => String((Math.round(r / DEG) % 360 + 360) % 360).padStart(3, '0');
export const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
export const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
export const scale = (a,s) => [a[0]*s, a[1]*s, a[2]*s];
export const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));
export const point = o => [o.x, o.y, o.z];
export const tint = (a, k) => a.map(x => x*k);
export const rgb = h => [h >> 16, h >> 8 & 255, h & 255].map(x => x / 255);
export const blend = (a,b,k) => a.map((c,i) => mix(c,b[i],k));
export function randomSource(seed) {
  let state = (seed | 0) ^ 172439;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function axes(yaw = 0, pitch = 0, bank = 0) {
  const s = Math.sin(yaw), c = Math.cos(yaw), h = Math.cos(pitch), v = Math.sin(pitch);
  const i = [c, 0, -s], j = [-s*v, h, -c*v], k = [s*h, v, c*h];
  const cs = Math.cos(bank), sn = Math.sin(bank);
  return [add(scale(i,cs), scale(j,-sn)), add(scale(i,sn), scale(j,cs)), k];
}

export function transform(basis, [x,y,z]) {
  return add(add(scale(basis[0], x), scale(basis[1], y)), scale(basis[2], z));
}

export function chaseCamera(p, state, t) {
  const title = state === 'menu';
  const bank = title ? -0.055 : p.bank * 0.19;
  const nearGround = smooth((25 - p.y) / 22);
  const yaw = title ? p.yaw + 2.42 : p.yaw - p.cameraLag;
  const boom = title ? 0 : p.pitch * 0.68 - p.lookDown;
  const pitch = title ? -0.112 : boom - 0.154 + nearGround * 0.03;
  const f = title ? 870 : 805 - 32 * clamp((p.speed - 53) / 22);
  const basis = axes(yaw, pitch, bank);
  const d = title ? 18.9 : 20.3 + nearGround * 2.8 + p.lookDown * 5.5;
  const position = point(p);
  const offset = title ? [-4.3, 2.18, -d] : [0, 5.95 - 0.45*nearGround, -d];
  const eye = add(position, transform(axes(yaw,boom),offset));
  eye[1] += (title ? 0.24 : 0.028) * Math.sin(t * (title ? 0.83 : 7));
  function project(q) {
    const a = sub(q, eye), depth = dot(a, basis[2]);
    return [640 + f*dot(a,basis[0])/depth, 360 - f*dot(a,basis[1])/depth, depth];
  }
  return { eye, basis, f, yaw, pitch, bank, project };
}
