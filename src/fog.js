import * as THREE from 'three';

// Objemová mlha spočítaná analyticky: hustota klesá s výškou, chomáče podle šumu
// ve světových souřadnicích a prosvícení směrem ke slunci. Přepisuje fog chunky,
// takže platí pro všechny materiály s fog: true bez dalšího průchodu.
export const SUN_DIR = new THREE.Vector3(0.68, 0.30, -0.67).normalize();

const v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;

export function installFog() {
  const c = THREE.ShaderChunk;
  c.fog_pars_vertex = `#ifdef USE_FOG
    varying vec3 vFogWorld;
  #endif`;
  c.fog_vertex = `#ifdef USE_FOG
    vFogWorld = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix);
  #endif`;
  c.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor;
    uniform float fogDensity;
    varying vec3 vFogWorld;
  #endif`;
  c.fog_fragment = `#ifdef USE_FOG
    vec3 fogRay = vFogWorld - cameraPosition;
    float fogDist = length(fogRay);
    float fogDy = 0.22 * fogRay.y;
    float fogHeight = exp(-0.22 * max(cameraPosition.y, 0.0)) * (abs(fogDy) > 0.001 ? (1.0 - exp(-fogDy)) / fogDy : 1.0);
    vec3 fogMid = cameraPosition + fogRay * 0.7;
    float fogPatch = 1.0 + 0.55 * sin(fogMid.x * 0.21 + sin(fogMid.z * 0.17) * 2.0) * sin(fogMid.z * 0.13 + 1.3);
    float fogAmount = 1.0 - exp(-fogDensity * fogDist * (0.25 + fogHeight * fogPatch));
    float fogSun = pow(max(dot(fogRay / fogDist, ${v3(SUN_DIR)}), 0.0), 5.0);
    vec3 fogTint = mix(fogColor, vec3(0.62, 0.27, 0.07), fogSun);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogTint, clamp(fogAmount, 0.0, 0.93));
    // pásy páry v korunách, jen při pohledu z výšky (od země by zamlžily porost)
    float mistHigh = smoothstep(4.0, 9.0, cameraPosition.y);
    float mistWave = sin(vFogWorld.x * 0.09 + sin(vFogWorld.z * 0.11) * 2.5) + sin(length(vFogWorld.xz - vec2(0.0, -14.0)) * 0.23 + vFogWorld.x * 0.05);
    float mist = mistHigh * smoothstep(-0.4, 1.2, mistWave) * smoothstep(16.0, 34.0, fogDist) * (1.0 - smoothstep(3.0, 10.0, vFogWorld.y));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(0.52, 0.30, 0.19), vec3(0.85, 0.45, 0.18), fogSun), 0.82 * mist);
  #endif`;
}
