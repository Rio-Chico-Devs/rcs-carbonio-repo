// Modelli 3D dei prodotti. Unità: mm. Per aggiungere un prodotto: una funzione qui + una voce in PRODOTTI (dati.js).
window.RCS = (() => {
  const T = THREE, TILE = 16;
  let mats;

  function trama() {
    const n = 8, c = 64, cv = document.createElement('canvas'); cv.width = cv.height = n * c;
    const g = cv.getContext('2d');
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const warp = (x + y) % 4 < 2, L = warp ? 50 : 20;
      const gr = warp ? g.createLinearGradient(x * c, 0, x * c + c, 0) : g.createLinearGradient(0, y * c, 0, y * c + c);
      const col = k => `rgb(${L * k | 0},${L * k * 1.03 | 0},${L * k * 1.08 | 0})`;
      gr.addColorStop(0, col(.45)); gr.addColorStop(.5, col(1.15)); gr.addColorStop(1, col(.45));
      g.fillStyle = gr; g.fillRect(x * c, y * c, c, c);
      g.globalAlpha = .16;
      for (let i = 2; i < c; i += 4) { g.fillStyle = i % 8 < 4 ? '#000' : '#aab'; warp ? g.fillRect(x * c + i, y * c, 1, c) : g.fillRect(x * c, y * c + i, c, 1); }
      g.globalAlpha = 1;
    }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return t;
  }

  function luci(renderer) {
    const s = new T.Scene(); s.background = new T.Color(0x8d949b);
    const box = (w, h, x, y, z, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    box(14, 3, 0, 9, 3, 9); box(3, 12, -9, 2, 5, 5); box(2, 12, 9, 3, 2, 6); box(20, 20, 0, -9, 0, .5);
    const p = new T.PMREMGenerator(renderer), e = p.fromScene(s, .02).texture; p.dispose(); return e;
  }

  function init(renderer, scene) {
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    scene.environment = luci(renderer);
    const map = trama();
    mats = {
      lucida: new T.MeshPhysicalMaterial({ map, roughness: .42, metalness: .35, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide }),
      opaca: new T.MeshPhysicalMaterial({ map, roughness: .62, metalness: .2, clearcoat: 0, side: T.DoubleSide })
    };
    // Una faccia piana riflette la luce tutta insieme: con la vernice dei tubi, a certi angoli la trama sparirebbe
    mats.lucida.piana = new T.MeshPhysicalMaterial({ map, roughness: .6, metalness: .2, clearcoat: .22, clearcoatRoughness: .06, side: T.DoubleSide });
    mats.opaca.piana = new T.MeshPhysicalMaterial({ map, roughness: .82, metalness: .1, clearcoat: 0, side: T.DoubleSide });
  }

  // Tubo lungo un percorso: path = [{p, x, y}] (centro + due assi della sezione)
  function sweep(path, ro, ri, mat) {
    const seg = 72, pos = [], nor = [], uv = [], idx = [];
    const wall = (rf, sign) => {
      const base = pos.length / 3, tiles = Math.max(1, Math.round(2 * Math.PI * rf(0) / TILE)); let d = 0;
      path.forEach((f, i) => {
        if (i) d += f.p.distanceTo(path[i - 1].p);
        const r = rf(i / (path.length - 1));
        for (let j = 0; j <= seg; j++) {
          const a = j / seg * Math.PI * 2, n = f.x.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.y, Math.sin(a));
          const v = f.p.clone().addScaledVector(n, r);
          pos.push(v.x, v.y, v.z); nor.push(n.x * sign, n.y * sign, n.z * sign); uv.push(j / seg * tiles, d / TILE);
          if (i && j) { const q = base + i * (seg + 1) + j, w = q - seg - 1; sign > 0 ? idx.push(w - 1, w, q - 1, w, q, q - 1) : idx.push(w - 1, q - 1, w, w, q - 1, q); }
        }
      });
    };
    wall(ro, 1); const cavo = ri(0) > .05; if (cavo) wall(ri, -1);
    [0, path.length - 1].forEach((k, e) => {
      const f = path[k], n = f.x.clone().cross(f.y).multiplyScalar(e ? 1 : -1), base = pos.length / 3;
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * Math.PI * 2, u = f.x.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.y, Math.sin(a));
        [ro(e), cavo ? ri(e) : 0].forEach(r => { const v = f.p.clone().addScaledVector(u, r); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(Math.cos(a) * r / TILE, Math.sin(a) * r / TILE); });
        if (j) { const q = base + j * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return new T.Mesh(g, mat);
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const retta = (a, b, n = 2) => Array.from({ length: n }, (_, i) => ({ p: V(a + (b - a) * i / (n - 1), 0, 0), x: V(0, 1, 0), y: V(0, 0, 1) }));

  function piastra(shape, s, mat) {
    const g = new T.ExtrudeGeometry(shape, { depth: s, bevelEnabled: true, bevelSize: .4, bevelThickness: .4, bevelSegments: 2, curveSegments: 64 });
    const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / TILE, u.getY(i) / TILE);
    return new T.Mesh(g, mat.piana);
  }
  const foro = (sh, x, y, r) => { const h = new T.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); sh.holes.push(h); };

  const forme = {
    tubo(v, m) { const L = PRODOTTI.tubo.mostra(v); return [[sweep(retta(-L / 2, L / 2), () => v.D / 2, () => v.D / 2 - v.s, m)], L < v.L]; },
    conico(v, m) {
      const L = PRODOTTI.conico.mostra(v), r = t => (v.D + (v.d - v.D) * t) / 2;
      return [[sweep(retta(-L / 2, L / 2, 12), r, t => Math.max(0, r(t) - v.s), m)], L < v.L];
    },
    curvo(v, m) {
      const A = v.A * Math.PI / 180, n = 60, path = [];
      for (let i = 0; i <= n; i++) { const a = -A / 2 + A * i / n + Math.PI / 2; path.push({ p: V(-Math.cos(a) * v.R, Math.sin(a) * v.R, 0), x: V(-Math.cos(a), Math.sin(a), 0), y: V(0, 0, 1) }); }
      return [[sweep(path, () => v.D / 2, () => v.D / 2 - v.s, m)], false];
    },
    telescopico(v, m) {
      const L = PRODOTTI.telescopico.mostra(v), passo = L * (.12 + .78 * v.a / 100), out = [], raggi = [];
      for (let i = 0; i < v.n; i++) { const r = v.D / 2 - i * (v.s + .25); const k = sweep(retta(0, L), () => r, () => r - v.s, m); k.position.x = i * passo; out.push(k); raggi.push(r); }
      return [out, L < v.L, { L, raggi }];
    },
    piastra(v, m) {
      const w = v.W / 2, h = v.H / 2, r = Math.min(w, h) * .08, s = new T.Shape();
      s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
      const e = Math.min(w, h) * .3; if (v.f) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => foro(s, a * (w - e), b * (h - e), Math.min(v.f / 2, e * .7)));
      return [[piastra(s, v.s, m)], false];
    },
    disco(v, m) { const s = new T.Shape(); s.absarc(0, 0, v.D / 2, 0, Math.PI * 2); if (v.f) foro(s, 0, 0, v.f / 2); return [[piastra(s, v.s, m)], false]; }
  };
  const pose = { tubo: [.12, .62, .42], conico: [.12, .62, .42], curvo: [.25, .5, 0], telescopico: [.12, .6, .4], piastra: [-.75, .5, .25], disco: [-.8, .45, .2] };

  function build(tipo, v, finitura = 'lucida') {
    const [parti, accorciato, sez] = forme[tipo](v, mats[finitura]), g = new T.Group(); parti.forEach(p => g.add(p));
    const b = new T.Box3().setFromObject(g), c = b.getCenter(V(0, 0, 0)), r = b.getSize(V(0, 0, 0)).length() / 2;
    parti.forEach(p => p.position.sub(c)); g.scale.setScalar(1 / r);
    // Sezioni divise: t da 0 (montato) a 1. Prima si sfilano lungo l'asse, poi si affiancano
    let dividi = null;
    if (sez && parti.length > 1) {
      const { L, raggi } = sez, x0 = parti.map((_, i) => i * (parti[1].position.x - parti[0].position.x)), aria = raggi[0] * .5, y1 = [0];
      for (let i = 1; i < raggi.length; i++) y1[i] = y1[i - 1] - raggi[i - 1] - raggi[i] - aria;
      const k = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
      dividi = t => {
        const a = k(t, 0, .42), y = k(t, .38, .7), x = k(t, .62, 1), n = parti.length - 1;
        const px = parti.map((_, i) => (x0[i] + (i * (L + aria) - x0[i]) * a) * (1 - x)), py = y1.map(q => q * y);
        const w = px[n] + L, alto = raggi[0], basso = Math.min(-raggi[0], py[n] - raggi[n]);
        parti.forEach((p, i) => p.position.set(px[i] - w / 2, py[i] - (alto + basso) / 2, 0));
        g.scale.setScalar(2 / Math.hypot(w, alto - basso, raggi[0] * 2));
      };
    }
    return { group: g, accorciato, posa: pose[tipo], dividi };
  }
  const libera = g => g.traverse(o => o.geometry && o.geometry.dispose());
  return { init, build, libera, sweep, retta, V, mats: () => mats };
})();
