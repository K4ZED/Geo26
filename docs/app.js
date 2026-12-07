/* Dashboard Sawah Soloraya: semua data dari window.SAWAH (data/data.js, dibuat oleh siapkan_data.py). */
(function () {
  'use strict';
  const D = window.SAWAH;
  const KELAS = D.kelas, WARNA = D.warna, TAHUN = D.tahun, KAB = D.kabupaten;
  // Warna kabupaten: biru lereng Merapi (Boyolali), oker sawah irigasi (Klaten), ungu tanah liat (Sukoharjo).
  const WARNA_KAB = { Boyolali: '#4f6f8f', Klaten: '#b8862f', Sukoharjo: '#7d5c7b' };
  // Skala persen sawah: dari jerami pucat ke padi hijau tua.
  const SKALA = [[20, '#e8f5ee'], [40, '#b5e3c8'], [60, '#6cc497'], [80, '#1f9d68'], [101, '#047857']];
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
  // Ikon garis sederhana (SVG, tanpa emoji)
  const IKON = {
    sawah: '<path d="M3 18h18M3 13h18M5 8c2-3 5-3 7 0 2-3 5-3 7 0"/>',
    persen: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    orang: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M16 4.5a3 3 0 0 1 0 6M18 14c2 .8 3 2.8 3 6"/>',
    turun: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    bangunan: '<path d="M4 21V9l6-4v16M10 21V3l10 5v13M2 21h20"/>',
    peta: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  };
  const ikonEl = (nama, kelas) => {
    const s = el('span', { class: 'ikon ' + (kelas || ''), 'aria-hidden': 'true' });
    s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IKON[nama]}</svg>`;
    return s;
  };
  // Angka besar bergerak dari nilai lama ke nilai baru
  const geraKurang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hitung(node, target, fmt) {
    node._nilai = target; node.textContent = fmt(target); return;
    const t0 = performance.now(), dur = 650;
    cancelAnimationFrame(node._raf);
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(awal + (target - awal) * e);
      if (k < 1) node._raf = requestAnimationFrame(step);
    };
    node._raf = requestAnimationFrame(step);
  }
  const tandaHa = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf0.format(Math.abs(v));
  const tanda = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v));

  const state = { tahun: TAHUN[TAHUN.length - 1], kab: '', kec: '', layer: 'kec', titik: null, kelasFokus: null, thnProj: 2030, cari: '' };
  const kunci = (kab, kec) => kab + '|' + kec;
  // Kepadatan penduduk (BPS) per kecamatan per tahun, dan proyeksi sawah 2023-2030
  const PDD = {}, PRJ = {};
  (D.fokus_sawah_terbangun || []).forEach((r) => { PDD[kunci(r.kabupaten, r.kecamatan) + '|' + r.tahun] = r; });
  (D.proyeksi_sawah || []).forEach((r) => { PRJ[kunci(r.kabupaten, r.kecamatan) + '|' + r.tahun] = r; });
  const pdd = (kab, kec, t) => PDD[kunci(kab, kec) + '|' + t];
  const prj = (kab, kec, y) => PRJ[kunci(kab, kec) + '|' + y];
  const THN_PRJ = [...new Set((D.proyeksi_sawah || []).map((r) => r.tahun))].sort((a, b) => a - b);
  const susut = (kab, kec, y) => { const a = prj(kab, kec, 2025), b = prj(kab, kec, y); return a && b ? a.proyeksi_sawah_ha - b.proyeksi_sawah_ha : 0; };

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
    Chart.defaults.font.size = 13;
    Chart.defaults.color = css('--ink-2');
    Chart.defaults.borderColor = css('--rule-2');
    Chart.defaults.elements.bar.borderRadius = 0;
    Chart.defaults.datasets.bar.maxBarThickness = 26;
    Chart.defaults.plugins.tooltip.cornerRadius = 2;
    Chart.defaults.animation = false;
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
    hitung($('#big-ha'), sawah, (v) => nf0.format(v));

    const facts = [];
    const fakta = (lbl, value, ket, extra, meter) => {
      const dd = el('dd', {}, value); if (extra) dd.append(extra);
      const d = el('div', {}, el('dt', {}, lbl), dd);
      if (meter !== undefined) d.append(el('div', { class: 'meter', role: 'img', 'aria-label': `${nf1.format(meter)}%` }, el('span', { style: `width:${Math.min(100, meter)}%` })));
      if (ket) d.append(el('span', { class: 'ket' }, ket));
      facts.push(d);
    };
    const pr = proyeksiWilayah();
    fakta('Luas wilayah terpetakan', `${nf0.format(total)} ha`, `sawah ${nf0.format(sawah)} ha = ${nf1.format(100 * sawah / total)}% wilayah`, null, 100 * sawah / total);
    if (state.kec) {
      const r = rk(state.kab, state.kec, t);
      const n = D.kecamatan.filter((k) => k.kab === state.kab).length;
      fakta('Peringkat luas sawah', `${r ? r['Peringkat Sawah di Kabupaten'] : '–'} dari ${n}`, `kecamatan di ${state.kab}`);
      const d = pdd(state.kab, state.kec, thnPdd());
      if (d) fakta(`Penduduk (BPS ${thnPdd()})`, `${nf0.format(d.jumlah_penduduk_jiwa)} jiwa`, `${nf0.format(d.kepadatan_penduduk_km2)} jiwa/km² · luas ${nf2.format(d.luas_wilayah_km2)} km²`);
    } else {
      const rows = (state.kab ? [state.kab] : KAB).map((k) => val(k, t)).filter(Boolean);
      const m = rows.reduce((x, r) => x + r.sawah_model_ha, 0), bp = rows.reduce((x, r) => x + r.sawah_bps_ha, 0);
      const p = rows.reduce((x, r) => x + r.luas_panen_bps_ha, 0);
      const dd = el('span', {}, `${tandaHa(m - bp)} ha`, el('small', {}, `(${tanda(100 * (m / bp - 1))}%)`));
      fakta('Selisih dengan BPS', dd, `BPS terbaru ${nf0.format(bp)} ha`);
      fakta('Indeks pertanaman', nf2.format(p / m), `panen BPS ${nf0.format(p)} ha ÷ sawah ${nf0.format(m)} ha`);
    }
    if (pr) fakta('Proyeksi susut 2025→2030', `−${nf1.format(pr.s2025 - pr.s2030)} ha`, `${nf0.format(pr.s2025)} → ${nf0.format(pr.s2030)} ha sawah`);
    $('#facts').replaceChildren(...facts);
    $('#kalimat').textContent = `Tahun tanam ${t}. Tutupan terluas: ${dom.kelas.toLowerCase()} ${nf0.format(dom.ha)} ha.`;

    // komposisi
    $('#note-komposisi').textContent = `· ${t}`;
    $('#stackbar').replaceChildren(...kel.map((k, i) => el('span', { style: `width:${100 * k.ha / total}%;background:${WARNA[i]}`, title: `${k.kelas}: ${nf0.format(k.ha)} ha` })));
    $('#tbl-komposisi').replaceChildren(el('thead', {}, el('tr', {}, el('th', {}, 'Kelas'), el('th', {}, 'Luas (ha)'), el('th', {}, 'Persen'))),
      el('tbody', {}, ...kel.map((k, i) => {
        const tr = el('tr', { class: (i === 1 ? 'sawah' : '') + (state.kelasFokus === i ? ' fokus' : ''), tabindex: '0', title: `Sorot ${k.kelas} di peta` },
          el('td', {}, el('i', { style: `background:${WARNA[i]}` }), k.kelas), el('td', {}, nf0.format(k.ha)), el('td', {}, nf1.format(100 * k.ha / total) + '%'));
        tr.addEventListener('click', () => fokusKelas(i));
        tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') fokusKelas(i); });
        return tr;
      })));
    renderSorotan();

    // per tahun
    const ys = TAHUN.map((y) => kelasWilayah(y)[1].ha);
    $('#years').replaceChildren(...TAHUN.map((y, i) => {
      const d = i ? ys[i] - ys[i - 1] : null;
      return el('div', {}, el('span', {}, `${y}`), el('b', {}, `${nf0.format(ys[i])} ha`),
        el('em', {}, d === null ? 'awal' : Math.abs(d) < 0.5 ? 'tetap' : `${tanda(d)} ha`));
    }));
  }

  function proyeksiWilayah() {
    if (!D.proyeksi_sawah) return null;
    const rows = D.proyeksi_sawah.filter((r) => (!state.kab || r.kabupaten === state.kab) && (!state.kec || r.kecamatan === state.kec));
    const tahun = [...new Set(rows.map((r) => r.tahun))].sort((a, b) => a - b);
    const sawah = tahun.map((y) => rows.filter((r) => r.tahun === y).reduce((a, r) => a + r.proyeksi_sawah_ha, 0));
    const bangun = tahun.map((y) => rows.filter((r) => r.tahun === y).reduce((a, r) => a + r.proyeksi_terbangun_ha, 0));
    return { tahun, sawah, bangun, s2025: sawah[tahun.indexOf(2025)] || 0, s2030: sawah[tahun.indexOf(2030)] || 0 };
  }

  // ---------- grafik ringkas di halaman Ringkasan
  function renderKab() {
    const t = state.tahun;
    let labels, nilai, warna, klik;
    if (!state.kab) {
      $('#judul-kab').textContent = `Luas sawah per kabupaten, ${t} (ha)`;
      labels = KAB; nilai = KAB.map((k) => kelasWilayah(t, k, '')[1].ha); warna = KAB.map((k) => WARNA_KAB[k]);
      klik = (i) => pilih(KAB[i], '');
    } else {
      const rows = D.ringkasan_kecamatan.filter((r) => r.Tahun === t && r.Kabupaten === state.kab).sort((a, b) => b['Sawah (ha)'] - a['Sawah (ha)']).slice(0, 10);
      $('#judul-kab').textContent = `10 kecamatan sawah terluas, ${state.kab} (ha)`;
      labels = rows.map((r) => r.Kecamatan); nilai = rows.map((r) => r['Sawah (ha)']);
      warna = rows.map((r) => redup(WARNA_KAB[state.kab], !state.kec || r.Kecamatan === state.kec));
      klik = (i) => pilih(state.kab, rows[i].Kecamatan);
    }
    chart('c-kab', {
      type: 'bar',
      data: { labels, datasets: [{ data: nilai, backgroundColor: warna, borderRadius: 0 }] },
      options: {
        indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${nf0.format(c.raw)} ha sawah` } } },
        scales: { x: { ticks: { callback: (v) => nf0.format(v) } }, y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11 } } } },
        onClick: (_, els) => { if (els.length) klik(els[0].index); },
        onHover: (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
      },
    });
  }
  function renderMini() {
    const pr = proyeksiWilayah();
    const labels = pr ? pr.tahun : TAHUN, data = pr ? pr.sawah : TAHUN.map((y) => kelasWilayah(y)[1].ha);
    chart('c-mini', {
      type: 'line',
      data: { labels, datasets: [{ data, borderColor: css('--daun'), backgroundColor: color(css('--daun'), .12), fill: true, tension: .25,
        pointRadius: labels.map((y) => (y === state.tahun ? 5 : 2.5)), pointBackgroundColor: labels.map((y) => (y > 2025 ? css('--panel') : css('--daun'))),
        segment: { borderDash: (c) => (labels[c.p0DataIndex] >= 2025 ? [5, 4] : undefined) } }] },
      options: {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${nf0.format(c.raw)} ha${labels[c.dataIndex] > 2025 ? ' (proyeksi)' : ''}` } } },
        scales: { y: { ticks: { callback: (v) => nf0.format(v), maxTicksLimit: 4 } }, x: { grid: { display: false } } },
      },
    });
  }
  const color = (hex, a) => { const h = hex.replace('#', ''); if (h.length !== 6) return hex; return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; };

  // ---------- halaman Alur & Metode: angka diambil dari data
  function renderAlur() {
    const IMP = [['B12 musim tanam 2 (SWIR)', 8.2], ['LSWI persentil 90', 7.5], ['B11 musim tanam 2 (SWIR)', 6.7], ['Kemiringan lereng', 6.6], ['NDWI musim tanam 2', 5.3],
      ['NDWI musim tanam 3', 4.8], ['B8 musim tanam 2 (NIR)', 4.1], ['B11 musim tanam 3', 4.1], ['NDVI maks tetangga 5×5', 3.4], ['NDVI minimum', 3.3]];
    $('#alur-importance').replaceChildren(...IMP.map(([n, v]) => el('li', {}, el('span', {}, n), el('span', { class: 'batang' }, el('span', { style: `width:${v / 8.2 * 100}%` })), el('b', {}, nf1.format(v) + '%'))));
    const am = D.akurasi_model || [];
    $('#alur-akurasi').replaceChildren(el('thead', {}, el('tr', {}, el('th', {}, 'Skema uji'), el('th', {}, 'Kelompok'), el('th', {}, 'OA'), el('th', {}, 'Kappa'))),
      el('tbody', {}, ...am.map((r) => el('tr', {}, el('td', { class: 'l' }, r.skema), el('td', { class: 'l' }, r.kelompok), el('td', {}, nf3.format(r.oa)), el('td', {}, nf3.format(r.kappa))))));
    const t = TAHUN[TAHUN.length - 1];
    const tot = (k) => kelasWilayah(t, k, '')[1].ha;
    $('#alur-luas').replaceChildren(...KAB.map((k) => el('div', {}, el('span', {}, `Sawah ${k} ${t}`), el('b', {}, `${nf0.format(tot(k))} ha`), el('em', {}, `${nf0.format(tot(k) / 0.04)} piksel × 0,04 ha`))),
      el('div', {}, el('span', {}, `Total ${t}`), el('b', {}, `${nf0.format(KAB.reduce((a, k) => a + tot(k), 0))} ha`), el('em', {}, 'tiga kabupaten')));
    $('#alur-bps').replaceChildren(el('thead', {}, el('tr', {}, el('th', {}, 'Kabupaten'), el('th', {}, 'Model (ha)'), el('th', {}, 'BPS (ha)'), el('th', {}, 'Selisih'), el('th', {}, 'IP'))),
      el('tbody', {}, ...KAB.map((k) => { const r = val(k, t); return el('tr', {}, el('td', {}, k), el('td', {}, nf0.format(r.sawah_model_ha)), el('td', {}, `${nf0.format(r.sawah_bps_ha)} (${r.tahun_data_bps})`),
        el('td', {}, `${tandaHa(r.selisih_sawah_ha)} ha`, el('small', {}, `(${tanda(r.selisih_sawah_pct)}%)`)), el('td', {}, nf2.format(r.ip_implisit_model))); })));
    const ml = (D.moran_lisa || []).filter((r) => r.tahun === t);
    $('#alur-moran').replaceChildren(el('thead', {}, el('tr', {}, el('th', {}, 'Kabupaten'), el('th', {}, "Moran's I"), el('th', {}, 'p'), el('th', {}, 'Sel grid'), el('th', {}, 'Sel HH'))),
      el('tbody', {}, ...ml.map((r) => el('tr', {}, el('td', {}, r.kabupaten), el('td', {}, nf3.format(r.moran_i_global)), el('td', {}, nf3.format(r.p_value)), el('td', {}, nf0.format(r.jumlah_sel_global)), el('td', {}, nf0.format(r.sel_hh))))));
    const fk = D.faktor_penyusutan || [];
    $('#alur-faktor').replaceChildren(el('thead', {}, el('tr', {}, el('th', {}, 'Faktor'), el('th', {}, 'β'), el('th', {}, 'p'), el('th', {}, 'RF (%)'))),
      el('tbody', {}, ...fk.map((r) => el('tr', { class: r.p_value < 0.05 ? 'pilih' : '' }, el('td', { class: 'l' }, r.nama_faktor), el('td', {}, nf3.format(r.koefisien_standar_beta)), el('td', {}, nf3.format(r.p_value)), el('td', {}, nf1.format(r.kontribusi_rf_pct))))));
    if (fk.length) $('#alur-faktor').append(el('caption', {}, `R² model OLS = ${nf3.format(fk[0].r_squared_model)}; baris berwarna signifikan pada p < 0,05.`));
    const all = D.proyeksi_sawah || [];
    if (all.length) {
      const sum = (y, f) => all.filter((r) => r.tahun === y).reduce((a, r) => a + r[f], 0);
      $('#alur-proj').replaceChildren(
        el('div', {}, el('span', {}, 'Sawah 2025 (peta)'), el('b', {}, `${nf0.format(sum(2025, 'proyeksi_sawah_ha'))} ha`), el('em', {}, 'hasil pemetaan')),
        el('div', {}, el('span', {}, 'Sawah 2030 (proyeksi)'), el('b', {}, `${nf0.format(sum(2030, 'proyeksi_sawah_ha'))} ha`), el('em', {}, `susut ${nf1.format(sum(2025, 'proyeksi_sawah_ha') - sum(2030, 'proyeksi_sawah_ha'))} ha`)),
        el('div', {}, el('span', {}, 'Lahan terbangun 2030'), el('b', {}, `${nf0.format(sum(2030, 'proyeksi_terbangun_ha'))} ha`), el('em', {}, `+${nf1.format(sum(2030, 'proyeksi_terbangun_ha') - sum(2025, 'proyeksi_terbangun_ha'))} ha dari 2025`)));
    }
  }

  // ---------- halaman Analisis Spasial (grid 1 km, Moran's I, LISA)
  const GL = D.grid_lisa;
  const WARNA_LISA = ['#d6dbd2', '#c8553d', '#3d7fb8', '#9cc7e6', '#f0a650'];
  const ARTI_LISA = [
    ['Tidak signifikan', 'Pola di sel ini tidak berbeda nyata dari acak (p ≥ 0,05).'],
    ['HH · sentra sawah', 'Sawah banyak dan dikelilingi sel yang juga banyak sawahnya. Kawasan inti yang paling perlu dilindungi.'],
    ['LL · kawasan non-sawah', 'Sawah sedikit dan dikelilingi sel yang juga sedikit sawahnya: kota, hutan, lereng gunung, tegalan.'],
    ['LH · kantong non-sawah', 'Sawah sedikit tetapi dikelilingi sentra sawah. Biasanya permukiman atau bangunan yang sudah masuk ke kawasan sawah.'],
    ['HL · sawah terpencil', 'Sawah banyak tetapi dikelilingi sel yang sedikit sawahnya. Petak sawah yang terisolasi dan rentan beralih fungsi.'],
  ];
  let mapLisa = null, lyrLisa = null, lapisLisa = 'lisa';
  const selLisa = [];
  const SP = D.spasial;
  const WARNA_GI = ['#d6dbd2', '#b2182b', '#d6604d', '#f4a582', '#92c5de', '#4393c3', '#2166ac'];
  let mapKecSp = null, lyrKecSp = null, varKec = 'persen_sawah', modeKec = 'nilai';
  const WARNA_LISA_KEC = { HH: '#c8553d', LL: '#3d7fb8', LH: '#9cc7e6', HL: '#f0a650', 'Tidak signifikan': '#d6dbd2' };
  function initMapKecSp() {
    if (mapKecSp || !SP) return;
    mapKecSp = L.map('map-kec-spasial', { zoomSnap: 0.25, scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 16, attribution: '© OpenStreetMap contributors' }).addTo(mapKecSp);
    const byKey = Object.fromEntries(SP.kecamatan.map((r) => [r.kab + '|' + r.kec, r]));
    lyrKecSp = L.geoJSON(D.geo_kec, {
      style: () => ({ color: '#ffffff', weight: 0.8, fillOpacity: 0.85 }),
      onEachFeature: (f, l) => {
        l.bindTooltip(() => {
          const r = byKey[f.properties.kab + '|' + f.properties.nama]; const v = SP.variabel.find((x) => x.kode === varKec);
          return r ? `<b>${r.kec}</b> · ${r.kab}<br>${v.nama}: ${fmtVar(r[varKec], v.satuan)}<br>Klaster LISA: ${r['lisa_' + varKec]}` : f.properties.nama;
        }, { sticky: true });
        l.on('click', () => pilih(f.properties.kab, f.properties.nama));
      },
    }).addTo(mapKecSp);
    L.geoJSON(D.geo_kab, { style: () => ({ color: css('--ink'), weight: 2, fill: false }), interactive: false }).addTo(mapKecSp);
    mapKecSp.fitBounds(lyrKecSp.getBounds(), { padding: [6, 6] });
    const sel = $('#sel-var-kec');
    sel.replaceChildren(...SP.variabel.map((v) => new Option(v.nama, v.kode)));
    sel.value = varKec;
    sel.addEventListener('change', () => { varKec = sel.value; warnaiKecSp(); });
    document.querySelectorAll('input[name=mode-kec]').forEach((r) => r.addEventListener('change', () => { modeKec = r.value; warnaiKecSp(); }));
    warnaiKecSp();
  }
  const fmtVar = (x, sat) => (sat === '%' ? nf1.format(x) + '%' : sat === 'ha' ? nf1.format(x) + ' ha' : nf0.format(x) + ' ' + sat);
  function warnaiKecSp() {
    if (!mapKecSp) return;
    const byKey = Object.fromEntries(SP.kecamatan.map((r) => [r.kab + '|' + r.kec, r]));
    const v = SP.variabel.find((x) => x.kode === varKec);
    const nilai = SP.kecamatan.map((r) => r[varKec]).sort((a, b) => a - b);
    const q = [0.2, 0.4, 0.6, 0.8].map((p) => nilai[Math.floor(p * (nilai.length - 1))]);
    const PAL = varKec === 'persen_sawah' ? ['#e8f5ee', '#b5e3c8', '#6cc497', '#1f9d68', '#047857'] : ['#f6e4dd', '#ebbaa9', '#da8a74', '#c05b45', '#8c3424'];
    const kelas = (x) => (x <= q[0] ? 0 : x <= q[1] ? 1 : x <= q[2] ? 2 : x <= q[3] ? 3 : 4);
    lyrKecSp.setStyle((f) => {
      const r = byKey[f.properties.kab + '|' + f.properties.nama];
      const dipilih = f.properties.kab === state.kab && f.properties.nama === state.kec;
      const isi = !r ? '#cccccc' : modeKec === 'lisa' ? WARNA_LISA_KEC[r['lisa_' + varKec]] : PAL[kelas(r[varKec])];
      return { fillColor: isi, color: dipilih ? css('--padi') : '#ffffff', weight: dipilih ? 3 : 0.8, fillOpacity: !state.kab || f.properties.kab === state.kab ? 0.88 : 0.35 };
    });
    const lg = $('#legend-kec-spasial');
    if (modeKec === 'lisa') lg.replaceChildren(el('span', {}, `Klaster LISA ${v.nama.toLowerCase()}:`), ...Object.entries(WARNA_LISA_KEC).map(([k, c]) => el('span', {}, el('i', { style: `background:${c}` }), k)));
    else {
      const bt = [nilai[0], ...q, nilai[nilai.length - 1]];
      lg.replaceChildren(el('span', {}, `${v.nama} (kuintil):`), ...PAL.map((c, i) => el('span', {}, el('i', { style: `background:${c}` }), `${fmtVar(bt[i], v.satuan)} – ${fmtVar(bt[i + 1], v.satuan)}`)));
    }
    document.querySelectorAll('#tbl-moran-var tbody tr').forEach((tr) => tr.classList.toggle('pilih', tr.dataset.kode === varKec));
  }
  function renderSpasialKec() {
    if (!SP) return;
    $('#rata-tetangga').textContent = nf1.format(SP.bobot.rata_tetangga);
    const arti = (I, p) => (p >= 0.05 ? 'acak (tidak signifikan)' : I > 0.5 ? 'mengelompok kuat' : I > 0.3 ? 'mengelompok sedang' : I > 0 ? 'mengelompok lemah' : 'menyebar');
    $('#tbl-moran-var').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', {}, 'Variabel'), el('th', {}, "Moran's I"), el('th', {}, 'p'), el('th', {}, 'Kecamatan HH'), el('th', {}, 'Pola'))),
      el('tbody', {}, ...SP.variabel.map((v) => {
        const tr = el('tr', { class: 'klik-var', 'data-kode': v.kode, tabindex: '0' }, el('td', { class: 'l' }, v.nama), el('td', {}, nf3.format(v.moran_i)), el('td', {}, nf3.format(v.p_value)),
          el('td', {}, String(v.jumlah_hh)), el('td', { class: 'l' }, arti(v.moran_i, v.p_value)));
        const go = () => { varKec = v.kode; $('#sel-var-kec').value = v.kode; warnaiKecSp(); };
        tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        return tr;
      })));
    $('#tbl-bivariat').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', {}, 'Faktor di kecamatan'), el('th', { class: 'l' }, 'Dibandingkan dengan'), el('th', {}, 'I bivariat'), el('th', {}, 'p'), el('th', { class: 'l' }, 'Arti'))),
      el('tbody', {}, ...SP.bivariat.map((b) => el('tr', {}, el('td', {}, b.x), el('td', { class: 'l' }, b.y), el('td', {}, nf3.format(b.moran_i)), el('td', {}, nf3.format(b.p_value)),
        el('td', { class: 'l' }, b.p_value < 0.05 ? (b.moran_i > 0 ? 'berkaitan positif, signifikan' : 'berkaitan negatif, signifikan') : 'tidak berkaitan nyata')))));
    const vs = Object.fromEntries(SP.variabel.map((v) => [v.kode, v]));
    const b1 = SP.bivariat[0], b2 = SP.bivariat[1];
    $('#simpul-kec').textContent = `Keempat variabel mengelompok secara spasial. Kecamatan dengan tambahan lahan terbangun besar cenderung bertetangga dengan kecamatan yang sawahnya diproyeksikan banyak menyusut (I = ${nf3.format(b2.moran_i)}, p = ${nf3.format(b2.p_value)}), sedangkan kepadatan penduduk ${b1.p_value < 0.05 ? 'juga berkaitan' : 'tidak berkaitan nyata'} (I = ${nf3.format(b1.moran_i)}, p = ${nf3.format(b1.p_value)}). Jadi tekanan alih fungsi lebih mengikuti perluasan bangunan di sekitarnya daripada kepadatan penduduk.`;
    warnaiKecSp();
  }
  // Korelogram dan gradien jarak dihitung sekali dari grid 1 km
  let cacheJarak = null;
  function renderJarak() {
    if (!GL) return;
    const d = lisaTahun(), n = GL.gx.length, v = d.pct;
    const cx = GL.gx.map((x) => x * GL.sel_m + GL.sel_m / 2), cy = GL.gy.map((y) => y * GL.sel_m + GL.sel_m / 2);
    if (!cacheJarak || cacheJarak.t !== state.tahun) {
      const mean = v.reduce((a, b) => a + b, 0) / n, z = v.map((x) => x - mean), ss = z.reduce((a, b) => a + b * b, 0);
      const B = 15, num = new Array(B).fill(0), cnt = new Array(B).fill(0);
      for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
        const dd = Math.hypot(cx[i] - cx[k], cy[i] - cy[k]) / 1000;
        const b = Math.ceil(dd - 1e-6) - 1;
        if (b >= 0 && b < B) { num[b] += 2 * z[i] * z[k]; cnt[b] += 2; }
      }
      const I = num.map((s, b) => (cnt[b] ? (n / cnt[b]) * s / ss : 0));
      const [px, py] = proj4('EPSG:4326', 'EPSG:32749', [110.8243, -7.5755]);
      const jarak = cx.map((x, i) => Math.hypot(x - px, cy[i] - py) / 1000);
      cacheJarak = { t: state.tahun, I, jarak };
    }
    const { I, jarak } = cacheJarak;
    const lbl = I.map((_, b) => `${b + 1}`);
    const separuh = I.findIndex((x) => x <= I[0] / 2);
    $('#ket-korelogram').textContent = `Moran's I untuk pasangan sel yang berjarak 0–1 km, 1–2 km, dan seterusnya. Pengelompokan paling kuat di jarak dekat (${nf3.format(I[0])} pada 1 km), tinggal separuhnya di sekitar ${separuh >= 0 ? separuh + 1 : '>15'} km, dan masih positif ${nf3.format(I[I.length - 1])} pada 15 km. Artinya pola sawah berskala luas: hamparan sawah dataran rendah Klaten–Sukoharjo berlawanan dengan kawasan lereng Merapi–Merbabu dan perbukitan.`;
    chart('c-korelogram', {
      type: 'line',
      data: { labels: lbl, datasets: [{ label: "Moran's I", data: I, borderColor: css('--daun'), backgroundColor: color(css('--daun'), 0.12), fill: true, tension: 0.25, pointRadius: 3 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { title: (it) => `jarak ${it[0].dataIndex}–${it[0].dataIndex + 1} km`, label: (c) => `Moran's I ${nf3.format(c.raw)}` } } },
        scales: { x: { title: { display: true, text: 'jarak antar sel (km)' } }, y: { title: { display: true, text: "Moran's I" }, suggestedMin: 0 } } },
    });
    const BW = 2, nb = Math.ceil(Math.max(...jarak) / BW);
    const sum = new Array(nb).fill(0), cnt = new Array(nb).fill(0);
    jarak.forEach((dd, i) => { if (state.kab && GL.kabupaten[GL.kab[i]] !== state.kab) return; const b = Math.floor(dd / BW); sum[b] += v[i]; cnt[b] += 1; });
    const lab = [], rata = [], ha = [];
    for (let b = 0; b < nb; b++) if (cnt[b] >= 5) { lab.push(`${b * BW}–${(b + 1) * BW}`); rata.push(sum[b] / cnt[b]); ha.push(sum[b]); }
    const iMax = rata.indexOf(Math.max(...rata));
    $('#ket-jarak').textContent = `Rata-rata persen sawah sel 1 km per cincin 2 km dari pusat Kota Surakarta${state.kab ? ', ' + state.kab : ''}. Dekat kota sawah sedikit karena tertekan permukiman; porsi tertinggi di jarak ${lab[iMax] || '–'} km (${nf1.format(rata[iMax] || 0)}%), lalu turun lagi di lereng Merapi–Merbabu dan perbukitan.`;
    chart('c-jarak', {
      data: { labels: lab, datasets: [
        { type: 'line', label: 'Rata-rata % sawah', data: rata, borderColor: css('--daun'), backgroundColor: css('--daun'), yAxisID: 'y', tension: 0.25, pointRadius: 3 },
        { type: 'bar', label: 'Luas sawah (ha)', data: ha, backgroundColor: color(css('--padi'), 0.35), yAxisID: 'y1', borderRadius: 0 }] },
      options: { plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: { callbacks: { label: (c) => (c.dataset.yAxisID === 'y' ? `${nf1.format(c.raw)}% sawah` : `${nf0.format(c.raw)} ha sawah`) } } },
        scales: { x: { title: { display: true, text: 'jarak dari pusat Kota Surakarta (km)' } }, y: { title: { display: true, text: '% sawah' }, min: 0 },
          y1: { position: 'right', grid: { drawOnChartArea: false }, ticks: { callback: (x) => nf0.format(x) }, title: { display: true, text: 'ha sawah' } } } },
    });
  }
  function lisaTahun() { const t = String(state.tahun); return { pct: GL.pct[t], kode: GL.lisa[t] }; }
  function warnaPctSel(p) { return warnaDari([[10, '#e8f5ee'], [30, '#b5e3c8'], [50, '#6cc497'], [70, '#1f9d68'], [101, '#047857']], p); }
  function initMapLisa() {
    if (mapLisa || !GL) return;
    mapLisa = L.map('map-lisa', { zoomSnap: 0.25, preferCanvas: true, scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 16, attribution: '© OpenStreetMap contributors' }).addTo(mapLisa);
    const ren = L.canvas({ padding: 0.3 });
    const toLL = (x, y) => { const [lon, lat] = proj4('EPSG:32749', 'EPSG:4326', [x, y]); return [lat, lon]; };
    lyrLisa = L.layerGroup().addTo(mapLisa);
    GL.gx.forEach((gx, i) => {
      const x = gx * GL.sel_m, y = GL.gy[i] * GL.sel_m, s = GL.sel_m;
      const poly = L.polygon([toLL(x, y), toLL(x + s, y), toLL(x + s, y + s), toLL(x, y + s)], { renderer: ren, weight: 0.3, color: '#ffffff', fillOpacity: 0.85 });
      poly.bindTooltip(() => { const d = lisaTahun(); return `<b>${GL.kabupaten[GL.kab[i]]}</b>${GL.lintas[i] ? ' · berbatasan kabupaten lain' : ''}<br>Sawah ${nf1.format(d.pct[i])}% (${nf0.format(d.pct[i])} ha dari 100 ha)<br>Klaster LISA: ${GL.kode_lisa[+d.kode[i]]}${SP ? '<br>Gi*: ' + SP.kode_gi[+SP.gi[String(state.tahun)][i]] : ''}`; }, { sticky: true });
      poly.addTo(lyrLisa); selLisa.push(poly);
    });
    L.geoJSON(D.geo_kab, { style: () => ({ color: css('--ink'), weight: 2, fill: false }), interactive: false }).addTo(mapLisa);
    L.control.scale({ metric: true, imperial: false }).addTo(mapLisa);
    mapLisa.fitBounds(L.featureGroup(selLisa).getBounds(), { padding: [8, 8] });
    document.querySelectorAll('input[name=lapis-lisa]').forEach((r) => r.addEventListener('change', () => { lapisLisa = r.value; warnaiLisa(); }));
    warnaiLisa();
  }
  function warnaiLisa() {
    if (!mapLisa) return;
    const d = lisaTahun();
    selLisa.forEach((p, i) => {
      const k = +d.kode[i], diKab = !state.kab || GL.kabupaten[GL.kab[i]] === state.kab;
      const gi = SP ? +SP.gi[String(state.tahun)][i] : 0;
      const isi = lapisLisa === 'lisa' ? WARNA_LISA[k] : lapisLisa === 'gi' ? WARNA_GI[gi] : warnaPctSel(d.pct[i]);
      p.setStyle({ fillColor: isi, fillOpacity: diKab ? 0.88 : 0.25 });
    });
    $('#judul-lisa').textContent = lapisLisa === 'lisa' ? `Peta klaster LISA, grid 1 km (${state.tahun})` : lapisLisa === 'gi' ? `Hotspot Getis-Ord Gi* sawah, grid 1 km (${state.tahun})` : `Persen sawah per sel 1 km (${state.tahun})`;
    const lg = $('#legend-lisa');
    if (lapisLisa === 'lisa') lg.replaceChildren(...GL.kode_lisa.map((n, k) => el('span', {}, el('i', { style: `background:${WARNA_LISA[k]}` }), n)));
    else if (lapisLisa === 'gi') {
      const d0 = SP.gi[String(state.tahun)], hit = new Array(7).fill(0); for (const ch of d0) hit[+ch] += 1;
      lg.replaceChildren(...[1, 2, 3, 0, 4, 5, 6].map((k) => el('span', {}, el('i', { style: `background:${WARNA_GI[k]}` }), `${SP.kode_gi[k]} (${nf0.format(hit[k] * 100)} ha)`)));
    }
    else lg.replaceChildren(el('span', {}, '% sawah per sel'), ...[['< 10', '#e8f5ee'], ['10–30', '#b5e3c8'], ['30–50', '#6cc497'], ['50–70', '#1f9d68'], ['≥ 70', '#047857']].map(([l, c]) => el('span', {}, el('i', { style: `background:${c}` }), l)));
  }
  function renderSpasial() {
    if (!GL) return;
    const d = lisaTahun(), n = GL.gx.length;
    const ml = (D.moran_lisa || []).find((r) => r.tahun === state.tahun) || {};
    const idx = GL.gx.map((_, i) => i).filter((i) => !state.kab || GL.kabupaten[GL.kab[i]] === state.kab);
    const hit = [0, 0, 0, 0, 0]; idx.forEach((i) => { hit[+d.kode[i]] += 1; });
    const hhLintas = idx.filter((i) => +d.kode[i] === 1 && GL.lintas[i]).length;
    // Moran's I dihitung ulang dari grid: z = nilai baku, lag = rata-rata z tetangga Queen (bobot baris)
    const pos = new Map(GL.gx.map((gx, i) => [gx + ',' + GL.gy[i], i]));
    const v = d.pct, mean = v.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
    const z = v.map((x) => (x - mean) / sd);
    const lag = z.map((_, i) => {
      let s = 0, m = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const j = pos.get((GL.gx[i] + dx) + ',' + (GL.gy[i] + dy));
        if (j !== undefined) { s += z[j]; m += 1; }
      }
      return m ? s / m : 0;
    });
    const I = z.reduce((a, zi, i) => a + zi * lag[i], 0) / z.reduce((a, zi) => a + zi * zi, 0);
    const kart = (lbl, val, ket) => el('div', { class: 'kpi' }, el('span', { class: 'kpi-lbl' }, lbl), el('span', { class: 'kpi-val' }, val), el('span', { class: 'kpi-ket' }, ket));
    $('#spasial-kpi').replaceChildren(
      kart("Moran's I global", nf3.format(ml.moran_i_global ?? I), `p = ${nf3.format(ml.p_value ?? 0.001)} (999 permutasi): sawah sangat mengelompok`),
      kart('Sel dianalisis', `${nf0.format(idx.length)} sel`, `${nf0.format(idx.length * 100)} ha, grid 1 km${state.kab ? ', ' + state.kab : ''}`),
      kart('Sentra sawah (HH)', `${nf0.format(hit[1] * 100)} ha`, `${nf0.format(hit[1])} sel`),
      kart('Sentra lintas kabupaten', `${nf0.format(hhLintas * 100)} ha`, `${nf0.format(hhLintas)} sel HH yang bertetangga dengan kabupaten lain`));
    $('#arti-klaster').replaceChildren(...[1, 3, 4, 2, 0].map((k) => el('li', {}, el('i', { style: `background:${WARNA_LISA[k]}` }), el('b', {}, ARTI_LISA[k][0]),
      el('span', { class: 'luas' }, `${nf0.format(hit[k] * 100)} ha`), el('p', {}, ARTI_LISA[k][1]))));
    $('#ket-moran').textContent = `Sumbu x: persen sawah sel (nilai baku). Sumbu y: rata-rata sel tetangga. Kemiringan garis = Moran's I = ${nf3.format(I)} (dihitung ulang di sini dari ${nf0.format(n)} sel; hasil notebook ${nf3.format(ml.moran_i_global ?? I)}). Titik di kanan atas = HH, kiri bawah = LL.`;
    const ds = [1, 2, 3, 4, 0].map((k) => ({ label: GL.kode_lisa[k], backgroundColor: WARNA_LISA[k], pointRadius: k ? 2.4 : 1.6, pointHoverRadius: 5,
      data: idx.filter((i) => +d.kode[i] === k).map((i) => ({ x: z[i], y: lag[i], i })) }));
    const xs = [Math.min(...z), Math.max(...z)];
    ds.push({ type: 'line', label: `Garis Moran (I = ${nf3.format(I)})`, data: xs.map((x) => ({ x, y: I * x })), borderColor: css('--ink'), borderWidth: 1.5, pointRadius: 0, borderDash: [5, 4] });
    chart('c-moran', {
      type: 'scatter', data: { datasets: ds },
      options: { animation: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } },
        tooltip: { callbacks: { label: (c) => (c.raw.i === undefined ? c.dataset.label : `${GL.kabupaten[GL.kab[c.raw.i]]}: sawah ${nf1.format(v[c.raw.i])}% · rata-rata tetangga ${nf1.format(mean + lag[c.raw.i] * sd)}%`) } } },
        scales: { x: { title: { display: true, text: 'persen sawah sel (z)' } }, y: { title: { display: true, text: 'rata-rata tetangga (z)' } } } },
    });
    const urut = [1, 3, 4, 2, 0];
    const perKab = (k, kab) => GL.gx.reduce((a, _, i) => a + (GL.kabupaten[GL.kab[i]] === kab && +d.kode[i] === k ? 1 : 0), 0);
    chart('c-lisa-kab', {
      type: 'bar',
      data: { labels: KAB, datasets: urut.map((k) => ({ label: GL.kode_lisa[k], backgroundColor: KAB.map((kab) => redup(WARNA_LISA[k], !state.kab || state.kab === kab)), data: KAB.map((kab) => perKab(k, kab) * 100), borderRadius: 0 })) },
      options: { indexAxis: 'y', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${nf0.format(c.raw)} ha (${nf0.format(c.raw / 100)} sel)` } } },
        scales: { x: { stacked: true, ticks: { callback: (x) => nf0.format(x) }, title: { display: true, text: 'hektare (1 sel = 100 ha)' } }, y: { stacked: true, grid: { display: false } } } },
    });
    $('#tbl-lisa-kab').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', {}, 'Kabupaten'), el('th', {}, 'Sel'), el('th', {}, 'HH (ha)'), el('th', {}, 'HH lintas kab. (ha)'), el('th', {}, 'LH (ha)'), el('th', {}, 'HL (ha)'))),
      el('tbody', {}, ...KAB.map((kab) => {
        const sel = GL.kab.filter((k) => GL.kabupaten[k] === kab).length;
        const lin = GL.gx.reduce((a, _, i) => a + (GL.kabupaten[GL.kab[i]] === kab && +d.kode[i] === 1 && GL.lintas[i] ? 1 : 0), 0);
        return el('tr', { class: state.kab === kab ? 'pilih' : '' }, el('td', {}, kab), el('td', {}, nf0.format(sel)), el('td', {}, nf0.format(perKab(1, kab) * 100)),
          el('td', {}, nf0.format(lin * 100)), el('td', {}, nf0.format(perKab(3, kab) * 100)), el('td', {}, nf0.format(perKab(4, kab) * 100)));
      })));
    $('#spasial-angka').replaceChildren(
      el('div', {}, el('span', {}, "Moran's I (notebook)"), el('b', {}, nf3.format(ml.moran_i_global ?? I)), el('em', {}, `p = ${nf3.format(ml.p_value ?? 0.001)}`)),
      el('div', {}, el('span', {}, 'Sel signifikan'), el('b', {}, `${nf0.format(idx.length - hit[0])} sel`), el('em', {}, `${nf0.format((idx.length - hit[0]) * 100)} ha, p < 0,05`)),
      el('div', {}, el('span', {}, 'Tetangga per sel'), el('b', {}, 'maks. 8'), el('em', {}, 'Queen contiguity')));
    warnaiLisa();
  }

  // ---------- halaman Sumber Data
  let filterBps = '';
  const NAMA_VAR = { luas_lahan_sawah: 'Luas lahan sawah', luas_panen_padi: 'Luas panen padi', produksi_padi: 'Produksi padi', jumlah_penduduk: 'Jumlah penduduk', kepadatan_penduduk: 'Kepadatan penduduk', luas_tegal_kebun: 'Luas tegal/kebun' };
  function renderData() {
    const ref = D.referensi_bps || [], kua = D.kualitas_citra || [], fk = D.fokus_sawah_terbangun || [];
    const kartu = (lbl, val, ket) => el('div', { class: 'kpi' }, el('span', { class: 'kpi-lbl' }, lbl), el('span', { class: 'kpi-val' }, val), el('span', { class: 'kpi-ket' }, ket));
    const obs = kua.length ? kua.reduce((a, r) => a + r['obs bebas awan/tahun'], 0) / kua.length : 0;
    $('#data-kpi').replaceChildren(
      kartu('Data GEE', '8 dataset', 'Sentinel-2, Cloud Score+, WorldCover, Copernicus DEM, WorldPop, GHSL, VIIRS, geoBoundaries'),
      kartu('Citra bersih per piksel', `${nf0.format(obs)} / tahun`, 'rata-rata pengamatan bebas awan, 9 kabupaten-tahun'),
      kartu('Data BPS kabupaten', `${ref.length} angka`, `${new Set(ref.map((r) => r.variabel)).size} variabel, ${Math.min(...ref.map((r) => r.tahun))}–${Math.max(...ref.map((r) => r.tahun))}`),
      kartu('Data BPS kecamatan', `${nf0.format(fk.length)} baris`, '57 kecamatan × 2023–2025: penduduk, luas, kepadatan'));
    $('#tbl-kualitas').replaceChildren(
      el('thead', {}, el('tr', {}, ...['Kabupaten', 'Tahun', 'Obs bersih/tahun', 'Obs MT1', 'Obs MT2', 'Obs MT3', 'MT1 diisi median', 'Luas poligon (ha)', 'Luas resmi (ha)'].map((h, i) => el('th', { class: i ? '' : 'l' }, h)))),
      el('tbody', {}, ...kua.map((r) => el('tr', {}, el('td', {}, r.kabupaten), el('td', {}, String(r.tahun)), el('td', {}, nf1.format(r['obs bebas awan/tahun'])),
        el('td', {}, nf1.format(r['obs MT1'])), el('td', {}, nf1.format(r['obs MT2'])), el('td', {}, nf1.format(r['obs MT3'])),
        el('td', {}, nf2.format(r['MT1 diisi median tahunan (%)']) + '%'), el('td', {}, nf0.format(r['luas poligon batas (ha)'])), el('td', {}, nf0.format(r['luas resmi (ha)']))))));
    const vars = [...new Set(ref.map((r) => r.variabel))];
    const chips = [['', 'Semua'], ...vars.map((v) => [v, NAMA_VAR[v] || v])].map(([v, n]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(filterBps === v) }, n);
      b.addEventListener('click', () => { filterBps = v; renderData(); });
      return b;
    });
    $('#chip-bps').replaceChildren(...chips);
    const rows = ref.filter((r) => !filterBps || r.variabel === filterBps).sort((a, b) => a.variabel.localeCompare(b.variabel) || a.kabupaten.localeCompare(b.kabupaten) || a.tahun - b.tahun);
    $('#tbl-ref-bps').replaceChildren(
      el('thead', {}, el('tr', {}, ...['Kabupaten', 'Tahun', 'Variabel', 'Nilai', 'Sumber'].map((h, i) => el('th', { class: [0, 2, 4].includes(i) ? 'l' : '' }, h)))),
      el('tbody', {}, ...rows.map((r) => {
        const src = r.url ? el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.sumber) : r.sumber;
        return el('tr', {}, el('td', {}, r.kabupaten), el('td', {}, String(r.tahun)), el('td', { class: 'l' }, NAMA_VAR[r.variabel] || r.variabel),
          el('td', {}, `${nf0.format(r.nilai)} ${r.satuan || ''}`), el('td', { class: 'l' }, src));
      })));
    const tahunP = [...new Set(fk.map((r) => r.tahun))].sort();
    $('#tbl-pdd-kab').replaceChildren(
      el('thead', {}, el('tr', {}, ...['Kabupaten', 'Tahun', 'Penduduk (jiwa)', 'Luas (km²)', 'Kepadatan (jiwa/km²)', 'BPS kabupaten (jiwa)'].map((h, i) => el('th', { class: i ? '' : 'l' }, h)))),
      el('tbody', {}, ...KAB.flatMap((k) => tahunP.map((t) => {
        const rr = fk.filter((r) => r.kabupaten === k && r.tahun === t);
        const jiwa = rr.reduce((a, r) => a + r.jumlah_penduduk_jiwa, 0), luas = rr.reduce((a, r) => a + r.luas_wilayah_km2, 0);
        const kab = ref.find((r) => r.kabupaten === k && r.tahun === t && r.variabel === 'jumlah_penduduk');
        return el('tr', {}, el('td', {}, k), el('td', {}, String(t)), el('td', {}, nf0.format(jiwa)), el('td', {}, nf1.format(luas)), el('td', {}, nf0.format(jiwa / luas)), el('td', {}, kab ? nf0.format(kab.nilai) : '–'));
      }))));
  }
  function renderValidasiCara() {
    const t = state.tahun;
    const rows = KAB.map((k) => val(k, t));
    const mape = rows.reduce((a, r) => a + Math.abs(r.selisih_sawah_pct), 0) / rows.length;
    const m = rows.reduce((a, r) => a + r.sawah_model_ha, 0), b = rows.reduce((a, r) => a + r.sawah_bps_ha, 0);
    $('#val-ringkas').replaceChildren(
      el('div', {}, el('span', {}, `Sawah model ${t}`), el('b', {}, `${nf0.format(m)} ha`), el('em', {}, 'tiga kabupaten')),
      el('div', {}, el('span', {}, 'Sawah BPS terbaru'), el('b', {}, `${nf0.format(b)} ha`), el('em', {}, 'tiga kabupaten')),
      el('div', {}, el('span', {}, 'Selisih total'), el('b', {}, `${tandaHa(m - b)} ha`), el('em', {}, `${tanda(100 * (m / b - 1))}% dari BPS`)),
      el('div', {}, el('span', {}, 'Rata-rata selisih absolut'), el('b', {}, `${nf0.format(rows.reduce((a, r) => a + Math.abs(r.selisih_sawah_ha), 0) / rows.length)} ha`), el('em', {}, `MAPE ${nf1.format(mape)}%`)));
    renderGate();
  }
  function renderGate() {
    const g = D.quality_gate || [];
    if (!g.length) return;
    const vv = g.map((r) => val(r.kabupaten, r.tahun) || {});
    const rentang = (arr, f) => `${f(Math.min(...arr))} – ${f(Math.max(...arr))}`;
    const pct = (v) => nf2.format(v) + '%';
    const SY = [
      { judul: 'Piksel terisi data', batas: '≥ 97% luas kabupaten',
        arti: 'Luas piksel yang punya hasil klasifikasi dibagi luas poligon batas kabupaten.',
        alasan: 'Piksel kosong (tertutup awan sepanjang tahun atau di luar ekspor) membuat luas sawah terhitung terlalu kecil. Batas 97% memberi ruang untuk celah kecil di tepi batas.',
        capai: rentang(g.map((r) => 100 * r.cakupan), pct) },
      { judul: 'Wajar dibanding data resmi', batas: 'selisih ≤ 25% dan IP 1 – 3,5',
        arti: 'Selisih luas sawah model dengan luas lahan sawah BPS, dan indeks pertanaman implisit (luas panen BPS ÷ sawah model).',
        alasan: 'Angka BPS yang tersedia dari tahun 2019–2022 dan definisinya (lahan baku sawah) tidak sama persis dengan sawah yang terlihat di citra, jadi selisih sampai 25% masih diterima. IP di luar 1–3,5 berarti luas sawah tidak cocok dengan luas panen.',
        capai: `selisih ${rentang(vv.map((r) => r.selisih_sawah_pct || 0), (v) => tanda(v) + '%')}; IP ${rentang(vv.map((r) => r.ip_implisit_model || 0), (v) => nf2.format(v))}` },
      { judul: 'Model cukup yakin', batas: 'keyakinan rata-rata ≥ 0,60',
        arti: 'Untuk tiap piksel diambil probabilitas kelas tertinggi dari Random Forest, lalu dirata-rata. Nilai 1 = model sangat yakin; 0,20 = sama seperti menebak acak di antara 5 kelas.',
        alasan: 'Di bawah 0,60 berarti banyak piksel ragu antara dua kelas (misalnya sawah dan tegalan), sehingga luasnya tidak bisa diandalkan.',
        capai: rentang(g.map((r) => r.keyakinan), (v) => nf2.format(v)) },
      { judul: 'Tidak melonjak antar tahun', batas: 'perubahan sawah ≤ 5% per tahun',
        arti: 'Perubahan luas sawah dibanding tahun sebelumnya: |sawah tahun ini ÷ sawah tahun lalu − 1| × 100%, dibagi jumlah tahun.',
        alasan: 'Alih fungsi sawah yang nyata hanya puluhan hektare per tahun (di bawah 1%). Lonjakan di atas 5% hampir pasti karena salah klasifikasi akibat cuaca, bukan perubahan lahan.',
        capai: rentang(g.map((r) => r.ubah_sawah_pct_per_tahun), pct) },
    ];
    $('#gate-syarat').replaceChildren(...SY.map((x, i) => el('div', { class: 'syarat' },
      el('div', { class: 'syarat-head' }, el('span', { class: 'syarat-no' }, String(i + 1)), el('h5', {}, x.judul)),
      el('span', { class: 'batas' }, x.batas),
      el('dl', {}, el('dt', {}, 'Arti'), el('dd', {}, x.arti), el('dt', {}, 'Alasan'), el('dd', {}, x.alasan),
        el('dt', {}, 'Tercapai'), el('dd', { class: 'capai' }, x.capai)))));
    const cek = (ok, teks) => el('span', { class: 'cek' + (ok ? '' : ' gagal') }, teks);
    const th = (a, b) => el('th', {}, a, el('small', {}, b));
    $('#tbl-gate').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', { class: 'l' }, 'Kabupaten'), el('th', {}, 'Tahun'), th('1. Piksel terisi', '≥ 97%'), th('2. Selisih BPS', '≤ 25%'), th('2. IP', '1 – 3,5'),
        th('3. Keyakinan', '≥ 0,60'), th('4. Perubahan', '≤ 5%/tahun'), th('Hasil', 'semua syarat'))),
      el('tbody', {}, ...g.map((r, i) => {
        const v = vv[i], okBps = Math.abs(v.selisih_sawah_pct) <= 25 && v.ip_implisit_model >= 1 && v.ip_implisit_model <= 3.5;
        return el('tr', {}, el('td', {}, r.kabupaten), el('td', {}, String(r.tahun)),
          el('td', {}, cek(r.lolos_cakupan, pct(100 * r.cakupan))),
          el('td', {}, cek(okBps, tanda(v.selisih_sawah_pct) + '%')),
          el('td', {}, cek(okBps, nf2.format(v.ip_implisit_model))),
          el('td', {}, cek(r.lolos_keyakinan, nf2.format(r.keyakinan))),
          el('td', {}, cek(r.lolos_stabilitas, pct(r.ubah_sawah_pct_per_tahun))),
          el('td', {}, el('b', { class: r.layak_dashboard ? 'ya' : 'tidak' }, r.layak_dashboard ? 'dipakai' : 'tidak dipakai')));
      })));
    const lolos = g.filter((r) => r.layak_dashboard).length;
    $('#gate-simpul').textContent = `${lolos} dari ${g.length} pasangan kabupaten-tahun memenuhi keempat syarat, jadi semua angka di dashboard berasal dari peta yang lolos pemeriksaan. Titik hijau = syarat terpenuhi, merah = tidak.`;
  }
  function renderProyeksiCara() {
    const pr = proyeksiWilayah();
    if (!pr) return;
    const rows = D.proyeksi_sawah.filter((r) => (!state.kab || r.kabupaten === state.kab) && (!state.kec || r.kecamatan === state.kec));
    const sum = (y, f) => rows.filter((r) => r.tahun === y).reduce((a, r) => a + r[f], 0);
    const nKec = new Set(rows.map((r) => r.kecamatan)).size;
    const dB = sum(2030, 'proyeksi_terbangun_ha') - sum(2025, 'proyeksi_terbangun_ha'), dS = sum(2025, 'proyeksi_sawah_ha') - sum(2030, 'proyeksi_sawah_ha');
    const pdd25 = sum(2025, 'proyeksi_kepadatan_km2') / nKec, pdd30 = sum(2030, 'proyeksi_kepadatan_km2') / nKec;
    $('#proj-cara').replaceChildren(
      el('div', {}, el('span', {}, 'Sawah 2025 → 2030'), el('b', {}, `${nf0.format(pr.s2025)} → ${nf0.format(pr.s2030)} ha`), el('em', {}, `berkurang ${nf1.format(dS)} ha`)),
      el('div', {}, el('span', {}, 'Lahan terbangun baru'), el('b', {}, `+${nf1.format(dB)} ha`), el('em', {}, '2025 → 2030')),
      el('div', {}, el('span', {}, 'Sawah hilang per 1 ha bangunan'), el('b', {}, `${nf2.format(dB ? dS / dB : 0)} ha`), el('em', {}, 'rasio susut ÷ tambahan terbangun')),
      el('div', {}, el('span', {}, 'Kepadatan rata-rata kecamatan'), el('b', {}, `${nf0.format(pdd25)} → ${nf0.format(pdd30)}`), el('em', {}, `jiwa/km², ${nKec} kecamatan`)));
  }

  // ---------- sorotan otomatis untuk wilayah terpilih
  function renderSorotan() {
    const t = state.tahun, tp = thnPdd(), y = state.thnProj;
    const ul = $('#sorotan'), item = [];
    const tombol = (r) => { const b = el('button', { type: 'button' }, `${r.Kecamatan}${state.kab ? '' : ' (' + r.Kabupaten + ')'}`); b.addEventListener('click', () => pilih(r.Kabupaten, r.Kecamatan)); return b; };
    const ikonDari = (lbl) => (/penduduk|Terpadat/i.test(lbl) ? ['orang', 'cokelat'] : /terbangun/i.test(lbl) ? ['bangunan', 'merah']
      : /Susut|Proyeksi/i.test(lbl) ? ['turun', 'merah'] : /Berbatasan/i.test(lbl) ? ['peta', 'hijau'] : /Porsi/i.test(lbl) ? ['persen', ''] : ['sawah', 'hijau']);
    const baris = (lbl, isi, val) => el('li', {}, el('span', { class: 'lbl' }, lbl), isi, el('span', { class: 'val' }, val));
    if (state.kec) {
      $('#judul-sorotan').textContent = `Profil Kecamatan ${state.kec}`;
      const semua = D.ringkasan_kecamatan.filter((r) => r.Tahun === t && r.Kabupaten === state.kab);
      const d = pdd(state.kab, state.kec, tp);
      if (d) {
        const urutP = semua.map((r) => pdd(r.Kabupaten, r.Kecamatan, tp)?.kepadatan_penduduk_km2 || 0).sort((a, b) => b - a);
        item.push(baris('Penduduk dan kepadatan (BPS)', el('span', { class: 'teks' }, `${nf0.format(d.jumlah_penduduk_jiwa)} jiwa`),
          `${nf0.format(d.kepadatan_penduduk_km2)}/km² · #${urutP.indexOf(d.kepadatan_penduduk_km2) + 1} terpadat`));
        item.push(baris('Lahan terbangun dibanding sawah', el('span', { class: 'teks' }, `${nf0.format(d.luas_terbangun_ha)} ha terbangun`),
          `${nf2.format(d.rasio_terbangun_sawah)} × luas sawah`));
      }
      const p0 = prj(state.kab, state.kec, 2025), p1 = prj(state.kab, state.kec, y);
      if (p0 && p1) item.push(baris(`Proyeksi sawah ${y}`, el('span', { class: 'teks' }, `${nf0.format(p1.proyeksi_sawah_ha)} ha`),
        `−${nf1.format(p0.proyeksi_sawah_ha - p1.proyeksi_sawah_ha)} ha dari 2025`));
      const tet = D.fokus_sawah_terbangun?.find((r) => r.kabupaten === state.kab && r.kecamatan === state.kec && r.tahun === tp);
      if (tet) {
        const dalam = /internal/i.test(tet.berbatasan_lintas_kabupaten);
        item.push(baris('Berbatasan dengan kabupaten lain', el('span', { class: 'teks' }, dalam ? 'Tidak' : `Ya: ${tet.berbatasan_lintas_kabupaten}`),
          `rata-rata kepadatan tetangga ${nf0.format(tet.lag_kepadatan_tetangga)}/km²`));
      }
    } else {
      $('#judul-sorotan').textContent = 'Yang menonjol';
      const rows = D.ringkasan_kecamatan.filter((r) => r.Tahun === t && (!state.kab || r.Kabupaten === state.kab));
      const maks = (f) => rows.reduce((a, b) => (f(b) > f(a) ? b : a));
      const a = maks((r) => r['Sawah (ha)']);
      item.push(baris('Sawah terluas', tombol(a), `${nf0.format(a['Sawah (ha)'])} ha`));
      const b = maks((r) => r['Persen Sawah (%)']);
      item.push(baris('Porsi sawah tertinggi', tombol(b), `${nf0.format(b['Sawah (ha)'])} ha dari ${nf0.format(b['Luas Wilayah (ha)'])} ha (${nf1.format(b['Persen Sawah (%)'])}%)`));
      if (D.fokus_sawah_terbangun) {
        const c = maks((r) => pdd(r.Kabupaten, r.Kecamatan, tp)?.kepadatan_penduduk_km2 || 0);
        item.push(baris(`Terpadat (BPS ${tp})`, tombol(c), `${nf0.format(pdd(c.Kabupaten, c.Kecamatan, tp).kepadatan_penduduk_km2)} jiwa/km²`));
      }
      if (D.proyeksi_sawah) {
        const e = maks((r) => susut(r.Kabupaten, r.Kecamatan, y));
        item.push(baris(`Susut proyeksi terbesar 2025→${y}`, tombol(e), `−${nf1.format(susut(e.Kabupaten, e.Kecamatan, y))} ha`));
      }
    }
    ul.replaceChildren(...item);
  }

  // ---------- peta
  let map, lyrKec, lyrKab, lyrOverlay, marker;
  const warnaPersen = (p) => (SKALA.find(([b]) => p < b) || SKALA[SKALA.length - 1])[1];
  // Kepadatan (jiwa/km2): pasir ke cokelat tanah; susut proyeksi (ha): merah bata
  const SKALA_HA = [[250, '#e8f5ee'], [500, '#b5e3c8'], [1000, '#6cc497'], [1500, '#1f9d68'], [1e9, '#047857']];
  const LBL_HA = ['< 250', '250–500', '500–1.000', '1.000–1.500', '≥ 1.500'];
  const SKALA_PDD = [[1000, '#f2ece2'], [1500, '#dccab4'], [2000, '#bf9f80'], [3000, '#93705a'], [1e9, '#5e4537']];
  const SKALA_PRJ = [[1, '#f6e4dd'], [2, '#ebbaa9'], [3, '#da8a74'], [5, '#c05b45'], [1e9, '#8c3424']];
  const warnaDari = (sk, v) => (sk.find(([b]) => v < b) || sk[sk.length - 1])[1];
  const LBL_PDD = ['< 1.000', '1.000–1.500', '1.500–2.000', '2.000–3.000', '≥ 3.000'];
  const LBL_PRJ = ['< 1', '1–2', '2–3', '3–5', '≥ 5'];
  const thnPdd = () => Math.min(state.tahun, 2025);
  function warnaKec(p) {
    if (state.layer === 'pdd') { const r = pdd(p.kab, p.nama, thnPdd()); return r ? warnaDari(SKALA_PDD, r.kepadatan_penduduk_km2) : '#cccccc'; }
    if (state.layer === 'prj') return warnaDari(SKALA_PRJ, susut(p.kab, p.nama, state.thnProj));
    const r = rk(p.kab, p.nama, state.tahun);
    return warnaDari(SKALA_HA, r ? r['Sawah (ha)'] : 0);
  }
  function persenKec(nama, kab) { const r = rk(kab, nama, state.tahun); return r ? r['Persen Sawah (%)'] : 0; }
  function gayaKec(f) {
    const p = f.properties, dipilih = p.nama === state.kec && p.kab === state.kab;
    const diKab = !state.kab || p.kab === state.kab;
    const tampil = ['kec', 'pdd', 'prj'].includes(state.layer);
    return {
      color: dipilih ? css('--padi') : '#ffffff', weight: dipilih ? 3.5 : 0.7, opacity: tampil || dipilih ? 1 : 0.5,
      fillColor: warnaKec(p), fillOpacity: tampil ? (diKab ? 0.8 : 0.3) : 0,
    };
  }
  const gayaKab = () => ({ color: css('--ink'), weight: 2, fill: false });
  function isiTooltip(p) {
    const r = rk(p.kab, p.nama, state.tahun), d = pdd(p.kab, p.nama, thnPdd());
    const baris = [`<b>${p.nama}</b> · ${p.kab}`];
    if (r) baris.push(`Sawah ${nf0.format(r['Sawah (ha)'])} ha (${nf1.format(r['Persen Sawah (%)'])}%)`);
    if (d) baris.push(`Kepadatan ${nf0.format(d.kepadatan_penduduk_km2)} jiwa/km²`);
    if (prj(p.kab, p.nama, state.thnProj)) baris.push(`Susut 2025→${state.thnProj}: ${nf1.format(susut(p.kab, p.nama, state.thnProj))} ha`);
    return baris.join('<br>');
  }
  // Isolasi satu kelas di peta klasifikasi: piksel PNG lain dibuat transparan (hasil di-cache)
  const cacheKelas = {};
  function pngKelas(png, k) {
    const key = png + '|' + k;
    if (cacheKelas[key]) return Promise.resolve(cacheKelas[key]);
    return new Promise((ok, gagal) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0);
          const px = g.getImageData(0, 0, c.width, c.height), a = px.data;
          const h = WARNA[k], R = parseInt(h.slice(1, 3), 16), Gc = parseInt(h.slice(3, 5), 16), B = parseInt(h.slice(5, 7), 16);
          for (let i = 0; i < a.length; i += 4) {
            if (a[i + 3] && (Math.abs(a[i] - R) > 6 || Math.abs(a[i + 1] - Gc) > 6 || Math.abs(a[i + 2] - B) > 6)) a[i + 3] = 0;
          }
          g.putImageData(px, 0, 0);
          ok(cacheKelas[key] = c.toDataURL());
        } catch (e) { gagal(e); }
      };
      img.onerror = gagal;
      img.src = png;
    });
  }
  function fokusKelas(k) {
    state.kelasFokus = state.kelasFokus === k ? null : k;
    if (state.kelasFokus !== null && state.layer !== 'kls') {
      state.layer = 'kls';
      const r = document.querySelector('input[name=layer][value=kls]'); if (r) r.checked = true;
    }
    renderPeta(false); renderRingkasan();
  }
  function initMap() {
    map = L.map('map', { zoomControl: true, scrollWheelZoom: true, zoomSnap: 0.25 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(map);
    lyrKec = L.geoJSON(D.geo_kec, {
      style: gayaKec,
      onEachFeature: (f, l) => {
        l.bindTooltip(() => isiTooltip(f.properties), { sticky: true });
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
    // Peta dibuat saat halamannya mungkin masih tersembunyi: sesuaikan ukuran dan zoom begitu kontainernya punya ukuran
    let pas = false;
    new ResizeObserver(() => {
      const el0 = document.getElementById('map');
      if (!el0.offsetWidth) return;
      map.invalidateSize();
      if (!pas) { pas = true; renderPeta(true); }
    }).observe(document.getElementById('map'));
    document.querySelectorAll('input[name=layer]').forEach((r) => r.addEventListener('change', () => { state.layer = r.value; if (r.value !== 'kls') state.kelasFokus = null; renderPeta(false); renderRingkasan(); }));
  }
  function renderPeta(fit) {
    lyrKec.setStyle(gayaKec); lyrKab.setStyle(gayaKab);
    if (lyrOverlay && state.layer !== 'kls') { map.removeLayer(lyrOverlay); lyrOverlay = null; }
    if (state.layer === 'kls') {
      const o = D.overlay.find((x) => x.tahun === state.tahun);
      const pasang = (url) => {
        if (lyrOverlay) map.removeLayer(lyrOverlay);
        lyrOverlay = L.imageOverlay(url, o.bounds, { opacity: 0.88, interactive: false }).addTo(map);
        lyrKec.bringToFront(); lyrKab.bringToFront();
      };
      if (state.kelasFokus === null) pasang(o.png);
      else {
        const k = state.kelasFokus, t = state.tahun;
        pngKelas(o.png, k).then((url) => { if (state.layer === 'kls' && state.kelasFokus === k && state.tahun === t) pasang(url); })
          .catch(() => pasang(o.png)); // file:// tidak mengizinkan membaca piksel; tampilkan semua kelas
      }
    }
    const lg = $('#map-legend');
    const kotak = ([, c], lbl) => el('span', {}, el('i', { style: `background:${c}` }), lbl);
    if (state.layer === 'kec') {
      lg.replaceChildren(el('span', {}, `Luas sawah ${state.tahun} (ha)`), ...SKALA_HA.map((x, i) => kotak(x, LBL_HA[i])));
    } else if (state.layer === 'pdd') {
      lg.replaceChildren(el('span', {}, `Jiwa/km² ${thnPdd()} (BPS)`), ...SKALA_PDD.map((x, i) => kotak(x, LBL_PDD[i])));
    } else if (state.layer === 'prj') {
      lg.replaceChildren(el('span', {}, `Susut sawah 2025→${state.thnProj} (ha)`), ...SKALA_PRJ.map((x, i) => kotak(x, LBL_PRJ[i])));
    } else if (state.layer === 'kls') {
      lg.replaceChildren(el('span', {}, `Kelas ${state.tahun}, klik untuk menyorot:`), ...KELAS.map((k, i) => {
        const b = el('button', { type: 'button', 'aria-pressed': String(state.kelasFokus === i), class: state.kelasFokus !== null && state.kelasFokus !== i ? 'redup' : '' },
          el('i', { style: `background:${WARNA[i]}` }), k);
        b.addEventListener('click', () => fokusKelas(i));
        return b;
      }));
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
      const d = pdd(kc.kab, kc.nama, thnPdd()), p1 = prj(kc.kab, kc.nama, state.thnProj);
      if (d || p1) parts.push(el('p', { class: 'note' }, [d ? `Kepadatan ${nf0.format(d.kepadatan_penduduk_km2)} jiwa/km² (BPS ${thnPdd()}).` : '',
        p1 ? `Proyeksi sawah kecamatan ${state.thnProj}: ${nf0.format(p1.proyeksi_sawah_ha)} ha (−${nf1.format(susut(kc.kab, kc.nama, state.thnProj))} ha dari 2025).` : ''].join(' ').trim()));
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
    renderTabelKec(rows);
  }
  function renderTabelKec(semua) {
    const t = state.tahun;
    semua = semua || D.ringkasan_kecamatan.filter((r) => r.Tahun === t && (!state.kab || r.Kabupaten === state.kab));
    let rows = semua.map((r) => ({ ...r,
      'Kepadatan': pdd(r.Kabupaten, r.Kecamatan, thnPdd())?.kepadatan_penduduk_km2 ?? 0,
      'Susut': susut(r.Kabupaten, r.Kecamatan, state.thnProj) }));
    const q = state.cari.trim().toLowerCase();
    if (q) rows = rows.filter((r) => r.Kecamatan.toLowerCase().includes(q) || r.Kabupaten.toLowerCase().includes(q));
    $('#jumlah-kec').textContent = q ? `${rows.length} dari ${semua.length} kecamatan` : `${semua.length} kecamatan`;
    const kol = [['Kabupaten', 'l'], ['Kecamatan', 'l'], ['Sawah (ha)', 0], ['Persen Sawah (%)', 1], ['Kepadatan', 0], ['Susut', 1], ['Kelas Dominan', 'l'], ['Peringkat Sawah di Kabupaten', 'r']];
    const head = { 'Persen Sawah (%)': '% sawah', 'Peringkat Sawah di Kabupaten': 'Peringkat', 'Kepadatan': 'Jiwa/km²', 'Susut': `Susut →${state.thnProj} (ha)` };
    rows.sort((a, b) => { const x = a[urut.kol], y = b[urut.kol]; const c = typeof x === 'string' ? x.localeCompare(y) : x - y; return urut.turun ? -c : c; });
    const thead = el('tr', {}, ...kol.map(([k, f]) => {
      const th = el('th', { class: 'sort' + (f === 'l' ? ' l' : ''), tabindex: '0', title: 'Urutkan' }, (head[k] || k) + (urut.kol === k ? (urut.turun ? ' ▼' : ' ▲') : ''));
      const go = () => { urut = { kol: k, turun: urut.kol === k ? !urut.turun : typeof rows[0]?.[k] !== 'string' }; renderTabelKec(); };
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
    if (!body.length) body.push(el('tr', {}, el('td', { class: 'l', colspan: String(kol.length) }, `Tidak ada kecamatan yang cocok dengan "${state.cari}".`)));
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
    const kol = ['Kabupaten', 'Sawah model (ha)', 'Sawah BPS (ha)', 'Tahun BPS', 'Selisih', 'Luas panen (ha)', 'Produksi (ton)', 'IP model', 'IP BPS'];
    $('#tbl-bps').replaceChildren(el('thead', {}, el('tr', {}, ...kol.map((k, i) => el('th', { class: i ? '' : 'l' }, k)))),
      el('tbody', {}, ...KAB.map((k) => {
        const r = val(k, t);
        return el('tr', { class: state.kab === k ? 'pilih' : '' }, el('td', {}, k), el('td', {}, nf0.format(r.sawah_model_ha)), el('td', {}, nf0.format(r.sawah_bps_ha)),
          el('td', {}, String(r.tahun_data_bps)), el('td', {}, `${tandaHa(r.selisih_sawah_ha)} ha`, el('small', {}, `(${tanda(r.selisih_sawah_pct)}%)`)), el('td', {}, nf0.format(r.luas_panen_bps_ha)),
          el('td', {}, nf0.format(r.produksi_padi_bps_ton)), el('td', {}, nf2.format(r.ip_implisit_model)), el('td', {}, nf2.format(r.ip_implisit_bps)));
      })));
  }

  // ---------- perubahan
  function renderPerubahan() {
    const asal = ['Sawah', 'Tegalan/ladang', 'Vegetasi pohon'];
    const alih = (k, a) => (D.perubahan_lahan.find((r) => r.kabupaten === k && r.dari_kelas === a && r.ke_kelas === 'Lahan terbangun') || {}).luas_ha || 0;
    const ks = state.kab ? [state.kab] : KAB;
    const perAsal = asal.map((a) => ks.reduce((x, k) => x + alih(k, a), 0));
    const total = perAsal.reduce((x, y) => x + y, 0);
    $('#alih-ringkas').replaceChildren(
      el('div', { class: 'total' }, el('span', {}, `Total menjadi terbangun${state.kab ? ', ' + state.kab : ''}`), el('b', {}, `${nf1.format(total)} ha`), el('em', {}, '2023 → 2025')),
      ...asal.map((a, i) => el('div', {}, el('span', {}, el('i', { style: `background:${WARNA[KELAS.indexOf(a)]}` }), `dari ${a.toLowerCase()}`),
        el('b', {}, `${nf1.format(perAsal[i])} ha`), el('em', {}, total ? `${nf0.format(100 * perAsal[i] / total)}% dari total` : '–'))));
    const totKab = KAB.map((k) => asal.reduce((x, a) => x + alih(k, a), 0));
    const aktif = (k) => !state.kab || state.kab === k;
    // Angka di dalam segmen dan total di ujung batang
    const labelAlih = {
      id: 'labelAlih',
      afterDatasetsDraw(ch) {
        const g = ch.ctx; g.save(); g.font = `600 11px ${css('--mono')}`; g.textBaseline = 'middle';
        ch.data.datasets.forEach((ds, di) => ch.getDatasetMeta(di).data.forEach((bar, i) => {
          const v = ds.data[i], w = bar.width;
          if (v > 0 && w > 34) { g.fillStyle = di === 0 ? '#3a2e05' : '#ffffff'; g.textAlign = 'center'; g.fillText(nf1.format(v), bar.x - w / 2, bar.y); }
        }));
        const last = ch.getDatasetMeta(ch.data.datasets.length - 1).data;
        g.fillStyle = css('--ink'); g.textAlign = 'left'; g.font = `700 12px ${css('--mono')}`;
        last.forEach((bar, i) => g.fillText(`${nf1.format(totKab[i])} ha`, bar.x + 8, bar.y));
        g.restore();
      },
    };
    chart('c-alih', {
      type: 'bar',
      data: {
        labels: KAB,
        datasets: asal.map((a) => ({ label: `dari ${a.toLowerCase()}`, data: KAB.map((k) => alih(k, a)),
          backgroundColor: KAB.map((k) => redup(WARNA[KELAS.indexOf(a)], aktif(k))), borderRadius: 0, borderSkipped: false, maxBarThickness: 44 })),
      },
      options: {
        indexAxis: 'y', layout: { padding: { right: 64 } },
        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'rectRounded', padding: 14 } },
          tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${nf1.format(c.raw)} ha`, footer: (it) => `Total ${KAB[it[0].dataIndex]}: ${nf1.format(totKab[it[0].dataIndex])} ha` } } },
        scales: { x: { stacked: true, title: { display: true, text: 'hektare' }, ticks: { callback: (v) => nf0.format(v) } },
          y: { stacked: true, grid: { display: false }, ticks: { font: { size: 13, weight: '600' } } } },
        onClick: (_, els) => { if (els.length) pilih(KAB[els[0].index], ''); },
        onHover: (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
      },
      plugins: [labelAlih],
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
    const wk = { 'Validasi silang': '#047857', 'Uji transfer': '#6cc497', Pembanding: '#b9bfb6' };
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
    // Tiap tab punya halamannya sendiri; alamat #nama-tab bisa dibagikan
    const views = [...document.querySelectorAll('.view')], links = [...document.querySelectorAll('.nav a')];
    const alias = { lokasi: 'ringkasan', peta: 'ringkasan', proyeksi: 'perubahan' };
    const tampil = () => {
      let id = (location.hash || '#ringkasan').slice(1);
      if (id.startsWith('tahap-')) { id = 'alur'; } else id = alias[id] || id;
      if (!views.some((v) => v.id === 'hal-' + id)) id = 'ringkasan';
      views.forEach((v) => v.classList.toggle('aktif', v.id === 'hal-' + id));
      links.forEach((a) => a.classList.toggle('aktif', a.getAttribute('href') === '#' + id));
      document.body.classList.toggle('hal-dalam', id !== 'ringkasan');
      document.title = views.find((v) => v.id === 'hal-' + id).dataset.judul.replace(/&amp;/g, '&') + ' · Sawah Soloraya';
      if (id === 'ringkasan' && map) setTimeout(() => map.invalidateSize(), 30);
      if (id === 'spasial') setTimeout(() => { initMapLisa(); initMapKecSp(); mapLisa && mapLisa.invalidateSize(); mapKecSp && mapKecSp.invalidateSize(); }, 30);
      requestAnimationFrame(() => Object.values(charts).forEach((c) => c.resize()));
      const h = location.hash.slice(1);
      setTimeout(() => { if (h.startsWith('tahap-')) document.getElementById(h)?.scrollIntoView({ behavior: 'smooth' }); else window.scrollTo({ top: 0, behavior: 'instant' }); }, 60);
    };
    window.addEventListener('hashchange', tampil);
    tampil();
  }

  function render(fit) {
    renderRingkasan();
    renderPeta(!!fit);
    renderKecamatan();
    renderValidasi();
    renderPerubahan();
    renderAnalisisDosen();
    renderKab();
    renderMini();
    renderValidasiCara();
    renderProyeksiCara();
    renderSpasial();
    renderSpasialKec();
    renderJarak();
    if (state.titik) cariLokasi(state.titik[0], state.titik[1], true);
  }


  // TAMBAHAN
  const LABEL_FAKTOR = {
    tambahan_terbangun_ha: 'Tambahan lahan terbangun', luas_terbangun_ha: 'Luas lahan terbangun',
    tambahan_kepadatan: 'Pertumbuhan kepadatan', kepadatan_penduduk_km2: 'Kepadatan penduduk',
    lag_terbangun_tetangga_ha: 'Bangunan di tetangga', lag_kepadatan_tetangga: 'Kepadatan di tetangga',
  };
  function renderMetrik() {
    const am = D.akurasi_model || [], pk = D.akurasi_per_kelas || [];
    const sp = am.find((r) => r.skema === 'Spatial block CV') || {}, ac = am.find((r) => r.skema === 'CV acak');
    if (ac) $('#m-acak').textContent = nf3.format(ac.oa);
    const saw = pk.find((r) => r.kelas === 'Sawah') || {};
    const t = TAHUN[TAHUN.length - 1], vb = KAB.map((k) => val(k, t));
    const mapeV = vb.reduce((a, r) => a + Math.abs(r.selisih_sawah_pct), 0) / vb.length;
    const maeV = vb.reduce((a, r) => a + Math.abs(r.selisih_sawah_ha), 0) / vb.length;
    const ipV = vb.map((r) => r.ip_implisit_model);
    const fk = D.faktor_penyusutan || [];
    const baris = [
      ['grup', 'Akurasi klasifikasi piksel (Random Forest)'],
      ['Overall Accuracy (OA)', 'Jumlah titik uji yang kelasnya benar ÷ seluruh titik uji', 'Ukuran paling mudah dipahami dan standar untuk peta tutupan lahan; menjawab "berapa persen piksel yang benar"', nf3.format(sp.oa)],
      ["Cohen's Kappa", '(OA − peluang benar secara kebetulan) ÷ (1 − peluang kebetulan)', 'Dengan 5 kelas, sebagian tebakan bisa benar karena kebetulan; Kappa mengoreksinya dan lazim dilaporkan di penginderaan jauh', nf3.format(sp.kappa)],
      ['F1 makro', 'Rata-rata F1 kelima kelas; F1 = 2 × precision × recall ÷ (precision + recall)', 'Memberi bobot sama ke tiap kelas sehingga kelas kecil seperti air tidak tertutup oleh kelas besar', nf3.format(sp.f1_makro)],
      ['Precision dan recall per kelas', 'Precision: dari yang diprediksi sawah, berapa yang benar sawah. Recall: dari sawah sebenarnya, berapa yang tertangkap', 'Menunjukkan jenis kesalahan, terutama sawah tertukar dengan tegalan; penting karena tujuan utama adalah luas sawah', `sawah ${nf3.format(saw.precision || 0)} / ${nf3.format(saw.recall || 0)}`],
      ['grup', 'Validasi luas sawah terhadap BPS'],
      ['Selisih luas (ha)', 'Sawah model − sawah BPS per kabupaten', 'Hasil akhir yang dipakai adalah luas; selisih dalam hektare langsung bisa dibandingkan dengan statistik resmi', `rata-rata ${nf0.format(maeV)} ha`],
      ['MAPE', 'Rata-rata |selisih| ÷ sawah BPS × 100%', 'Membuat selisih tiga kabupaten yang luasnya berbeda bisa dibandingkan dan dirata-rata', nf1.format(mapeV) + '%'],
      ['Indeks pertanaman implisit', 'Luas panen padi BPS ÷ luas sawah model', 'Cek yang tidak bergantung pada angka sawah BPS lama (2019–2022); nilai wajar 1,5–3 kali tanam per tahun', `${nf2.format(Math.min(...ipV))}–${nf2.format(Math.max(...ipV))}`],
      ['grup', 'Model faktor pendorong penyusutan'],
      ['R²', 'Porsi variasi penyusutan sawah antar kecamatan yang dijelaskan model OLS', 'Menunjukkan seberapa kuat faktor yang dipilih menjelaskan penyusutan', fk.length ? nf3.format(fk[0].r_squared_model) : '–'],
      ['Koefisien β dan p-value', 'β terstandar = arah dan besar pengaruh; p < 0,05 = signifikan', 'Menjawab faktor mana yang benar-benar berpengaruh, bukan sekadar berkorelasi kebetulan', `${fk.filter((r) => r.p_value < 0.05).length} faktor signifikan`],
      ['Kontribusi Random Forest (%)', 'Feature importance Random Forest Regressor', 'Menangkap hubungan tidak linear yang tidak terlihat di OLS dan mengurutkan faktor dari yang terbesar', fk.length ? `terbesar ${nf1.format(Math.max(...fk.map((r) => r.kontribusi_rf_pct)))}%` : '–'],
    ];
    $('#tbl-metrik').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', {}, 'Metrik'), el('th', { class: 'l' }, 'Cara hitung'), el('th', { class: 'l' }, 'Alasan dipilih'), el('th', {}, 'Nilai'))),
      el('tbody', {}, ...baris.map((b) => (b[0] === 'grup'
        ? el('tr', { class: 'grup' }, el('td', { colspan: '4' }, b[1]))
        : el('tr', {}, el('td', {}, b[0]), el('td', { class: 'l' }, b[1]), el('td', { class: 'l' }, b[2]), el('td', {}, b[3]))))));
  }
  function renderModelTerpilih() {
    const am = D.akurasi_model || [];
    const cari = (n) => am.find((r) => r.skema === n);
    const sp = cari('Spatial block CV'), knn = cari('kNN (koordinat)'), kr = cari('Indicator kriging (koordinat)');
    const tr = am.filter((r) => r.kelompok === 'Uji transfer').map((r) => r.oa);
    if (sp) { $('#mt-oa').textContent = nf3.format(sp.oa); $('#mt-kappa').textContent = nf3.format(sp.kappa); }
    if (knn) $('#mt-knn').textContent = nf3.format(knn.oa);
    if (kr) $('#mt-krig').textContent = nf3.format(kr.oa);
    if (tr.length) $('#mt-transfer').textContent = `${nf2.format(Math.min(...tr))}–${nf2.format(Math.max(...tr))}`;
    const banding = am.filter((r) => r.kelompok === 'Pembanding').sort((a, b) => b.oa - a.oa);
    $('#tbl-pilih').replaceChildren(
      el('caption', {}, 'Perbandingan model pada data uji yang sama'),
      el('thead', {}, el('tr', {}, el('th', {}, 'Model'), el('th', {}, 'Masukan'), el('th', {}, 'OA'), el('th', {}, 'Kappa'), el('th', {}, 'F1 makro'))),
      el('tbody', {}, ...banding.map((r, i) => el('tr', { class: i === 0 ? 'terbaik' : '' },
        el('td', { class: 'l' }, r.skema.replace(/ \(.*\)/, '') + (i === 0 ? ' (terpilih)' : '')),
        el('td', { class: 'l' }, /koordinat/.test(r.skema) ? 'lintang & bujur' : '38 fitur citra'),
        el('td', {}, nf3.format(r.oa)), el('td', {}, nf3.format(r.kappa)), el('td', {}, nf3.format(r.f1_makro))))));
    const fk = D.faktor_penyusutan || [];
    if (fk.length) $('#r2-faktor').textContent = nf3.format(fk[0].r_squared_model);
  }
  function renderAnalisisDosen() {
    if (!D.faktor_penyusutan || !D.proyeksi_sawah) return;
    $('#proyeksi').hidden = false;

    // Grafik Faktor Pendorong
    const fk = D.faktor_penyusutan;
    chart('c-faktor', {
      type: 'bar',
      data: {
        labels: fk.map((r) => LABEL_FAKTOR[r.kode_variabel] || r.nama_faktor),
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
                return [row.nama_faktor, `Kontribusi ${nf1.format(row.kontribusi_rf_pct)}% · β ${nf3.format(row.koefisien_standar_beta)} · p ${nf3.format(row.p_value)}`];
              }
            }
          }
        },
        scales: {
          x: { title: { display: true, text: 'Kontribusi Pengaruh (%)' } },
          y: { grid: { display: false }, ticks: { font: { size: 12 }, autoSkip: false } }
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

    const iy = tahunUnik.indexOf(state.thnProj);
    const sY = totalSawahThn[iy] || 0, bY = totalBuiltThn[iy] || 0;
    hitung($('#proj-ha'), sY, (v) => nf0.format(v));
    $('#out-tahun').textContent = state.thnProj;
    const status = state.thnProj <= 2025 ? 'hasil pemetaan' : 'proyeksi model spasial';
    $('#proj-kalimat').textContent = `${namaWilayah()}, tahun ${state.thnProj} (${status}). ` +
      (state.thnProj > 2025 ? `Berkurang ${nf1.format(s2025 - sY)} ha dari 2025, sementara lahan terbangun bertambah ${nf1.format(bY - (totalBuiltThn[tahunUnik.indexOf(2025)] || 0))} ha.` : `Geser slider ke 2026–2030 untuk melihat proyeksi.`);
    const kandidat = D.ringkasan_kecamatan.filter((r) => r.Tahun === 2025 && (!state.kab || r.Kabupaten === state.kab));
    const yy = Math.max(state.thnProj, 2026);
    $('#thn-top').textContent = yy;
    $('#top-susut').replaceChildren(...kandidat.map((r) => ({ r, v: susut(r.Kabupaten, r.Kecamatan, yy), a: prj(r.Kabupaten, r.Kecamatan, 2025)?.proyeksi_sawah_ha || 0 }))
      .sort((a, b) => b.v - a.v).slice(0, 5).map(({ r, v, a }) => {
        const b = el('button', { type: 'button' }, `${r.Kecamatan}${state.kab ? '' : ' (' + r.Kabupaten + ')'}`);
        b.addEventListener('click', () => pilih(r.Kabupaten, r.Kecamatan));
        return el('li', { class: r.Kecamatan === state.kec && r.Kabupaten === state.kab ? 'pilih' : '' }, b, el('span', {}, `−${nf1.format(v)} ha dari ${nf0.format(a)} ha`));
      }));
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
            borderColor: '#047857',
            backgroundColor: '#047857',
            pointRadius: tahunUnik.map((y) => (y === state.thnProj ? 7 : 3)),
            pointBackgroundColor: tahunUnik.map((y) => (y === state.thnProj ? css('--padi') : css('--daun'))),
            yAxisID: 'y',
            tension: 0.2,
            segment: { borderDash: (ctx) => (tahunUnik[ctx.p0DataIndex] >= 2025 ? [6, 4] : undefined) }
          },
          {
            label: 'Lahan Terbangun (ha)',
            data: totalBuiltThn,
            borderColor: '#b04a3c',
            backgroundColor: '#b04a3c',
            pointRadius: tahunUnik.map((y) => (y === state.thnProj ? 6 : 3)),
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

  function initInteraksi() {
    $('#cari-kec').addEventListener('input', (e) => { state.cari = e.target.value; renderTabelKec(); });
    const sl = $('#slider-tahun'), btn = $('#putar');
    if (!D.proyeksi_sawah) return;
    sl.min = THN_PRJ[0]; sl.max = THN_PRJ[THN_PRJ.length - 1]; sl.value = state.thnProj;
    const setThn = (y) => {
      state.thnProj = y; sl.value = y;
      renderAnalisisDosen(); renderSorotan(); renderTabelKec();
      if (state.layer === 'prj') renderPeta(false);
      if (state.titik) cariLokasi(state.titik[0], state.titik[1], true);
    };
    sl.addEventListener('input', () => setThn(+sl.value));
    let timer = null;
    const henti = () => { clearInterval(timer); timer = null; btn.textContent = 'Putar'; btn.setAttribute('aria-pressed', 'false'); };
    btn.addEventListener('click', () => {
      if (timer) return henti();
      if (state.layer !== 'prj') { state.layer = 'prj'; document.querySelector('input[name=layer][value=prj]').checked = true; state.kelasFokus = null; }
      btn.textContent = 'Jeda'; btn.setAttribute('aria-pressed', 'true');
      let y = state.thnProj >= +sl.max ? +sl.min : state.thnProj;
      setThn(y); renderPeta(false);
      timer = setInterval(() => { y += 1; if (y > +sl.max) return henti(); setThn(y); }, 900);
    });
  }

  temaChart();
  isiFilter();
  initMap();
  initLokasi();
  initNav();
  renderAlur();
  renderModelTerpilih();
  renderMetrik();
  renderData();
  initInteraksi();
  renderModel();
  render(false);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { temaChart(); renderModel(); render(false); });
  window.addEventListener('resize', () => map.invalidateSize());
  // Lebar label sumbu diukur dengan font cadangan bila Archivo belum termuat; gambar ulang setelah font siap
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { temaChart(); renderModel(); render(false); });
})();
