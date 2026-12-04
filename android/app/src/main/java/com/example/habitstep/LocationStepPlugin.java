package com.example.habitstep;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Looper;
import android.util.Log;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Location-based step counting.
 *
 * Tracks the distance walked using the device GPS/network location and lets the
 * JS layer convert that distance into steps using the user's stride length.
 * This is the alternative to the hardware step counter for devices where the
 * motion sensor is unavailable or inaccurate.
 */
@CapacitorPlugin(
    name = "LocationStep",
    permissions = {
        @Permission(
            alias = "location",
            strings = {
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            }
        )
    }
)
public class LocationStepPlugin extends Plugin {

    private static final String TAG = "LocationStep";
    private static final String PREFS = "habitstep_location";
    private static final String KEY_DATE = "date";
    private static final String KEY_DISTANCE = "distance";

    private LocationManager locationManager;
    private Location lastLocation;
    private float distanceMeters = 0f;
    private boolean tracking = false;
    private boolean hasFix = false;
    private boolean requestingPermission = false;
    private float lastAccuracy = -1f;
    private String lastProvider = "";
    private long lastFixTime = 0L;

    private final LocationListener locationListener = new LocationListener() {
        @Override
        public void onLocationChanged(Location location) {
            handleLocation(location);
        }

        @Override
        public void onProviderEnabled(String provider) {
        }

        @Override
        public void onProviderDisabled(String provider) {
        }

        @Override
        public void onStatusChanged(String provider, int status, Bundle extras) {
        }
    };

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private String todayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    private void ensureToday() {
        SharedPreferences prefs = prefs();
        String today = todayKey();
        String stored = prefs.getString(KEY_DATE, "");
        if (!today.equals(stored)) {
            prefs.edit()
                .putString(KEY_DATE, today)
                .putFloat(KEY_DISTANCE, 0f)
                .apply();
            distanceMeters = 0f;
            lastLocation = null;
            hasFix = false;
            lastAccuracy = -1f;
            lastProvider = "";
            lastFixTime = 0L;
        } else {
            distanceMeters = prefs.getFloat(KEY_DISTANCE, 0f);
        }
    }

    private void persistDistance() {
        prefs().edit()
            .putString(KEY_DATE, todayKey())
            .putFloat(KEY_DISTANCE, distanceMeters)
            .apply();
    }

    private boolean hasLocationPermission() {
        boolean fine = ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED;
        boolean coarse = ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED;
        return fine || coarse;
    }

    private boolean hasFineLocationPermission() {
        return ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED;
    }

    private void handleLocation(Location location) {
        if (location == null) return;

        lastProvider = location.getProvider() == null ? "" : location.getProvider();
        lastFixTime = location.getTime();
        if (location.hasAccuracy()) {
            lastAccuracy = location.getAccuracy();
        }

        // Ignore very poor fixes (common indoors / under trees).
        if (location.hasAccuracy() && location.getAccuracy() > 50f) {
            return;
        }

        ensureToday();

        if (lastLocation == null) {
            lastLocation = new Location(location);
            hasFix = true;
            persistDistance();
            return;
        }

        // Ignore vehicle/cycling movement so it doesn't inflate walking steps.
        if (location.hasSpeed() && location.getSpeed() > 5.5f) {
            lastLocation = new Location(location);
            hasFix = true;
            return;
        }

        float[] results = new float[1];
        Location.distanceBetween(
            lastLocation.getLatitude(),
            lastLocation.getLongitude(),
            location.getLatitude(),
            location.getLongitude(),
            results
        );
        float delta = results[0];

        // Jitter: wait until the device has actually moved a little.
        if (delta < 2f) {
            return;
        }

        // A single huge jump is a bad fix, not real walking.
        if (delta > 300f) {
            lastLocation = new Location(location);
            hasFix = true;
            persistDistance();
            return;
        }

        distanceMeters += delta;
        lastLocation = new Location(location);
        hasFix = true;
        persistDistance();
        Log.d(TAG, "Distance today: " + distanceMeters + "m (+" + delta + "m)");
    }

    private void stopTracking() {
        if (locationManager != null) {
            try {
                locationManager.removeUpdates(locationListener);
            } catch (Exception e) {
                Log.w(TAG, "Failed to remove location updates", e);
            }
        }
        tracking = false;
    }

    private void startTracking(PluginCall call) {
        ensureToday();
        if (locationManager == null) {
            locationManager = getContext().getSystemService(LocationManager.class);
        }
        if (locationManager == null) {
            call.reject("Location service is not available on this device");
            return;
        }

        if (!tracking) {
            try {
                // Prefer GPS for accurate walking distance; fall back to the
                // network provider when GPS is unavailable or only coarse
                // location was granted. Mixing both can add jitter.
                String provider = null;
                if (
                    hasFineLocationPermission() &&
                    locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
                ) {
                    provider = LocationManager.GPS_PROVIDER;
                } else if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                    provider = LocationManager.NETWORK_PROVIDER;
                }
                if (provider == null) {
                    call.reject(
                        "Location services are disabled. Turn on GPS/location and allow precise location."
                    );
                    return;
                }
                locationManager.requestLocationUpdates(
                    provider,
                    2000L,
                    2f,
                    locationListener,
                    Looper.getMainLooper()
                );
                tracking = true;
                Log.d(TAG, "Location tracking started (" + provider + ")");
            } catch (SecurityException e) {
                Log.e(TAG, "Location permission missing", e);
                call.reject("Location permission is required to count steps");
                return;
            } catch (Exception e) {
                Log.e(TAG, "Failed to start location tracking", e);
                call.reject("Could not start location tracking: " + e.getMessage());
                return;
            }
        }
        resolveStatus(call);
    }

    private void resolveStatus(PluginCall call) {
        ensureToday();
        JSObject result = new JSObject();
        result.put("tracking", tracking);
        result.put("permission", hasLocationPermission());
        result.put("ready", hasFix);
        result.put("distanceMeters", (double) distanceMeters);
        result.put("accuracy", (double) lastAccuracy);
        result.put("provider", lastProvider);
        result.put("lastFix", lastFixTime);
        result.put("today", todayKey());
        call.resolve(result);
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void start(PluginCall call) {
        if (!hasLocationPermission()) {
            if (requestingPermission) {
                call.reject("Location permission request already in progress");
                return;
            }
            requestingPermission = true;
            Log.d(TAG, "Requesting location permission");
            requestPermissionForAlias("location", call, "locationPermissionCallback");
            return;
        }
        startTracking(call);
    }

    @PermissionCallback
    private void locationPermissionCallback(PluginCall call) {
        requestingPermission = false;
        if (hasLocationPermission()) {
            startTracking(call);
        } else {
            call.reject("Location permission is required to count steps");
        }
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void stop(PluginCall call) {
        stopTracking();
        resolveStatus(call);
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void getStatus(PluginCall call) {
        resolveStatus(call);
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void reset(PluginCall call) {
        distanceMeters = 0f;
        lastLocation = null;
        hasFix = false;
        lastAccuracy = -1f;
        lastProvider = "";
        lastFixTime = 0L;
        persistDistance();
        resolveStatus(call);
    }

    @Override
    protected void handleOnDestroy() {
        stopTracking();
    }
}
