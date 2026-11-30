/* Dashboard Sawah Soloraya: semua data dari window.SAWAH (data/data.js, dibuat oleh siapkan_data.py). */
(function () {
  'use strict';
  const D = window.SAWAH;
  const KELAS = D.kelas, WARNA = D.warna, TAHUN = D.tahun, KAB = D.kabupaten;
  // Warna kabupaten: biru lereng Merapi (Boyolali), oker sawah irigasi (Klaten), ungu tanah liat (Sukoharjo).
  const WARNA_KAB = { Boyolali: '#4f6f8f', Klaten: '#b8862f', Sukoharjo: '#7d5c7b' };
  // Skala persen sawah: dari jerami pucat ke padi hijau tua.
  const SKALA = [[20, '#f3eed6'], [40, '#dcd596'], [60, '#a7bd67'], [80, '#5f9449'], [101, '#2d6533']];
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf3 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const $ = (s) => document.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v);
    }
    for (const k of kids) e.append(k instanceof Node ? k : document.createTextNode(k));
    return e;
  };
  const tanda = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v));

  const state = { tahun: TAHUN[TAHUN.length - 1], kab: '', kec: '', layer: 'kec', titik: null };

  // ---------- data per wilayah
  function kelasWilayah(t, kab = state.kab, kec = state.kec) {
    const out = KELAS.map((k) => ({ kelas: k, ha: 0 }));
    if (kec) {
      D.luas_kecamatan.filter((r) => r.Tahun === t && r.Kabupaten === kab && r.Kecamatan === kec)
        .forEach((r) => { out[r['Kelas ID']].ha += r['Luas (ha)']; });
    } else {
      D.luas_kelas.filter((r) => r.tahun === t && (!kab || r.kabupaten === kab))
        .forEach((r) => { out[r.kelas_id].ha += r.luas_ha; });
    }
    return out;
  }
  const namaWilayah = () => (state.kec ? `Kecamatan ${state.kec}, ${state.kab}` : state.kab ? `Kabupaten ${state.kab}` : 'Boyolali, Klaten, dan Sukoharjo');
  const val = (kab, t) => D.validasi_bps.find((r) => r.kabupaten === kab && r.tahun === t);
  const rk = (kab, kec, t) => D.ringkasan_kecamatan.find((r) => r.Kabupaten === kab && r.Kecamatan === kec && r.Tahun === t);

  // ---------- tema grafik
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function temaChart() {
    Chart.defaults.font.family = css('--font');
    Chart.defaults.font.size = 12;
    Chart.defaults.color = css('--ink-2');
    Chart.defaults.borderColor = css('--rule-2');
    Chart.defaults.elements.bar.borderRadius = 1;
    Chart.defaults.datasets.bar.maxBarThickness = 26;
    Chart.defaults.plugins.tooltip.cornerRadius = 3;
    Chart.defaults.plugins.legend.labels.boxWidth = 12;
    Chart.defaults.maintainAspectRatio = false;
  }
  const charts = {};
  function chart(id, cfg) {
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(document.getElementById(id), cfg);
  }
  const redup = (hex, aktif) => (aktif ? hex : hex + '55');

  // ---------- filter
  function isiFilter() {
    const ft = $('#f-tahun');
    TAHUN.forEach((t) => ft.append(new Option(matchMedia('(max-width: 700px)').matches ? String(t) : `${t} (Nov ${t - 1}–Okt ${t})`, t)));
    ft.value = state.tahun;
    const fk = $('#f-kab');
    fk.append(new Option('Semua kabupaten', ''));
    KAB.forEach((k) => fk.append(new Option(k, k)));
    isiKec();
    ft.addEventListener('change', () => { state.tahun = +ft.value; render(); });
    fk.addEventListener('change', () => { state.kab = fk.value; state.kec = ''; isiKec(); render(true); });
    $('#f-kec').addEventListener('change', (e) => { state.kec = e.target.value; render(true); });
  }
  function isiKec() {
    const fc = $('#f-kec');
    fc.replaceChildren(new Option(state.kab ? 'Semua kecamatan' : 'Pilih kabupaten dulu', ''));
    fc.disabled = !state.kab;
    D.kecamatan.filter((k) => k.kab === state.kab).forEach((k) => fc.append(new Option(k.nama, k.nama)));
    fc.value = state.kec;
  }
  function pilih(kab, kec) {
    state.kab = kab; state.kec = kec || '';
    $('#f-kab').value = kab; isiKec(); $('#f-kec').value = state.kec;
    render(true);
  }

  // ---------- ringkasan
  function renderRingkasan() {
    const t = state.tahun;
    const kel = kelasWilayah(t);
    const total = kel.reduce((a, b) => a + b.ha, 0);
    const sawah = kel[1].ha;
    const awal = kelasWilayah(TAHUN[0])[1].ha;
    const dom = kel.reduce((a, b) => (b.ha > a.ha ? b : a));
    $('#judul-wilayah').textContent = `${namaWilayah()} · tahun tanam ${t}`;
    $('#big-ha').textContent = nf0.format(sawah);

    const facts = [];
    const fakta = (lbl, value, ket, extra) => {
      const dd = el('dd', {}, value); if (extra) dd.append(extra);
      const d = el('div', {}, el('dt', {}, lbl), dd);
      if (ket) d.append(el('span', { class: 'ket' }, ket));
      facts.push(d);
    };
    fakta('Bagian dari wilayah', nf1.format(100 * sawah / total) + '%', `dari ${nf0.format(total)} ha terpetakan`);
    let kalimatBps = '';
    if (state.kec) {
      const r = rk(state.kab, state.kec, t);
      const n = D.kecamatan.filter((k) => k.kab === state.kab).length;
      fakta('Peringkat di kabupaten', `${r ? r['Peringkat Sawah di Kabupaten'] : '–'} dari ${n}`, `luas sawah di ${state.kab}`);
      const kk = kelasWilayah(t, state.kab, '');
      const pk = 100 * kk[1].ha / kk.reduce((x, y) => x + y.ha, 0);
      fakta('Rata-rata kabupaten', nf1.format(pk) + '%', 'persen sawah');
    } else {
      const rows = (state.kab ? [state.kab] : KAB).map((k) => val(k, t)).filter(Boolean);
      const m = rows.reduce((x, r) => x + r.sawah_model_ha, 0), bp = rows.reduce((x, r) => x + r.sawah_bps_ha, 0);
      const p = rows.reduce((x, r) => x + r.luas_panen_bps_ha, 0);
      const sel = 100 * (m / bp - 1);
      let pill = null;
      if (state.kab) {
        const st = rows[0].status_validasi;
        pill = el('span', { class: 'pill ' + ({ Baik: 'baik', Cukup: 'cukup' }[st] || 'kalibrasi') }, st);
      }
      fakta('Selisih dengan BPS', tanda(sel) + '%', `BPS terbaru ${nf0.format(bp)} ha`, pill);
      fakta('Indeks pertanaman', nf2.format(p / m), `luas panen BPS ${t} ÷ sawah model`);
      kalimatBps = ` Angka ini ${tanda(sel)}% dari luas lahan sawah BPS terbaru.`;
    }
    $('#facts').replaceChildren(...facts);
    $('#kalimat').textContent = `Sawah menutupi ${nf1.format(100 * sawah / total)}% wilayah. Tutupan lahan terluas adalah ${dom.kelas.toLowerCase()}.${kalimatBps}`;

    // komposisi
    $('#note-komposisi').textContent = `· ${t}`;
    $('#stackbar').replaceChildren(...kel.map((k, i) => el('span', { style: `width:${100 * k.ha / total}%;background:${WARNA[i]}`, title: `${k.kelas}: ${nf0.format(k.ha)} ha` })));
    $('#tbl-komposisi').replaceChildren(el('thead', {}, el('tr', {}, el('th', {}, 'Kelas'), el('th', {}, 'Luas (ha)'), el('th', {}, 'Persen'))),
      el('tbody', {}, ...kel.map((k, i) => el('tr', { class: i === 1 ? 'sawah' : '' },
        el('td', {}, el('i', { style: `background:${WARNA[i]}` }), k.kelas), el('td', {}, nf0.format(k.ha)), el('td', {}, nf1.format(100 * k.ha / total) + '%')))));

    // per tahun
    const ys = TAHUN.map((y) => kelasWilayah(y)[1].ha);
    $('#years').replaceChildren(...TAHUN.map((y, i) => {
      const d = i ? ys[i] - ys[i - 1] : null;
      return el('div', {}, el('span', {}, `${y}`), el('b', {}, `${nf0.format(ys[i])} ha`),
        el('em', {}, d === null ? 'awal' : Math.abs(d) < 0.5 ? 'tetap' : `${tanda(d)} ha`));
    }));
  }

  // ---------- peta
  let map, lyrKec, lyrKab, lyrOverlay, marker;
  const warnaPersen = (p) => (SKALA.find(([b]) => p < b) || SKALA[SKALA.length - 1])[1];
  function persenKec(nama, kab) { const r = rk(kab, nama, state.tahun); return r ? r['Persen Sawah (%)'] : 0; }
  function gayaKec(f) {
    const p = f.properties, dipilih = p.nama === state.kec && p.kab === state.kab;
    const diKab = !state.kab || p.kab === state.kab;
    const tampil = state.layer === 'kec';
    return {
      color: dipilih ? css('--padi') : '#ffffff', weight: dipilih ? 3.5 : 0.7, opacity: tampil || dipilih ? 1 : 0.5,
      fillColor: warnaPersen(persenKec(p.nama, p.kab)), fillOpacity: tampil ? (diKab ? 0.78 : 0.3) : 0,
    };
  }
  const gayaKab = () => ({ color: css('--ink'), weight: 2, fill: false });
  function initMap() {
    map = L.map('map', { zoomControl: true, scrollWheelZoom: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(map);
    lyrKec = L.geoJSON(D.geo_kec, {
      style: gayaKec,
      onEachFeature: (f, l) => {
        l.bindTooltip(() => `<b>${f.properties.nama}</b><br>${f.properties.kab}<br>Sawah ${nf1.format(persenKec(f.properties.nama, f.properties.kab))}%`, { sticky: true });
        l.on('click', (e) => { L.DomEvent.stopPropagation(e); cariLokasi(e.latlng.lat, e.latlng.lng, true); pilih(f.properties.kab, f.properties.nama); });
      },
    }).addTo(map);
    lyrKab = L.geoJSON(D.geo_kab, { style: gayaKab, interactive: false }).addTo(map);
    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);
    map.on('click', (e) => cariLokasi(e.latlng.lat, e.latlng.lng, true));
    // Koordinat kursor juga dalam UTM 49S (EPSG:32749), sistem yang dipakai raster klasifikasi.
    const ro = $('#readout');
    map.on('mousemove', (e) => {
      const [x, y] = proj4('EPSG:4326', 'EPSG:32749', [e.latlng.lng, e.latlng.lat]);
      ro.textContent = `${nf3.format(e.latlng.lat)}, ${nf3.format(e.latlng.lng)} · UTM 49S E ${nf0.format(x)} N ${nf0.format(y)}`;
    });
    map.on('mouseout', () => { ro.textContent = 'Arahkan kursor ke peta'; });
    map.fitBounds(lyrKab.getBounds(), { padding: [10, 10] });
    document.querySelectorAll('input[name=layer]').forEach((r) => r.addEventListener('change', () => { state.layer = r.value; renderPeta(false); }));
  }
  function renderPeta(fit) {
    lyrKec.setStyle(gayaKec); lyrKab.setStyle(gayaKab);
    if (lyrOverlay) { map.removeLayer(lyrOverlay); lyrOverlay = null; }
    if (state.layer === 'kls') {
      const o = D.overlay.find((x) => x.tahun === state.tahun);
      lyrOverlay = L.imageOverlay(o.png, o.bounds, { opacity: 0.85, interactive: false }).addTo(map);
      lyrKec.bringToFront(); lyrKab.bringToFront();
    }
    const lg = $('#map-legend');
    if (state.layer === 'kec') {
      const lbl = ['0–20%', '20–40%', '40–60%', '60–80%', '80–100%'];
      lg.replaceChildren(el('span', {}, `% sawah ${state.tahun}`), ...SKALA.map(([, c], i) => el('span', {}, el('i', { style: `background:${c}` }), lbl[i])));
    } else if (state.layer === 'kls') {
      lg.replaceChildren(el('span', {}, `Kelas ${state.tahun}`), ...KELAS.map((k, i) => el('span', {}, el('i', { style: `background:${WARNA[i]}` }), k)));
    } else lg.replaceChildren(el('span', {}, 'Garis tebal: batas kabupaten. Klik peta untuk melihat kondisi lahan.'));
    if (fit) {
      let b = lyrKab.getBounds();
      if (state.kab) {
        const fs = [];
        lyrKec.eachLayer((l) => { const p = l.feature.properties; if (p.kab === state.kab && (!state.kec || p.nama === state.kec)) fs.push(l); });
        if (fs.length) b = L.featureGroup(fs).getBounds();
      }
      map.fitBounds(b, { padding: [16, 16], maxZoom: 13 });
    }
  }

  // ---------- cari lokasi
  const G = D.grid;
  const b2u = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const gKab = b2u(G.kab), gKec = b2u(G.kec);
  const gKls = {}, gSaw = {};
  TAHUN.forEach((t) => { gKls[t] = b2u(G.kelas[t]); gSaw[t] = b2u(G.sawah[t]); });
  proj4.defs('EPSG:32749', '+proj=utm +zone=49 +south +datum=WGS84 +units=m +no_defs');
  const kecById = Object.fromEntries(D.kecamatan.map((k) => [k.id, k]));

  function angka(s) {
    s = String(s).trim().replace(/\s/g, '').replace('−', '-');
    if (s.includes(',') && !s.includes('.')) s = s.replace(',', '.');
    return s === '' ? NaN : Number(s);
  }
  function cariLokasi(lat, lon, dariPeta) {
    const err = $('#lokasi-error'), out = $('#hasil-lokasi');
    err.hidden = true;
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      err.textContent = 'Koordinat tidak valid. Pakai angka desimal, misalnya latitude -7.55 dan longitude 110.69.';
      err.hidden = false; out.hidden = true; return;
    }
    state.titik = [lat, lon];
    if (dariPeta) { $('#in-lat').value = lat.toFixed(5); $('#in-lon').value = lon.toFixed(5); }
    if (marker) map.removeLayer(marker);
    marker = L.circleMarker([lat, lon], { radius: 8, color: css('--ink'), weight: 2.5, fillColor: css('--padi'), fillOpacity: 1 }).addTo(map);
    if (!dariPeta) map.setView([lat, lon], Math.max(map.getZoom(), 12));
    const [x, y] = proj4('EPSG:4326', 'EPSG:32749', [lon, lat]);
    const ix = Math.floor((x - G.x0) / G.sel), iy = Math.floor((G.y1 - y) / G.sel);
    const idx = iy * G.nx + ix;
    const dalam = ix >= 0 && iy >= 0 && ix < G.nx && iy < G.ny && gKab[idx] > 0 && gKls[state.tahun][idx] !== 255;
    out.hidden = false;
    if (!dalam) {
      out.replaceChildren(el('p', {}, el('b', {}, 'Di luar wilayah studi. '), 'Titik ini tidak berada di Kabupaten Boyolali, Klaten, atau Sukoharjo.'),
        el('p', { class: 'note' }, `Koordinat: ${nf3.format(lat)}, ${nf3.format(lon)}`));
      return;
    }
    const kab = G.nama_kab[gKab[idx] - 1], kc = kecById[gKec[idx]];
    const kls = gKls[state.tahun][idx], saw = gSaw[state.tahun][idx];
    const riwayat = TAHUN.map((t) => `${t}: ${KELAS[gKls[t][idx]] || '–'}`).join(' · ');
    const dl = el('dl', {},
      el('dt', {}, 'Koordinat'), el('dd', {}, `${nf3.format(lat)}, ${nf3.format(lon)}`),
      el('dt', {}, 'Kabupaten'), el('dd', {}, kab),
      el('dt', {}, 'Kecamatan'), el('dd', {}, kc ? kc.nama : '–'),
      el('dt', {}, 'Sawah di sel'), el('dd', {}, `${saw}%`),
      el('dt', {}, 'Riwayat kelas'), el('dd', {}, riwayat));
    const parts = [
      el('div', { class: 'kelas' }, el('i', { style: `background:${WARNA[kls]}` }), KELAS[kls]),
      el('p', { class: 'note' }, `Kelas terbanyak di sel 200 × 200 m tempat titik ini berada, tahun ${state.tahun}.`),
      el('div', { class: 'bar-meter', title: `Sawah ${saw}%` }, el('span', { style: `width:${saw}%` })),
      dl,
    ];
    if (kc) {
      const r = rk(kc.kab, kc.nama, state.tahun);
      if (r) parts.push(el('p', { class: 'note' }, `Kecamatan ${kc.nama}: ${nf0.format(r['Sawah (ha)'])} ha sawah (${nf1.format(r['Persen Sawah (%)'])}% wilayah), peringkat ${r['Peringkat Sawah di Kabupaten']} di ${kc.kab}.`));
      const b = el('button', { type: 'button', class: 'btn ghost' }, `Lihat Kecamatan ${kc.nama}`);
      b.addEventListener('click', () => pilih(kc.kab, kc.nama));
      parts.push(b);
    }
    out.replaceChildren(...parts);
  }
  function initLokasi() {
    $('#f-lokasi').addEventListener('submit', (e) => { e.preventDefault(); cariLokasi(angka($('#in-lat').value), angka($('#in-lon').value), false); });
    $('#contoh').addEventListener('click', () => { $('#in-lat').value = '-7.5500'; $('#in-lon').value = '110.6900'; cariLokasi(-7.55, 110.69, false); });
  }

  // ---------- kecamatan
  let urut = { kol: 'Sawah (ha)', turun: true };
  function renderKecamatan() {
    const t = state.tahun;
    let rows = D.ringkasan_kecamatan.filter((r) => r.Tahun === t && (!state.kab || r.Kabupaten === state.kab));
    $('#lead-kec').textContent = state.kab
      ? `${rows.length} kecamatan di Kabupaten ${state.kab}, tahun ${t}.`
      : `57 kecamatan di tiga kabupaten, tahun ${t}. Pilih kabupaten untuk melihat semua kecamatannya di grafik.`;
    const top = [...rows].sort((a, b) => b['Sawah (ha)'] - a['Sawah (ha)']).slice(0, state.kab ? 40 : 20);
    $('#judul-rank').textContent = state.kab ? `Luas sawah per kecamatan, ${state.kab}` : '20 kecamatan dengan sawah terluas';
    chart('c-rank', {
      type: 'bar',
      data: {
        labels: top.map((r) => (state.kab ? r.Kecamatan : `${r.Kecamatan} (${r.Kabupaten.slice(0, 3)})`)),
        datasets: [{ data: top.map((r) => r['Sawah (ha)']),
          backgroundColor: top.map((r) => redup(WARNA_KAB[r.Kabupaten], !state.kec || r.Kecamatan === state.kec)) }],
      },
      options: {
        indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${nf0.format(c.raw)} ha sawah` } } },
        scales: { x: { ticks: { callback: (v) => nf0.format(v) }, title: { display: true, text: 'ha' } }, y: { ticks: { autoSkip: false, font: { size: 11 } } } },
        onClick: (_, els) => { if (els.length) { const r = top[els[0].index]; pilih(r.Kabupaten, r.Kecamatan); } },
      },
    });
    const kol = [['Kabupaten', 'l'], ['Kecamatan', 'l'], ['Luas Wilayah (ha)', 0], ['Sawah (ha)', 0], ['Persen Sawah (%)', 1], ['Kelas Dominan', 'l'], ['Peringkat Sawah di Kabupaten', 'r']];
    const head = { 'Luas Wilayah (ha)': 'Wilayah (ha)', 'Persen Sawah (%)': '% sawah', 'Peringkat Sawah di Kabupaten': 'Peringkat' };
    rows.sort((a, b) => { const x = a[urut.kol], y = b[urut.kol]; const c = typeof x === 'string' ? x.localeCompare(y) : x - y; return urut.turun ? -c : c; });
    const thead = el('tr', {}, ...kol.map(([k, f]) => {
      const th = el('th', { class: 'sort' + (f === 'l' ? ' l' : ''), tabindex: '0', title: 'Urutkan' }, (head[k] || k) + (urut.kol === k ? (urut.turun ? ' ▼' : ' ▲') : ''));
      const go = () => { urut = { kol: k, turun: urut.kol === k ? !urut.turun : typeof rows[0]?.[k] !== 'string' }; renderKecamatan(); };
      th.addEventListener('click', go); th.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      return th;
    }));
    const body = rows.map((r) => {
      const tr = el('tr', { class: 'klik' + (r.Kecamatan === state.kec && r.Kabupaten === state.kab ? ' pilih' : ''), tabindex: '0' },
        ...kol.map(([k, f]) => el('td', { class: f === 'l' ? 'l' : '' }, f === 0 ? nf0.format(r[k]) : f === 1 ? nf1.format(r[k]) : String(r[k]))));
      const go = () => pilih(r.Kabupaten, r.Kecamatan);
      tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      return tr;
    });
    $('#tbl-kec').replaceChildren(el('thead', {}, thead), el('tbody', {}, ...body));
  }

  // ---------- validasi
  function renderValidasi() {
    const t = state.tahun;
    const aktif = (k) => !state.kab || state.kab === k;
    chart('c-bps', {
      type: 'bar',
      data: {
        labels: KAB,
        datasets: [
          { label: `Model ${t}`, data: KAB.map((k) => val(k, t).sawah_model_ha), backgroundColor: KAB.map((k) => redup(WARNA_KAB[k], aktif(k))) },
          { label: 'BPS terbaru', data: KAB.map((k) => val(k, t).sawah_bps_ha), backgroundColor: KAB.map((k) => redup('#98a39a', aktif(k))) },
        ],
      },
      options: { plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${nf0.format(c.raw)} ha` } } }, scales: { y: { ticks: { callback: (v) => nf0.format(v) }, title: { display: true, text: 'ha' } } } },
    });
    const ds = [];
    KAB.forEach((k) => {
      ds.push({ type: 'bar', label: `Produksi ${k}`, data: TAHUN.map((y) => val(k, y).produksi_padi_bps_ton / 1000), backgroundColor: redup(WARNA_KAB[k], aktif(k)), yAxisID: 'y', order: 2 });
      ds.push({ type: 'line', label: `IP ${k}`, data: TAHUN.map((y) => val(k, y).ip_implisit_model), borderColor: redup(WARNA_KAB[k], aktif(k)), backgroundColor: WARNA_KAB[k], borderDash: [5, 4], yAxisID: 'y1', order: 1, tension: 0 });
    });
    chart('c-produksi', {
      data: { labels: TAHUN, datasets: ds },
      options: {
        plugins: { tooltip: { callbacks: { label: (c) => (c.dataset.type === 'bar' ? `${c.dataset.label}: ${nf0.format(c.raw * 1000)} ton` : `${c.dataset.label}: ${nf2.format(c.raw)}`) } } },
        scales: { y: { title: { display: true, text: 'produksi (ribu ton GKG)' } }, y1: { position: 'right', min: 1, max: 3, grid: { drawOnChartArea: false }, title: { display: true, text: 'IP implisit' } } },
      },
    });
    const kol = ['Kabupaten', 'Sawah model (ha)', 'Sawah BPS (ha)', 'Tahun BPS', 'Selisih', 'Luas panen (ha)', 'Produksi (ton)', 'IP model', 'IP BPS', 'Status'];
    $('#tbl-bps').replaceChildren(el('thead', {}, el('tr', {}, ...kol.map((k, i) => el('th', { class: i ? '' : 'l' }, k)))),
      el('tbody', {}, ...KAB.map((k) => {
        const r = val(k, t);
        return el('tr', { class: state.kab === k ? 'pilih' : '' }, el('td', {}, k), el('td', {}, nf0.format(r.sawah_model_ha)), el('td', {}, nf0.format(r.sawah_bps_ha)),
          el('td', {}, String(r.tahun_data_bps)), el('td', {}, tanda(r.selisih_sawah_pct) + '%'), el('td', {}, nf0.format(r.luas_panen_bps_ha)),
          el('td', {}, nf0.format(r.produksi_padi_bps_ton)), el('td', {}, nf2.format(r.ip_implisit_model)), el('td', {}, nf2.format(r.ip_implisit_bps)),
          el('td', {}, el('span', { class: 'pill ' + ({ Baik: 'baik', Cukup: 'cukup' }[r.status_validasi] || 'kalibrasi') }, r.status_validasi)));
      })));
  }

  // ---------- perubahan
  function renderPerubahan() {
    const asal = ['Sawah', 'Tegalan/ladang', 'Vegetasi pohon'];
    chart('c-alih', {
      type: 'bar',
      data: {
        labels: KAB,
        datasets: asal.map((a) => ({ label: `${a} → terbangun`, backgroundColor: WARNA[KELAS.indexOf(a)],
          data: KAB.map((k) => (D.perubahan_lahan.find((r) => r.kabupaten === k && r.dari_kelas === a && r.ke_kelas === 'Lahan terbangun') || {}).luas_ha || 0) })),
      },
      options: { indexAxis: 'y', plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${nf1.format(c.raw)} ha` } } }, scales: { x: { stacked: true, title: { display: true, text: 'ha' } }, y: { stacked: true } } },
    });
    const kabs = state.kab ? [state.kab] : KAB;
    $('#judul-matriks').textContent = `Matriks perubahan (ha): ${state.kab ? 'Kabupaten ' + state.kab : 'tiga kabupaten'}` + (state.kec ? ' (tersedia per kabupaten)' : '');
    const m = KELAS.map(() => KELAS.map(() => 0));
    D.perubahan_lahan.filter((r) => kabs.includes(r.kabupaten)).forEach((r) => { m[KELAS.indexOf(r.dari_kelas)][KELAS.indexOf(r.ke_kelas)] += r.luas_ha; });
    $('#tbl-matriks').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', { class: 'l' }, '2023 \\ 2025'), ...KELAS.map((k) => el('th', {}, k)))),
      el('tbody', {}, ...KELAS.map((k, i) => el('tr', {}, el('td', { class: 'l' }, k),
        ...m[i].map((v, j) => el('td', { class: i === j ? 'diag' : v > 0 ? 'ubah' : '' }, nf1.format(v)))))));
  }

  // ---------- model
  function renderModel() {
    const am = D.akurasi_model;
    const wk = { 'Validasi silang': '#2f6a44', 'Uji transfer': '#7f9a86', Pembanding: '#b9bfb6' };
    chart('c-akurasi', {
      type: 'bar',
      data: { labels: am.map((r) => r.skema), datasets: [{ data: am.map((r) => r.oa), backgroundColor: am.map((r) => wk[r.kelompok]) }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `OA ${nf3.format(c.raw)} · Kappa ${nf3.format(am[c.dataIndex].kappa)} · ${am[c.dataIndex].kelompok}` } } }, scales: { x: { min: 0, max: 1 } } },
    });
    const f1 = D.akurasi_per_kelas;
    chart('c-f1', {
      type: 'bar',
      data: { labels: f1.map((r) => r.kelas), datasets: [{ data: f1.map((r) => r.f1), backgroundColor: f1.map((r) => WARNA[r.kelas_id]) }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `F1 ${nf3.format(c.raw)} · precision ${nf3.format(f1[c.dataIndex].precision)} · recall ${nf3.format(f1[c.dataIndex].recall)}` } } }, scales: { x: { min: 0.8, max: 1 } } },
    });
    const kls = [...new Set(D.confusion_matrix.map((r) => r.aktual))];
    $('#tbl-cm').replaceChildren(el('thead', {}, el('tr', {}, el('th', { class: 'l' }, 'Aktual \\ Prediksi'), ...kls.map((k) => el('th', {}, k)))),
      el('tbody', {}, ...kls.map((a) => el('tr', {}, el('td', { class: 'l' }, a), ...kls.map((p) => {
        const v = D.confusion_matrix.find((r) => r.aktual === a && r.prediksi === p).jumlah;
        return el('td', { class: a === p ? '' : v > 50 ? 'ubah' : 'diag' }, nf0.format(v));
      })))));
    $('#sumber').textContent = `Data diperbarui ${new Date(D.dibuat).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}. Spatial CV: OA ${nf3.format(D.ringkasan.akurasi_spatial_cv.OA)}, Kappa ${nf3.format(D.ringkasan.akurasi_spatial_cv.Kappa)}.`;
  }

  // ---------- navigasi aktif
  function initNav() {
    const links = [...document.querySelectorAll('.tabs a')];
    const obs = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle('aktif', a.getAttribute('href') === '#' + e.target.id)); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.sec').forEach((s) => obs.observe(s));
  }

  function render(fit) {
    renderRingkasan();
    renderPeta(!!fit);
    renderKecamatan();
    renderValidasi();
    renderPerubahan();
    if (state.titik) cariLokasi(state.titik[0], state.titik[1], true);
  }

  temaChart();
  isiFilter();
  initMap();
  initLokasi();
  initNav();
  renderModel();
  render(false);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { temaChart(); renderModel(); render(false); });
  window.addEventListener('resize', () => map.invalidateSize());

  // TAMBAHAN
  function initPanelAnalisisDosen() {
    if (!D.faktor_penyusutan || !D.proyeksi_sawah) return;

    // Buat section baru otomatis setelah section #perubahan (atau sebelum footer)
    const secPerubahan = document.querySelector('#perubahan') || document.querySelectorAll('.sec')[document.querySelectorAll('.sec').length - 2];
    if (!secPerubahan || document.querySelector('#proyeksi')) return;

    const navTabs = document.querySelector('.tabs');
    if (navTabs) {
      const linkBaru = el('a', { href: '#proyeksi' }, 'Faktor & Proyeksi 2030');
      navTabs.append(linkBaru);
    }

    const secBaru = document.createElement('section');
    secBaru.id = 'proyeksi';
    secBaru.className = 'sec';
    secBaru.innerHTML = `
      <div class="sec-head">
        <h2>Faktor Penyusutan Sawah, Efek Tetangga &amp; Proyeksi 2026–2030</h2>
        <p class="lead" id="lead-proyeksi">Analisis kausalitas konversi sawah ke lahan terbangun, efek limpahan kepadatan penduduk antar-kabupaten, dan proyeksi penyusutan hingga 2030.</p>
      </div>
      <div class="grid-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:1.5rem;margin-bottom:1.5rem;">
        <div class="card">
          <h3>Kontribusi Faktor Pendorong Penyusutan Sawah (%)</h3>
          <p class="note">Berdasarkan Random Forest Feature Importance &amp; Regresi Spasial (p-value)</p>
          <div style="height:260px;position:relative;"><canvas id="c-faktor"></canvas></div>
        </div>
        <div class="card">
          <h3 id="judul-proyeksi">Proyeksi Luas Sawah &amp; Penyusutan (2023–2030)</h3>
          <p class="note" id="ket-proyeksi">Garis putus-putus menunjukkan proyeksi model spasial berdasarkan laju ekspansi bangunan &amp; kepadatan penduduk</p>
          <div style="height:260px;position:relative;"><canvas id="c-proyeksi"></canvas></div>
        </div>
      </div>
      <div class="card" style="margin-bottom:1.5rem;">
        <h3>Efek Limpahan Spasial (Spatial Spillover) Lintas Kabupaten</h3>
        <p class="note">Menguji apakah kenaikan kepadatan penduduk dan lahan terbangun di wilayah tetangga (Boyolali–Klaten–Sukoharjo) mempercepat penyusutan sawah di kecamatan perbatasan.</p>
        <div class="tbl-wrap"><table id="tbl-spillover"></table></div>
      </div>
    `;
    secPerubahan.after(secBaru);
  }

  function renderAnalisisDosen() {
    if (!D.faktor_penyusutan || !document.querySelector('#c-faktor')) return;

    // Grafik Faktor Pendorong
    const fk = D.faktor_penyusutan;
    chart('c-faktor', {
      type: 'bar',
      data: {
        labels: fk.map((r) => r.nama_faktor.replace(' (jiwa/km2)', '').replace(' (Spatial Lag)', ' [Spasial]')),
        datasets: [{
          label: 'Kontribusi (%)',
          data: fk.map((r) => r.kontribusi_rf_pct),
          backgroundColor: fk.map((r) => (r.p_value < 0.05 ? '#b04a3c' : '#4f6f8f'))
        }]
      },
      options: {
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => {
                const row = fk[c.dataIndex];
                return `Kontribusi: ${nf1.format(row.kontribusi_rf_pct)}% | Beta: ${row.koefisien_standar_beta} | p-val: ${row.p_value}`;
              }
            }
          }
        },
        scales: {
          x: { title: { display: true, text: 'Kontribusi Pengaruh (%)' } },
          y: { ticks: { font: { size: 11 } } }
        }
      }
    });

    // Grafik Proyeksi 2023 - 2030 (sesuai filter Kab/Kec)
    const rowsProj = D.proyeksi_sawah.filter((r) => (!state.kab || r.kabupaten === state.kab) && (!state.kec || r.kecamatan === state.kec));
    const tahunUnik = [...new Set(rowsProj.map((r) => r.tahun))].sort((a, b) => a - b);
    const totalSawahThn = tahunUnik.map((y) => rowsProj.filter((r) => r.tahun === y).reduce((acc, cur) => acc + cur.proyeksi_sawah_ha, 0));
    const totalBuiltThn = tahunUnik.map((y) => rowsProj.filter((r) => r.tahun === y).reduce((acc, cur) => acc + cur.proyeksi_terbangun_ha, 0));

    const s2025 = totalSawahThn[tahunUnik.indexOf(2025)] || 0;
    const s2030 = totalSawahThn[tahunUnik.indexOf(2030)] || 0;
    const susutTotal = s2025 - s2030;

    $('#judul-proyeksi').textContent = `Proyeksi Luas Sawah: ${namaWilayah()} (2023–2030)`;
    $('#ket-proyeksi').textContent = `Estimasi penyusutan sawah 2025→2030: −${nf1.format(susutTotal)} ha (dari ${nf0.format(s2025)} ha menjadi ${nf0.format(s2030)} ha).`;

    chart('c-proyeksi', {
      type: 'line',
      data: {
        labels: tahunUnik,
        datasets: [
          {
            label: 'Luas Sawah (ha)',
            data: totalSawahThn,
            borderColor: '#2d6533',
            backgroundColor: '#2d6533',
            yAxisID: 'y',
            tension: 0.2,
            segment: { borderDash: (ctx) => (tahunUnik[ctx.p0DataIndex] >= 2025 ? [6, 4] : undefined) }
          },
          {
            label: 'Lahan Terbangun (ha)',
            data: totalBuiltThn,
            borderColor: '#b04a3c',
            backgroundColor: '#b04a3c',
            yAxisID: 'y1',
            tension: 0.2,
            segment: { borderDash: (ctx) => (tahunUnik[ctx.p0DataIndex] >= 2025 ? [6, 4] : undefined) }
          }
        ]
      },
      options: {
        plugins: {
          tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${nf1.format(c.raw)} ha` } }
        },
        scales: {
          y: { title: { display: true, text: 'Sawah (ha)' }, ticks: { callback: (v) => nf0.format(v) } },
          y1: { position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Terbangun (ha)' }, ticks: { callback: (v) => nf0.format(v) } }
        }
      }
    });

    // Tabel Efek Tetangga (Spillover)
    if (D.spillover_spasial && $('#tbl-spillover')) {
      const headSp = ['Kabupaten', 'Korelasi Kepadatan Lokal', 'Korelasi Kepadatan Tetangga (W)', 'Korelasi Bangunan Tetangga (W)', 'Susut Kec. Perbatasan (ha/thn)', 'Susut Kec. Internal (ha/thn)'];
      $('#tbl-spillover').replaceChildren(
        el('thead', {}, el('tr', {}, ...headSp.map((h, i) => el('th', { class: i ? '' : 'l' }, h)))),
        el('tbody', {}, ...D.spillover_spasial.map((r) => el('tr', { class: state.kab === r.kabupaten_terdampak ? 'pilih' : '' },
          el('td', { class: 'l' }, r.kabupaten_terdampak),
          el('td', {}, nf3.format(r.korelasi_kepadatan_lokal)),
          el('td', {}, el('b', {}, nf3.format(r.korelasi_kepadatan_tetangga_W))),
          el('td', {}, nf3.format(r.korelasi_bangunan_tetangga_W)),
          el('td', { class: 'ubah' }, nf2.format(r.rerata_susut_kec_perbatasan_ha_thn)),
          el('td', {}, nf2.format(r.rerata_susut_kec_internal_ha_thn))
        )))
      );
    }
  }

  initPanelAnalisisDosen();
  renderAnalisisDosen();
  const _origRender = render;
  render = function (fit) {
    _origRender(fit);
    renderAnalisisDosen();
  };
})();