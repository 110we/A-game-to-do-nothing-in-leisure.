import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * ZERO TRACE 3D Cyber-Range Viewport (v2.0 — Defense-in-Depth Edition)
 * Visualizes 3D concentric defense layers (Firewall, Auth/Access, Encryption/Audit)
 * plus subnet barrier walls, animated ping/traceroute packets, scan pulses, and beams.
 */
export class CyberRange3D {
  constructor(container, onNodeSelect) {
    this.container = container;
    this.onNodeSelect = onNodeSelect;
    this.nodes = new Map();
    this.links = [];
    this.pulses = [];
    this.beams = [];
    this.shockwaves = [];
    this.packets = [];
    this.barrierWalls = [];
    this.selectedId = null;
    this.hoveredId = null;
    this.connectedId = null;
    this.traceLevel = 0;

    // 3D Defense Layer visibility toggles
    this.layerVisibility = {
      firewall: true,
      auth: true,
      encryption: true,
    };

    // Orbit camera state
    this.target = new THREE.Vector3(0, 0.8, -1.5);
    this.desiredTarget = new THREE.Vector3(0, 0.8, -1.5);
    this.spherical = { theta: 0.55, phi: 1.0, radius: 21 };
    this.desiredSpherical = { theta: 0.55, phi: 1.0, radius: 21 };
    this.autoRotate = true;
    this.isDragging = false;
    this.pointerDownPos = { x: 0, y: 0 };
    this.lastPointer = { x: 0, y: 0 };

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this._initScene();
    this._bindEvents();
    this._animate();
  }

  _initScene() {
    const width = this.container.clientWidth || 640;
    const height = this.container.clientHeight || 360;

    this.scene = new THREE.Scene();
    this.baseBgColor = new THREE.Color(0x060b10);
    this.alertBgColor = new THREE.Color(0x1b070c);
    this.scene.background = this.baseBgColor.clone();
    this.scene.fog = new THREE.FogExp2(0x060b10, 0.02);

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 150);
    this._updateCameraPosition();

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Lighting
    this.scene.add(new THREE.AmbientLight(0x4c7c9b, 0.95));
    const dirLight = new THREE.DirectionalLight(0x52f2c8, 1.45);
    dirLight.position.set(12, 22, 12);
    this.scene.add(dirLight);
    const rimLight = new THREE.PointLight(0x38bdf8, 2.4, 52);
    rimLight.position.set(-12, 10, -12);
    this.scene.add(rimLight);

    // Cyber Grid Floor
    const grid = new THREE.GridHelper(50, 50, 0x164e63, 0x0b1f2c);
    grid.position.y = -1.3;
    this.scene.add(grid);

    // 3 Subnet Zone Pads
    this._addZonePad(0, -1.25, 2.0, 14, 5.5, 0x0ea5e9, 'DMZ 外围网 (10.0.1.0/24)');
    this._addZonePad(0, -1.25, -3.5, 16, 5.2, 0x8b5cf6, 'CorpNet 内网 (10.0.2.0/24)');
    this._addZonePad(0, -1.25, -9.2, 12, 4.8, 0xf43f5e, 'Core Vault 核心区 (10.0.9.0/24)');

    // 3D Firewall Barrier Walls between subnets (Layer 1: Firewall)
    this._addBarrierWall(0, 0.3, 4.6, 13.5, 2.4, 0x38bdf8, '外围防火墙 · L1');
    this._addBarrierWall(0, 0.4, -0.8, 15.0, 2.6, 0x8b5cf6, '内网隔离墙 · L2');
    this._addBarrierWall(0, 0.5, -6.4, 12.5, 2.8, 0x22c55e, '核心零信任网关 · L3');

