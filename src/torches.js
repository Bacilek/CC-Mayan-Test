import * as THREE from 'three';

// Plameny a jiskry: instancované billboardy, celý pohyb počítá shader
function particles(origins, count, o) {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  const origin = [], seed = [];
  for (const p of origins) for (let i = 0; i < count; i++) {
    origin.push(p.x, p.y, p.z);
    seed.push(Math.random(), Math.random(), Math.random(), Math.random());
  }
  g.setAttribute('origin', new THREE.InstancedBufferAttribute(new Float32Array(origin), 3));
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4));
  g.instanceCount = origins.length * count;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute vec3 origin; attribute vec4 seed; uniform float uTime;
      varying vec2 vUv; varying float vAge; varying float vSeed;
      void main(){
        float age = fract(uTime * (${o.rate} + seed.x * ${o.rate} * 0.7) + seed.y);
        vec3 p = origin;
        p.y += age * ${o.rise} * (0.6 + seed.z);
        float a = seed.w * 6.283;
        p.x += cos(a) * ${o.spread} * (seed.z + age * ${o.drift}) + sin(uTime*5.0 + seed.y*20.0) * 0.025 * age;
        p.z += sin(a) * ${o.spread} * (seed.z + age * ${o.drift}) + cos(uTime*4.0 + seed.x*20.0) * 0.025 * age;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float s = ${o.size} * (1.0 - age * ${o.shrink});
        mv.xy += position.xy * vec2(s, s * ${o.stretch});
        gl_Position = projectionMatrix * mv;
        vUv = uv; vAge = age; vSeed = seed.x;
      }`,
    fragmentShader: `
      varying vec2 vUv; varying float vAge; varying float vSeed;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.1, d) * (1.0 - vAge) * smoothstep(0.0, 0.12, vAge);
        vec3 c = mix(vec3(1.0,0.62,0.18), vec3(0.85,0.12,0.01), smoothstep(0.05,0.7,vAge));
        gl_FragColor = vec4(c * ${o.gain}, a);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}

export function buildTorches(scene, positions) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x2a1a0e, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x1c1a18, metalness: 0.8, roughness: 0.55 });
  // směr od stěny; bez udání stojí stěna bokem, dál od středu cesty
  const outOf = (p) => p.out ?? new THREE.Vector3(-Math.sign(p.x), 0, 0);
  for (const p of positions) {
    const from = p.clone().addScaledVector(outOf(p), -0.17);
    from.y -= 0.5;
    const dir = p.clone().sub(from);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, dir.length(), 7), wood);
    stick.position.copy(from).addScaledVector(dir, 0.5);
    stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.04, 0.12, 8), iron);
    cup.position.copy(p).y -= 0.06;
    scene.add(stick, cup);
  }
  // počet světel se nemění (jinak by se překládaly shadery), jen se stěhují
  // světlo je odsazené od stěny dál než plamen, jinak ji útlum 1/d² přepálí doběla
  const spots = positions.map((p, i) => ({ at: p.clone().addScaledVector(outOf(p), 0.45).add(new THREE.Vector3(0, 0.3, 0.1)), phase: i * 17.3, d: 0 }));
  const lights = Array.from({ length: 4 }, () => {
    const light = new THREE.PointLight(0xff7a22, 4, 9, 2);
    scene.add(light);
    return light;
  });
  const flame = particles(positions, 46, { rate: '1.3', rise: '0.38', spread: '0.045', drift: '0.2', size: '0.14', shrink: '0.75', stretch: '1.5', gain: '0.8' });
  const sparks = particles(positions, 22, { rate: '0.35', rise: '1.5', spread: '0.07', drift: '4.0', size: '0.016', shrink: '0.3', stretch: '1.8', gain: '3.0' });
  scene.add(flame, sparks);
  return (t, eye) => {
    flame.material.uniforms.uTime.value = sparks.material.uniforms.uTime.value = t;
    for (const s of spots) s.d = s.at.distanceToSquared(eye);
    spots.sort((a, b) => a.d - b.d);
    lights.forEach((l, i) => {
      const x = t + spots[i].phase;
      l.position.copy(spots[i].at);
      l.intensity = 4 * (0.82 + 0.1 * Math.sin(x * 11) + 0.07 * Math.sin(x * 23.7) + 0.06 * Math.sin(x * 5.3));
    });
  };
}
