var map = L.map("map").setView([3.59, 98.68], 12);

var osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
var satelit = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}");

osm.addTo(map);

var fasilitasLayer = L.layerGroup().addTo(map);
var stadionPolygonLayer = L.layerGroup().addTo(map);
var batasWilayahLayer = L.layerGroup().addTo(map);

var allMarkers = [];
var geoData;

fetch("fasilitas.json")
  .then(r => r.json())
  .then(data => {
    geoData = data;
    buildMap("all");
    buildFilter();
    updateStatistik();
  });

fetch("polygon.json")
  .then(r => r.json())
  .then(data => {
    L.geoJSON(data, {
      style: { color: "red", weight: 2, fillOpacity: 0.4 },
      onEachFeature: function (f, layer) {
        var luas = f.properties.luas_m2 || 0;
        layer.bindPopup("<b>" + f.properties.nama + "</b><br>Luas: " + luas.toLocaleString() + " m²");
        layer.nama = f.properties.nama.toLowerCase();
        allMarkers.push(layer);

        var center = layer.getBounds().getCenter();
        var marker = L.marker(center).addTo(fasilitasLayer);
        marker.bindPopup("<b>" + f.properties.nama + "</b>");
        marker.nama = f.properties.nama.toLowerCase();
        allMarkers.push(marker);
      }
    }).addTo(stadionPolygonLayer);
  });

function buildMap(kecamatan) {
  fasilitasLayer.clearLayers();
  allMarkers = allMarkers.filter(m => m instanceof L.Polygon);

  geoData.features.forEach(f => {
    if (kecamatan !== "all" && f.properties.kecamatan !== kecamatan) return;

    var marker = L.marker([f.geometry.coordinates[1], f.geometry.coordinates[0]])
      .bindPopup("<b>" + f.properties.nama + "</b><br>Kategori: " + f.properties.kategori);

    marker.nama = f.properties.nama.toLowerCase();
    marker.addTo(fasilitasLayer);
    allMarkers.push(marker);
  });
}

function buildFilter() {
  var kecSet = new Set();
  geoData.features.forEach(f => kecSet.add(f.properties.kecamatan));
  var filter = document.getElementById("filter");
  kecSet.forEach(k => {
    var opt = document.createElement("option");
    opt.value = k;
    opt.textContent = k;
    filter.appendChild(opt);
  });
}

function updateStatistik() {
  var total = 0;
  geoData.features.forEach(f => total += (f.properties.luas || 0));
  document.getElementById("statistik").innerHTML = "Total luas: " + total.toLocaleString() + " m²";
}

document.getElementById("filter").addEventListener("change", function () {
  buildMap(this.value);
});

document.getElementById("search").addEventListener("keyup", function () {
  var keyword = this.value.toLowerCase();
  if (!keyword) return;
  var found = allMarkers.find(m => m.nama && m.nama.includes(keyword));
  if (found) {
    if (found.getBounds) {
      map.fitBounds(found.getBounds());
    } else {
      map.setView(found.getLatLng(), 16);
    }
    found.openPopup();
  }
});

L.control.layers(
  { "OpenStreetMap": osm, "Satelit": satelit },
  { "Titik Lokasi": fasilitasLayer, "Area (Polygon)": stadionPolygonLayer }
).addTo(map);