    // Starfield / data dust
    const starGeo = new THREE.BufferGeometry();
    const starCount = 300;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 56;
      positions[i * 3 + 1] = Math.random() * 16 - 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 56;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.09,
      transparent: true,
      opacity: 0.45,
    });
    this.stars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.stars);
  }

  _addZonePad(x, y, z, w, d, colorHex, title) {
    const planeGeo = new THREE.PlaneGeometry(w, d);
    const planeMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y, z);
    this.scene.add(plane);

    const edges = new THREE.EdgesGeometry(planeGeo);
    const border = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.35 })
    );
    border.rotation.x = -Math.PI / 2;
    border.position.set(x, y + 0.02, z);
    this.scene.add(border);

    const label = this._createLabel(title, '', colorHex);
    label.position.set(x - w / 2 + 2.4, y + 0.35, z + d / 2 - 0.45);
    label.scale.set(3.2, 0.65, 1);
    this.scene.add(label);
  }

  _addBarrierWall(x, y, z, w, h, colorHex, title) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const wallGeo = new THREE.PlaneGeometry(w, h, 14, 3);
    const wallMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    group.add(wall);

    const wireMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });
    const wire = new THREE.Mesh(wallGeo, wireMat);
    group.add(wire);

    const label = this._createLabel(title, '', colorHex);
    label.position.set(w / 2 - 1.6, h / 2 + 0.35, 0);
    label.scale.set(2.5, 0.58, 1);
    group.add(label);

    this.scene.add(group);
    this.barrierWalls.push(group);
  }

  setDefenseLayerVisibility(layer, visible) {
    this.layerVisibility[layer] = visible;
    if (layer === 'firewall') {
      for (const w of this.barrierWalls) w.visible = visible;
    }
    for (const entry of this.nodes.values()) {
      if (entry.host.id === 'localhost') continue;
      entry.fwRing.visible = this.layerVisibility.firewall;
      entry.authRing.visible = this.layerVisibility.auth;
      entry.encDome.visible = this.layerVisibility.encryption && (entry.host.defended || entry.host.audited);
    }
  }

  loadTopology(hostList, edges) {
    for (const entry of this.nodes.values()) this.scene.remove(entry.group);
    this.nodes.clear();
    for (const l of this.links) this.scene.remove(l.mesh);
    this.links = [];
    for (const p of this.packets) this.scene.remove(p.mesh);
    this.packets = [];

    for (const host of hostList) {
      const group = new THREE.Group();
      group.position.set(host.pos[0], host.pos[1], host.pos[2]);

      const color = this._statusColor(host);

      let coreGeo;
      if (host.id === 'localhost') {
        coreGeo = new THREE.OctahedronGeometry(0.75, 0);
      } else if (host.role === 'gateway') {
        coreGeo = new THREE.CylinderGeometry(0.65, 0.78, 1.35, 6);
      } else if (host.role === 'database') {
        coreGeo = new THREE.CylinderGeometry(0.65, 0.65, 1.6, 16);
      } else if (host.role === 'siem') {
        coreGeo = new THREE.DodecahedronGeometry(0.75, 0);
      } else {
        coreGeo = new THREE.BoxGeometry(1.08, 1.45, 1.08);
      }

      const rackTex = this._createServerTexture(host.role);
      const coreMat = new THREE.MeshStandardMaterial({
        color,
        map: rackTex,
        emissive: color,
        emissiveIntensity: 0.42,
        metalness: 0.5,
        roughness: 0.25,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.userData.hostId = host.id;
      group.add(core);

      // Layer 1: Outer Firewall Ring (Cyan -> Red when audited -> Green when defended)
      const fwGeo = new THREE.TorusGeometry(1.38, 0.032, 10, 48);
      const fwMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 });
      const fwRing = new THREE.Mesh(fwGeo, fwMat);
      fwRing.rotation.x = Math.PI / 2;
      group.add(fwRing);

      // Layer 2: Middle Auth / Access Control Ring (Violet tilted)
      const authGeo = new THREE.TorusGeometry(1.12, 0.028, 10, 40);
      const authMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.7 });
      const authRing = new THREE.Mesh(authGeo, authMat);
      authRing.rotation.x = Math.PI / 3;
      authRing.rotation.y = Math.PI / 5;
      if (host.id === 'localhost') authRing.visible = false;
      group.add(authRing);

      // Layer 3: Inner Encryption & Audit Dome (Emerald green when hardened, red wireframe when vulnerable)
      const encGeo = new THREE.SphereGeometry(1.48, 18, 14);
      const encMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
      });
      const encDome = new THREE.Mesh(encGeo, encMat);
      encDome.visible = false;
      group.add(encDome);

      const baseGeo = new THREE.RingGeometry(0.65, 0.95, 24);
      const baseMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.25,
      });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.rotation.x = -Math.PI / 2;
      base.position.y = -1.2 - host.pos[1];
      group.add(base);

      const label = this._createLabel(host.id, host.label);
      label.position.y = 1.65;
      group.add(label);

      this.scene.add(group);
      this.nodes.set(host.id, {
        host,
        group,
        core,
        coreMat,
        fwRing,
        fwMat,
        authRing,
        authMat,
        encDome,
        encMat,
        baseMat,
        baseY: host.pos[1],
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (const [fromId, toId] of edges) {
      const a = this.nodes.get(fromId);
      const b = this.nodes.get(toId);
      if (!a || !b) continue;

      const pts = [a.group.position.clone(), b.group.position.clone()];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x1e4e68,
        transparent: true,
        opacity: 0.55,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      this.scene.add(line);
      this.links.push({ mesh: line, fromId, toId });

      const pktGeo = new THREE.SphereGeometry(0.11, 8, 8);
      const pktMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const pktMesh = new THREE.Mesh(pktGeo, pktMat);
      this.scene.add(pktMesh);
      this.packets.push({
        mesh: pktMesh,
        fromId,
        toId,
        from: a.group.position.clone(),
        to: b.group.position.clone(),
        t: Math.random(),
        speed: 0.16 + Math.random() * 0.18,
      });
    }
  }

  _createServerTexture(role) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0b1824';
    ctx.fillRect(0, 0, 128, 128);
    // Horizontal server blade slots & LEDs
    for (let y = 10; y < 118; y += 16) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(10, y, 108, 9);
      ctx.fillStyle = role === 'database' ? '#38bdf8' : role === 'siem' ? '#f43f5e' : '#52f2c8';
      ctx.fillRect(14, y + 2, 12, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(34, y + 3, 76, 3);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createLabel(title, subtitle, borderHex = 0x52f2c8) {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(6, 14, 22, 0.82)';
    const c = new THREE.Color(borderHex);
    ctx.strokeStyle = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, 0.55)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(6, 6, 268, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2f1f8';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, 140, subtitle ? 35 : 48);

    if (subtitle) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '17px sans-serif';
      ctx.fillText(subtitle, 140, 60);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.9, 0.84, 1);
    return sprite;
  }

  _statusColor(host) {
    if (host.id === 'localhost') return 0x38bdf8;
    if (host.defended) return 0x22c55e;
    if (host.exploited) return 0xf59e0b;
    if (host.audited) return 0xf43f5e;
    if (host.discovered) return 0x52f2c8;
    return 0x475569;
  }

  syncState(hostList, connectedId, traceLevel = 0) {
    this.connectedId = connectedId;
    this.traceLevel = traceLevel;
    const visibleIds = new Set();

    for (const host of hostList) {
      const entry = this.nodes.get(host.id);
      if (!entry) continue;
      entry.host = host;
      const color = this._statusColor(host);
      entry.coreMat.color.setHex(color);
      entry.coreMat.emissive.setHex(color);
      entry.baseMat.color.setHex(color);

      if (host.id !== 'localhost') {
        entry.fwRing.visible = this.layerVisibility.firewall;
        entry.authRing.visible = this.layerVisibility.auth;
        entry.fwMat.color.setHex(host.defended ? 0x22c55e : host.audited ? 0xf43f5e : 0x38bdf8);
        entry.authMat.color.setHex(host.defended ? 0x22c55e : host.exploited ? 0xf59e0b : 0xa78bfa);

        entry.encDome.visible = this.layerVisibility.encryption && (host.defended || host.audited);
        entry.encMat.color.setHex(host.defended ? 0x22c55e : 0xf43f5e);
        entry.encMat.opacity = host.defended ? 0.28 : 0.16;
      }

      const vis = host.id === 'localhost' || host.discovered || host.visibleByDefault;
      entry.group.visible = vis;
      if (vis) visibleIds.add(host.id);
    }

    for (const l of this.links) {
      l.mesh.visible = visibleIds.has(l.fromId) && visibleIds.has(l.toId);
    }
    for (const p of this.packets) {
      p.mesh.visible = visibleIds.has(p.fromId) && visibleIds.has(p.toId);
    }
  }

  focusNode(hostId) {
    const entry = this.nodes.get(hostId);
    if (!entry) return;
    this.selectedId = hostId;
    this.desiredTarget.copy(entry.group.position);
    this.desiredSpherical.radius = 10.5;
    this.autoRotate = false;
  }

  resetCamera() {
    this.desiredTarget.set(0, 0.8, -1.5);
    this.desiredSpherical = { theta: 0.55, phi: 1.0, radius: 21 };
    this.autoRotate = true;
  }

  focusZone(zone) {
    this.autoRotate = false;
    if (zone === 'DMZ') {
      this.desiredTarget.set(0, 0.4, 2.0);
      this.desiredSpherical = { theta: 0.35, phi: 1.05, radius: 13 };
    } else if (zone === 'CorpNet') {
      this.desiredTarget.set(0, 0.7, -3.5);
      this.desiredSpherical = { theta: 0.45, phi: 1.02, radius: 14 };
    } else if (zone === 'Core Vault') {
      this.desiredTarget.set(0, 1.0, -9.2);
      this.desiredSpherical = { theta: 0.25, phi: 1.0, radius: 12 };
    } else {
      this.resetCamera();
    }
  }

  triggerVictoryWave() {
    let delay = 0;
    for (const id of this.nodes.keys()) {
      setTimeout(() => this.triggerScanPulse(id), delay);
      delay += 140;
    }
  }

  triggerScanPulse(fromId = 'localhost') {
    const entry = this.nodes.get(fromId);
    const origin = entry ? entry.group.position.clone() : new THREE.Vector3(0, 0, 0);
    const geo = new THREE.RingGeometry(0.4, 0.7, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x52f2c8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(origin.x, -1.15, origin.z);
    this.scene.add(mesh);
    this.pulses.push({ mesh, age: 0, maxAge: 1.5 });
  }

  triggerBeam(fromId, toId, colorHex = 0x52f2c8) {
    const a = this.nodes.get(fromId);
    const b = this.nodes.get(toId);
    if (!a || !b) return;
    const pts = [a.group.position.clone(), b.group.position.clone()];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 1,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.beams.push({ mesh: line, age: 0, maxAge: 1.0 });
    this.triggerShockwave(toId, colorHex);
  }

  triggerShockwave(hostId, colorHex = 0x52f2c8) {
    const entry = this.nodes.get(hostId);
    if (!entry) return;
    const geo = new THREE.SphereGeometry(0.5, 16, 12);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(entry.group.position);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, age: 0, maxAge: 0.75 });
  }

  triggerPathBeams(hopIds, colorHex = 0x38bdf8) {
    for (let i = 0; i < hopIds.length - 1; i++) {
      setTimeout(() => this.triggerBeam(hopIds[i], hopIds[i + 1], colorHex), i * 180);
    }
  }

  _updateCameraPosition() {
    const { theta, phi, radius } = this.spherical;
    const sinPhi = Math.sin(phi);
    this.camera.position.set(
      this.target.x + radius * sinPhi * Math.sin(theta),
      this.target.y + radius * Math.cos(phi),
      this.target.z + radius * sinPhi * Math.cos(theta)
    );
    this.camera.lookAt(this.target);
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.autoRotate = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointer = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };

      this.desiredSpherical.theta -= dx * 0.008;
      this.desiredSpherical.phi = Math.max(0.32, Math.min(1.48, this.desiredSpherical.phi - dy * 0.008));
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 6) this._handleClick(e);
    });

    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.desiredSpherical.radius = Math.max(7, Math.min(34, this.desiredSpherical.radius + e.deltaY * 0.012));
    }, { passive: false });

    dom.addEventListener('pointermove', (e) => {
      if (this.isDragging) return;
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const meshes = [];
      for (const entry of this.nodes.values()) {
        if (entry.group.visible) meshes.push(entry.core);
      }
      const hits = this.raycaster.intersectObjects(meshes, false);
      this.hoveredId = hits.length > 0 ? hits[0].object.userData.hostId : null;
      dom.style.cursor = this.hoveredId ? 'pointer' : 'grab';
    });

    const handleResize = () => {
      const w = this.container.clientWidth || 640;
      const h = this.container.clientHeight || 360;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', () => setTimeout(handleResize, 60));
  }

  _handleClick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = [];
    for (const entry of this.nodes.values()) {
      if (entry.group.visible) meshes.push(entry.core);
    }
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const hostId = hits[0].object.userData.hostId;
      this.focusNode(hostId);
      if (this.onNodeSelect) this.onNodeSelect(hostId);
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.autoRotate) this.desiredSpherical.theta += dt * 0.13;

    this.target.lerp(this.desiredTarget, 0.08);
    this.spherical.theta += (this.desiredSpherical.theta - this.spherical.theta) * 0.1;
    this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * 0.1;
    this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * 0.1;
    this._updateCameraPosition();

    if (this.traceLevel >= 60) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5);
      const t = ((this.traceLevel - 50) / 50) * (0.4 + 0.6 * pulse);
      this.scene.background.lerpColors(this.baseBgColor, this.alertBgColor, Math.min(1, t));
      this.scene.fog.color.copy(this.scene.background);
    } else {
      this.scene.background.lerp(this.baseBgColor, 0.08);
      this.scene.fog.color.copy(this.scene.background);
    }

    for (const [id, entry] of this.nodes.entries()) {
      entry.group.position.y = entry.baseY + Math.sin(elapsed * 1.8 + entry.phase) * 0.12;
      entry.core.rotation.y += dt * (id === this.connectedId ? 1.1 : 0.4);
      entry.coreMat.emissiveIntensity = id === this.hoveredId ? 0.85 : id === this.connectedId ? 0.6 : 0.4;
      entry.fwRing.rotation.z -= dt * 0.7;
      entry.authRing.rotation.z += dt * 1.05;
      if (entry.encDome.visible) entry.encDome.rotation.y += dt * 0.35;
      const scale = id === this.connectedId || id === this.hoveredId ? 1.18 + Math.sin(elapsed * 4) * 0.05 : 1.0;
      entry.fwRing.scale.setScalar(scale);
    }

    for (const pkt of this.packets) {
      if (!pkt.mesh.visible) continue;
      pkt.t = (pkt.t + dt * pkt.speed) % 1;
      pkt.mesh.position.lerpVectors(pkt.from, pkt.to, pkt.t);
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.age += dt;
      const progress = p.age / p.maxAge;
      if (progress >= 1) {
        this.scene.remove(p.mesh);
        this.pulses.splice(i, 1);
      } else {
        const s = 1 + progress * 26;
        p.mesh.scale.set(s, s, 1);
        p.mesh.material.opacity = 1 - progress;
      }
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      const progress = b.age / b.maxAge;
      if (progress >= 1) {
        this.scene.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        b.mesh.material.opacity = 1 - progress;
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const progress = sw.age / sw.maxAge;
      if (progress >= 1) {
        this.scene.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      } else {
        const s = 1 + progress * 4.2;
        sw.mesh.scale.setScalar(s);
        sw.mesh.material.opacity = (1 - progress) * 0.85;
      }
    }

    if (this.stars) this.stars.rotation.y += dt * 0.015;
    this.renderer.render(this.scene, this.camera);
  }
}
