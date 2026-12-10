export function getCurrentLocation(): Promise<[number, number]> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not supported by this browser. You can search by area instead.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.latitude, coords.longitude]),
      (error) => {
        const message = {
          1: 'Location access was blocked. Allow it in your browser settings, then try again.',
          2: 'Your location could not be found. Check that location services are turned on.',
          3: 'Finding your location took too long. Please try again.',
        }[error.code] || 'We could not get your location. Please try again or search by area.';

        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  });
}
