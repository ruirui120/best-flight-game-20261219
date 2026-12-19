// Each route starts out at sea. The last leg lines up with the northbound strip.
// A null altitude denotes a parcel destination instead of an airborne gate.
export const routes = [
  {
    name: 'Gullrock Bay', light: 'Sunrise', job: 'Island mail', difficulty: 'Easy',
    wind: 1.7, radius: 34, budget: 116, par: 101, clearance: 128, start: -355,
    waypoints: [
      [0,116,0], [0,116,365], [60,136,770], [185,105,1150], [215,null,1520],
      [75,112,1930], [-106,148,2330], [-190,120,2720], [-205,null,3100],
      [-60,105,3570], [0,80,3930],
    ],
    strip: 4630, sun: [0.224,0.125,1],
    zenith: 0x2476ad, sky: 0x55bbde, haze: 0xffe1ba, fog: 0x99c5d4,
    sea: [0x07527c,0x109bb3,0x46e3d1], turf: [0x529540,0xe5c957],
    stone: [0x374862,0xb88e74], trees: [0x114953,0x659943],
  },
  {
    name: 'Cinder Reach', light: 'High sun', job: 'Canyon relief', difficulty: 'Sport',
    wind: 3.0, radius: 30, budget: 121, par: 108, clearance: 105,
    waypoints: [
      [20,104,385], [150,94,748], [140,null,1070], [-25,141,1530],
      [-121,183,1930], [3,95,2380], [125,77,2740], [200,null,3050],
      [117,126,3410], [-70,164,3810], [-106,95,4180], [0,74,4580],
    ],
    strip: 5230, sun: [-0.54,0.27,1],
    zenith: 0x1956a8, sky: 0x5ed3ee, haze: 0xffefce, fog: 0xb4cbdd,
    sea: [0x103f6a,0x167f9c,0x54d4c1], turf: [0x8b5434,0xffb84d],
    stone: [0x833b4b,0xec8049], trees: [0x183442,0x808739],
  },
  {
    name: 'Amethyst Keys', light: 'Twilight', job: 'Beacon service', difficulty: 'Expert',
    wind: 4.4, radius: 26, budget: 139, par: 126, clearance: 95,
    waypoints: [
      [-24,140,400], [-186,110,784], [-208,null,1080], [-124,93,1430],
      [93,152,1890], [221,79,2350], [200,null,2610], [31,178,3080],
      [-145,204,3530], [-105,111,3860], [-25,null,4190], [172,94,4630],
      [204,137,5030], [75,95,5400], [0,65,5730],
    ],
    strip: 6330, sun: [-0.38,0.053,1],
    zenith: 0x2d276e, sky: 0x9065ba, haze: 0xffad84, fog: 0x9672ad,
    sea: [0x181c50,0x41469b,0xce87cf], turf: [0x29636d,0xc79556],
    stone: [0x332c5a,0xb67a87], trees: [0x0e2b4b,0x378476],
  },
];

export function makeRoute(id) {
  const route = routes[id];
  let gates = 0, parcels = 0;
  const goals = route.waypoints.map(([x,y,z],i,list) => {
    if (y === null) return { kind: 'pad', x, y: 12, z, r: 65 - 5*id, number: ++parcels };
    const [x0,,z0] = list[i-1] || [0,0,route.start||0], [x1,,z1] = list[i+1] || [0,0,route.strip];
    return {kind:'gate', x,y,z, r:route.radius, number:++gates, yaw:Math.atan2(x1-x0,z1-z0)};
  });
  const pads = goals.filter(g => g.kind === 'pad');
  goals.push({kind:'strip', x:0, y:9, z:route.strip+92, r:39, number:36});
  return { ...route, goals, gates, parcels, pads, id };
}
