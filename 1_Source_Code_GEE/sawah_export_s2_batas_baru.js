var TAHUN_LIST = [2023, 2024, 2025];
var KAB = ['Boyolali', 'Klaten', 'Sukoharjo'];
var FOLDER = 'GEE_sawah_s2';
var SCALE = 20;
var NODATA = -9999;

// Batas GAUL 2015 kasar (+7-9% dari luas resmi) dan Klaten berlubang di kota; pakai geoBoundaries ADM2
var kab = ee.FeatureCollection('WM/geoLab/geoBoundaries/600/ADM2')
  .filter(ee.Filter.eq('shapeGroup', 'IDN'))
  .filter(ee.Filter.inList('shapeName', KAB))
  .map(function (f) { return f.set('ADM2_NAME', f.get('shapeName')); });
var aoi = kab.geometry();
var d = function (y, m) { return ee.Date.fromYMD(y, m, 1); };

var cs = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var S2B = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12', 'NDVI', 'LSWI', 'NDWI', 'NDBI'];

function prep(img) {
  var m = img.updateMask(img.select('cs_cdf').gte(0.6));
  var idx = ee.Image.cat(
    m.normalizedDifference(['B8', 'B4']).rename('NDVI'),
    m.normalizedDifference(['B8', 'B11']).rename('LSWI'),
    m.normalizedDifference(['B3', 'B8']).rename('NDWI'),
    m.normalizedDifference(['B11', 'B8']).rename('NDBI'));
  var refl = m.select(['B2', 'B3', 'B4', 'B8', 'B11', 'B12']).divide(10000);
  return refl.addBands(idx).toFloat().copyProperties(img, ['system:time_start']);
}

var wc = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map');
var wcLabel = ee.Image(-1)
  .where(wc.eq(80), 0)
  .where(wc.eq(40).or(wc.eq(90)), 1)
  .where(wc.eq(10).or(wc.eq(20)).or(wc.eq(30)), 2)
  .where(wc.eq(50), 3)
  .where(wc.eq(60), 4)
  .rename('wc');

var dem = ee.ImageCollection('COPERNICUS/DEM/GLO30').filterBounds(aoi).select('DEM')
  .mosaic().setDefaultProjection('EPSG:4326', null, 30).rename('elev');
var slope = ee.Terrain.slope(dem).rename('slope');

// TAMBAHAN FAKTOR PENDORONG STATIS (POPULASI & TEKANAN URBANISASI)
// WorldPop (Baseline distribusi spasial penduduk per piksel 100m -> jiwa/km2)
var worldPop = ee.ImageCollection('WorldPop/GP/100m/pop')
  .filterBounds(aoi)
  .filter(ee.Filter.eq('country', 'IDN'))
  .filter(ee.Filter.eq('year', 2020))
  .mosaic()
  .multiply(100)
  .unmask(0)
  .rename('pop_dens');

// GHSL Built-up Surface (Luas permukaan bangunan m2 per grid 100m)
var ghslBuilt = ee.Image('JRC/GHSL/P2023A/GHS_BUILT_S/2020')
  .select('built_surface')
  .unmask(0)
  .rename('ghsl_built');

// Jarak ke area terbangun eksisting WorldCover (dalam meter)
var builtMask = wc.eq(50).selfMask();
var distBuilt = builtMask.fastDistanceTransform(256).sqrt()
  .multiply(ee.Image.pixelArea().sqrt())
  .rename('dist_built');

function stackTahun(y) {
  var col = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(aoi)
    .filterDate(d(y - 1, 11), d(y, 11))
    .linkCollection(cs, ['cs_cdf'])
    .map(prep);

  var musim = [
    ['MT1', d(y - 1, 11), d(y, 3)],
    ['MT2', d(y, 3), d(y, 7)],
    ['MT3', d(y, 7), d(y, 11)]
  ];
  var yearMed = col.median();

  var season = ee.Image.cat(musim.map(function (s) {
    return col.filterDate(s[1], s[2]).median().unmask(yearMed).select(S2B)
      .rename(S2B.map(function (b) { return b + '_' + s[0]; }));
  }));

  var nobsSeason = ee.Image.cat(musim.map(function (s) {
    return col.filterDate(s[1], s[2]).select('NDVI').count().rename('nobs_' + s[0]);
  }));
  var nobs = col.select('NDVI').count().rename('nobs');

  var floodN = col.map(function (i) {
    return i.select('LSWI').add(0.05).gte(i.select('NDVI')).rename('flood');
  }).sum().rename('flood_n');

  var pct = col.select(['NDVI', 'LSWI']).reduce(ee.Reducer.percentile([10, 90]))
    .select(['NDVI_p10', 'NDVI_p90', 'LSWI_p10', 'LSWI_p90']);

  // TAMBAHAN FAKTOR PENDORONG DINAMIS TAHUNAN
  // Nighttime Lights (VIIRS) sebagai proksi aktivitas ekonomi & ekspansi perkotaan tahunan
  var ntl = ee.ImageCollection('NOAA/VIIRS/DNB/MONTHLY_V1/VCMSLCFG')
    .filterBounds(aoi)
    .filterDate(d(y - 1, 11), d(y, 11))
    .select('avg_rad')
    .median()
    .unmask(0)
    .rename('ntl');

  // Indeks kepadatan bangunan spektral tahunan (NDBI median tahunan)
  var ndbiYear = yearMed.select('NDBI').rename('ndbi_year');

  return ee.Image.cat(
    season, nobsSeason, nobs, floodN, pct, dem, slope, wcLabel,
    worldPop, ghslBuilt, distBuilt, ntl, ndbiYear
  ).toFloat();
}

TAHUN_LIST.forEach(function (y) {
  var stack = stackTahun(y);
  KAB.forEach(function (nama) {
    var geom = kab.filter(ee.Filter.eq('ADM2_NAME', nama)).geometry();
    Export.image.toDrive({
      image: stack.clip(geom).unmask(NODATA),
      description: 'fitur_s2_' + nama + '_' + y,
      folder: FOLDER,
      region: geom,
      scale: SCALE,
      crs: 'EPSG:32749',
      maxPixels: 1e13,
      formatOptions: {noData: NODATA}
    });
  });
});

Export.table.toDrive({
  collection: kab.select(['ADM2_NAME']),
  description: 'batas_kabupaten',
  folder: FOLDER,
  fileFormat: 'GeoJSON'
});

Map.centerObject(aoi, 10);
Map.addLayer(ee.Image().paint(kab, 0, 2), {palette: ['ff0000']}, 'Batas kabupaten');
print('Jumlah band', stackTahun(2024).bandNames().size());
print('Buka tab Tasks, lalu RUN ALL (10 task).');

// Cek batas sebelum RUN: jumlah fitur harus 3, luas tiap kabupaten mendekati luas resmi BPS
// Jika jumlah fitur 0, cek nama di geoBoundaries: print(ee.FeatureCollection('WM/geoLab/geoBoundaries/600/ADM2')
//   .filter(ee.Filter.stringContains('shapeName', 'Klaten')).aggregate_array('shapeName'));
print('Jumlah fitur batas', kab.size());
print('Luas batas (ha)', aoi.area(1).divide(1e4));
// Luas resmi BPS: Boyolali 101.507 ha, Klaten 65.556 ha, Sukoharjo 46.666 ha (selisih wajar < 2%)
print('Luas per kabupaten (ha)', kab.map(function (f) {
  return f.set('luas_ha', f.geometry().area(1).divide(1e4));
}).reduceColumns(ee.Reducer.toList(2), ['ADM2_NAME', 'luas_ha']));
