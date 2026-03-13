document.addEventListener("DOMContentLoaded", () => {
  const rwandaBounds = [
    [-2.839, 28.861],
    [-1.047, 30.895],
  ];

  const map = L.map("map", {
    maxBounds: rwandaBounds,
    maxBoundsViscosity: 0.8,
  }).setView([-1.9403, 29.8739], 8);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap",
  }).addTo(map);

  let userMarker = null;
  let destMarker = null;
  let routeLine = null;
  let userCoords = null;

  // -------------------- GET USER LOCATION --------------------
  function locateUser() {
    if (!navigator.geolocation) {
      alert("Geolocation not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        userCoords = L.latLng(lat, lng);

        // Make sure user is in Rwanda
        if (
          lat < rwandaBounds[0][0] ||
          lat > rwandaBounds[1][0] ||
          lng < rwandaBounds[0][1] ||
          lng > rwandaBounds[1][1]
        ) {
          alert("Your location is outside Rwanda.");
          map.setView([-1.9403, 29.8739], 8);
          return;
        }

        map.setView(userCoords, 12);

        if (userMarker) userMarker.remove();
        userMarker = L.marker(userCoords)
          .addTo(map)
          .bindPopup("You are here")
          .openPopup();
      },
      (err) => {
        console.error(err);
        alert("Could not detect your location. Make sure GPS is on.");
      },
      {
        enableHighAccuracy: true, // important for GPS devices
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }

  locateUser();

  // -------------------- GET DESTINATION --------------------
  async function getCoordinates(place) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=rw&q=${place}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.length > 0) return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
    return null;
  }

  // -------------------- SEARCH FORM --------------------
  document.getElementById("searchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dest = document.getElementById("destination").value;

    if (!userCoords) {
      alert("Waiting for your location. Please allow GPS and reload the page.");
      return;
    }

    const coords = await getCoordinates(dest);
    if (!coords) {
      alert("Destination not found in Rwanda.");
      return;
    }

    const destinationCoords = L.latLng(coords[0], coords[1]);

    // Remove old marker
    if (destMarker) destMarker.remove();

    const distanceKm = (map.distance(userCoords, destinationCoords) / 1000).toFixed(2);

    // Add marker
    destMarker = L.marker(destinationCoords)
      .addTo(map)
      .bindPopup(`${dest}<br>Distance from your location: ${distanceKm} km`)
      .openPopup();

    // Draw line
    if (routeLine) routeLine.remove();
    routeLine = L.polyline([userCoords, destinationCoords], { color: "green" }).addTo(map);

    map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
  });
});