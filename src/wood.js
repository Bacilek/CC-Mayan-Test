import * as THREE from 'three';

// Prohnutí kmene v jednotkách jeho poloměru; na obou koncích nula (t = 0..1 po výšce)
export const bendAt = (t, out) => out.set(
  Math.sin(Math.PI * t) + 0.45 * Math.sin(2 * Math.PI * t), 0, 0.25 * Math.sin(3 * Math.PI * t));

// Křivý kmen o výšce 1 a spodním poloměru 1: prohnutí, kolénka a rozšířená pata
export function crookedTrunk(top, radial, segs, bend, knot = 0.08) {
  const g = new THREE.CylinderGeometry(top, 1, 1, radial, segs, true).translate(0, 0.5, 0);
  const p = g.attributes.position, o = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i);
    const swell = 1 + knot * Math.sin(t * 23 + Math.atan2(p.getZ(i), p.getX(i)) * 2) + 0.35 * Math.max(0, 1 - t * 12);
    bendAt(t, o).multiplyScalar(bend);
    p.setXYZ(i, p.getX(i) * swell + o.x, t, p.getZ(i) * swell + o.z);
  }
  g.computeVertexNormals();
  return g;
}

// Pevné „náhodné“ číslo 0..1 z polohy (nespotřebovává generátor rozmístění)
export const hash = (x, z) => {
  const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
